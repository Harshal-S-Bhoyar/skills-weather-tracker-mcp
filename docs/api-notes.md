# Open-Meteo API notes

## Geocoding

Endpoint: `https://geocoding-api.open-meteo.com/v1/search?name={city}&count=1`

We use `results[0].name`, `results[0].country`, `results[0].latitude`, and
`results[0].longitude`. The coordinates are passed to the forecast endpoint.

Trimmed response for Pune:

```json
{
  "results": [
    {
      "name": "Pune",
      "country": "India",
      "latitude": 18.51957,
      "longitude": 73.85535
    }
  ]
}
```

## Current weather

Endpoint:
`https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code`

We use `current.temperature_2m` (°C), `current.relative_humidity_2m` (%),
`current.wind_speed_10m` (km/h), and `current.weather_code` (WMO code).
Weather code `0` means “Clear sky.” The API's returned latitude and longitude
identify its forecast grid point; the Pune log row uses the geocoding
coordinates above.

Trimmed response for Pune:

```json
{
  "latitude": 18.523726,
  "longitude": 73.86876,
  "current_units": {
    "temperature_2m": "°C",
    "relative_humidity_2m": "%",
    "wind_speed_10m": "km/h",
    "weather_code": "wmo code"
  },
  "current": {
    "time": "2026-12-30T13:30",
    "temperature_2m": 28.0,
    "relative_humidity_2m": 39,
    "wind_speed_10m": 3.7,
    "weather_code": 0
  }
}
```
