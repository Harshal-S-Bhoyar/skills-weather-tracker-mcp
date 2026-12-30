import {
  getCityStats,
  insertWeatherLog,
  listWeatherLogs,
} from './db.js';
import { getCurrentWeather } from './weather.js';

const DEFAULT_LIMIT = 10;

// Print the supported commands and their arguments.
function printUsage() {
  console.log([
    'Usage:',
    '  node src/cli.js add "<city>"',
    '  node src/cli.js list [--limit N]',
    '  node src/cli.js stats "<city>"',
  ].join('\n'));
}

// Validate the optional list limit and return the default when omitted.
function parseListLimit(args) {
  if (args.length === 0) {
    return DEFAULT_LIMIT;
  }
  if (args.length !== 2 || args[0] !== '--limit') {
    throw new Error('Use list [--limit N], where N is a positive integer.');
  }

  const limit = Number(args[1]);
  if (!Number.isSafeInteger(limit) || limit < 1) {
    throw new Error('List limit must be a positive integer.');
  }

  return limit;
}

// Print recent weather records in a readable terminal table.
function printWeatherLogs(rows) {
  if (rows.length === 0) {
    console.log('No weather logs yet.');
    return;
  }

  console.table(rows.map((row) => ({
    ID: row.id,
    City: row.city,
    Country: row.country ?? '',
    'Temp °C': row.temperature_c,
    'Humidity %': row.humidity,
    'Wind km/h': row.wind_kmh,
    Condition: row.condition,
    'Logged at': row.created_at,
  })));
}

// Print aggregate temperatures and the log count for one city.
function printCityStats(city, stats) {
  if (stats.log_count === 0) {
    console.log(`No weather logs found for "${city}".`);
    return;
  }

  console.log(`Weather statistics for ${city}`);
  console.log(`Logs: ${stats.log_count}`);
  console.log(`Minimum: ${stats.min_temperature_c.toFixed(1)} °C`);
  console.log(`Maximum: ${stats.max_temperature_c.toFixed(1)} °C`);
  console.log(`Average: ${stats.average_temperature_c.toFixed(1)} °C`);
}

// Run the requested CLI command.
async function main(args) {
  const [command, ...commandArgs] = args;

  if (command === 'add' && commandArgs.length === 1 && commandArgs[0].trim()) {
    const weather = await getCurrentWeather(commandArgs[0].trim());
    const result = insertWeatherLog(weather);
    console.log(
      `Logged ${weather.city}: ${weather.temperature_c} °C, ` +
      `${weather.humidity}% humidity, ${weather.wind_kmh} km/h wind, ` +
      `${weather.condition} (id ${result.lastInsertRowid}).`,
    );
    return;
  }

  if (command === 'list') {
    printWeatherLogs(listWeatherLogs(parseListLimit(commandArgs)));
    return;
  }

  if (command === 'stats' && commandArgs.length === 1 && commandArgs[0].trim()) {
    const city = commandArgs[0].trim();
    printCityStats(city, getCityStats(city));
    return;
  }

  printUsage();
  process.exitCode = 1;
}

// Report failures without exposing a stack trace.
function reportError(error) {
  console.error(`Error: ${error instanceof Error ? error.message : 'Unexpected error.'}`);
  process.exitCode = 1;
}

main(process.argv.slice(2)).catch(reportError);
