import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import {
  getWeatherSummary,
  insertWeatherLog,
  listWeatherLogs,
} from './db.js';
import { getCurrentWeather } from './weather.js';

const PORT = Number(process.env.PORT ?? 3000);
const dashboardPath = new URL('../public/index.html', import.meta.url);

// Send a JSON response with the appropriate content type.
function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify(payload));
}

// Return the static dashboard document.
async function serveDashboard(response) {
  const html = await readFile(dashboardPath);
  response.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-cache',
  });
  response.end(html);
}

// Handle the dashboard JSON API routes.
async function handleApiRequest(request, response, url) {
  if (request.method === 'GET' && url.pathname === '/api/logs') {
    sendJson(response, 200, { logs: listWeatherLogs(50) });
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/summary') {
    sendJson(response, 200, { summary: getWeatherSummary() });
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/refresh') {
    const city = url.searchParams.get('city')?.trim();
    if (!city) {
      sendJson(response, 400, { error: 'Provide a city with ?city=NAME.' });
      return;
    }

    const weather = await getCurrentWeather(city);
    const result = insertWeatherLog(weather);
    sendJson(response, 201, {
      message: `Weather logged for ${weather.city}.`,
      id: result.lastInsertRowid,
      weather,
    });
    return;
  }

  sendJson(response, 404, { error: 'API route not found.' });
}

// Route requests and report failures as JSON instead of crashing the server.
async function handleRequest(request, response) {
  let url;
  try {
    url = new URL(request.url, `http://${request.headers.host ?? 'localhost'}`);
  } catch {
    sendJson(response, 400, { error: 'Invalid request URL.' });
    return;
  }

  try {
    if (url.pathname === '/' || url.pathname === '/index.html') {
      if (request.method !== 'GET') {
        response.setHeader('Allow', 'GET');
        sendJson(response, 405, { error: 'Method not allowed.' });
        return;
      }
      await serveDashboard(response);
      return;
    }

    await handleApiRequest(request, response, url);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected server error.';
    const statusCode = message.startsWith('Unknown city:')
      ? 404
      : message.includes('Open-Meteo')
        ? 502
        : 500;

    if (statusCode === 500) {
      console.error(`Request failed: ${message}`);
    }
    sendJson(response, statusCode, { error: message });
  }
}

// Start the HTTP server on the configured port.
function startServer() {
  if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535.');
  }

  const server = createServer((request, response) => {
    handleRequest(request, response).catch((error) => {
      const message = error instanceof Error ? error.message : 'Unexpected server error.';
      console.error(`Request handler failed: ${message}`);
      if (!response.headersSent) {
        sendJson(response, 500, { error: 'Internal server error.' });
      } else {
        response.destroy();
      }
    });
  });

  server.on('error', (error) => {
    console.error(`Unable to start server: ${error.message}`);
    process.exitCode = 1;
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Weather dashboard listening at http://localhost:${PORT}`);
  });
}

startServer();
