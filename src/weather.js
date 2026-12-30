const GEOCODING_ENDPOINT = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_ENDPOINT = 'https://api.open-meteo.com/v1/forecast';
const CURRENT_FIELDS =
  'temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code';

const WEATHER_CONDITIONS = new Map([
  [0, 'Clear'],
  [1, 'Mainly clear'],
  [2, 'Partly cloudy'],
  [3, 'Overcast'],
  [45, 'Fog'],
  [48, 'Depositing rime fog'],
  [51, 'Light drizzle'],
  [53, 'Drizzle'],
  [55, 'Heavy drizzle'],
  [56, 'Freezing drizzle'],
  [57, 'Heavy freezing drizzle'],
  [61, 'Light rain'],
  [63, 'Rain'],
  [65, 'Heavy rain'],
  [66, 'Freezing rain'],
  [67, 'Heavy freezing rain'],
  [71, 'Light snow'],
  [73, 'Snow'],
  [75, 'Heavy snow'],
  [77, 'Snow grains'],
  [80, 'Light rain showers'],
  [81, 'Rain showers'],
  [82, 'Heavy rain showers'],
  [85, 'Light snow showers'],
  [86, 'Heavy snow showers'],
  [95, 'Thunderstorm'],
  [96, 'Thunderstorm with light hail'],
  [99, 'Thunderstorm with heavy hail'],
]);

// Fetch JSON from Open-Meteo and replace transport failures with a helpful message.
async function fetchJson(url, endpointName) {
  let response;

  try {
    response = await fetch(url, { signal: AbortSignal.timeout(10000) });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(`Network error contacting Open-Meteo ${endpointName}. Check your connection.`);
    }
    if (error instanceof Error && error.name === 'TimeoutError') {
      throw new Error(`Open-Meteo ${endpointName} request timed out. Try again.`);
    }
    throw error;
  }

  if (!response.ok) {
    throw new Error(`Open-Meteo ${endpointName} request failed (HTTP ${response.status}).`);
  }

  return response.json();
}

// Convert a WMO weather code into a readable condition.
export function describeWeatherCode(code) {
  return WEATHER_CONDITIONS.get(code) ?? 'Unknown';
}

// Geocode a city and retrieve its current weather from Open-Meteo.
export async function getCurrentWeather(city) {
  const geocodingUrl = new URL(GEOCODING_ENDPOINT);
  geocodingUrl.search = new URLSearchParams({ name: city, count: '1' });
  const geocoding = await fetchJson(geocodingUrl, 'geocoding');
  const location = geocoding.results?.[0];

  if (!location) {
    throw new Error(`Unknown city: "${city}". Check the spelling and try again.`);
  }
  if (
    typeof location.name !== 'string' ||
    !Number.isFinite(location.latitude) ||
    !Number.isFinite(location.longitude)
  ) {
    throw new Error('Open-Meteo geocoding returned incomplete location data.');
  }

  const forecastUrl = new URL(FORECAST_ENDPOINT);
  forecastUrl.search = new URLSearchParams({
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    current: CURRENT_FIELDS,
  });
  const forecast = await fetchJson(forecastUrl, 'current-weather');
  const current = forecast.current;
  const requiredValues = [
    current?.temperature_2m,
    current?.relative_humidity_2m,
    current?.wind_speed_10m,
    current?.weather_code,
  ];

  if (!requiredValues.every(Number.isFinite)) {
    throw new Error('Open-Meteo current-weather response is missing required values.');
  }

  return {
    city: location.name,
    country: typeof location.country === 'string' ? location.country : null,
    latitude: location.latitude,
    longitude: location.longitude,
    temperature_c: current.temperature_2m,
    humidity: current.relative_humidity_2m,
    wind_kmh: current.wind_speed_10m,
    condition: describeWeatherCode(current.weather_code),
    weather_code: current.weather_code,
  };
}
