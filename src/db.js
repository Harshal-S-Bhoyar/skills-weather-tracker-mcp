import Database from 'better-sqlite3';
import { fileURLToPath } from 'node:url';

const databasePath = fileURLToPath(new URL('../weather.db', import.meta.url));
const database = new Database(databasePath);

// Insert a validated weather record using a prepared statement.
export function insertWeatherLog(weather) {
  const statement = database.prepare(`
    INSERT INTO weather_logs (
      city, country, latitude, longitude, temperature_c,
      humidity, wind_kmh, condition, weather_code
    ) VALUES (
      @city, @country, @latitude, @longitude, @temperature_c,
      @humidity, @wind_kmh, @condition, @weather_code
    )
  `);

  return statement.run(weather);
}

// Return the newest weather records up to the requested limit.
export function listWeatherLogs(limit) {
  return database.prepare(`
    SELECT id, city, country, latitude, longitude, temperature_c,
           humidity, wind_kmh, condition, weather_code, created_at
    FROM weather_logs
    ORDER BY created_at DESC, id DESC
    LIMIT ?
  `).all(limit);
}

// Aggregate temperature statistics for a city, ignoring letter case.
export function getCityStats(city) {
  return database.prepare(`
    SELECT COUNT(*) AS log_count,
           MIN(temperature_c) AS min_temperature_c,
           MAX(temperature_c) AS max_temperature_c,
           AVG(temperature_c) AS average_temperature_c
    FROM weather_logs
    WHERE city = ? COLLATE NOCASE
  `).get(city);
}
