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

// Return the latest temperature, average temperature, and log count per city.
export function getWeatherSummary() {
  return database.prepare(`
    WITH city_logs AS (
      SELECT city,
             temperature_c,
             AVG(temperature_c) OVER (PARTITION BY city COLLATE NOCASE)
               AS average_temperature_c,
             COUNT(*) OVER (PARTITION BY city COLLATE NOCASE) AS log_count,
             ROW_NUMBER() OVER (
               PARTITION BY city COLLATE NOCASE
               ORDER BY created_at DESC, id DESC
             ) AS row_number
      FROM weather_logs
    )
    SELECT city,
           temperature_c AS latest_temperature_c,
           average_temperature_c,
           log_count
    FROM city_logs
    WHERE row_number = 1
    ORDER BY city COLLATE NOCASE
  `).all();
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
