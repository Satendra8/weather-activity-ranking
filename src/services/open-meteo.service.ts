import fetch from 'node-fetch'
import { OPEN_METEO_GEOCODING_URL, OPEN_METEO_FORECAST_URL } from '../constants'
import { GeocodeResult, GeocodeApiResponse, DayWeather, OpenMeteoResponse } from '../types'

export class OpenMeteoService {
  /**
   * Converts a city name to { lat, lon, name, country } using Open-Meteo's Geocoding API.
   */
  async geocodeCity(cityName: string): Promise<GeocodeResult> {
    const url = `${OPEN_METEO_GEOCODING_URL}?name=${encodeURIComponent(cityName)}&count=1&language=en&format=json`
    const res = await fetch(url)

    if (!res.ok) {
      throw new Error(`Geocoding API error: ${res.status} ${res.statusText}`)
    }

    const data = (await res.json()) as GeocodeApiResponse

    if (!data.results || data.results.length === 0) {
      throw new Error(`City not found: "${cityName}". Please check the spelling.`)
    }

    const { latitude, longitude, name, country } = data.results[0]
    return { lat: latitude, lon: longitude, name, country }
  }

  /**
   * Fetches 7-day daily forecast from Open-Meteo for a given lat/lon.
   */
  async fetchForecast(lat: number, lon: number): Promise<DayWeather[]> {
    const params = new URLSearchParams({
      latitude:     String(lat),
      longitude:    String(lon),
      daily: [
        'weather_code',
        'temperature_2m_max',
        'temperature_2m_min',
        'precipitation_sum',
        'windspeed_10m_max',
        'uv_index_max',
        'snowfall_sum',
        'sunshine_duration',
      ].join(','),
      forecast_days: '7',
      timezone:      'auto',
    })

    const url = `${OPEN_METEO_FORECAST_URL}?${params}`
    const res = await fetch(url)

    if (!res.ok) {
      throw new Error(`Open-Meteo forecast error: ${res.status} ${res.statusText}`)
    }

    const data = (await res.json()) as OpenMeteoResponse
    const { daily } = data

    return daily.time.map((date, i): DayWeather => ({
      date,
      weatherCode:      daily.weather_code[i],
      tempMax:          daily.temperature_2m_max[i],
      tempMin:          daily.temperature_2m_min[i],
      precipSum:        daily.precipitation_sum[i],
      windMax:          daily.windspeed_10m_max[i],
      uvIndexMax:       daily.uv_index_max[i],
      snowfallSum:      daily.snowfall_sum[i],
      sunshineDuration: daily.sunshine_duration[i],
    }))
  }
}

export const openMeteoService = new OpenMeteoService()
