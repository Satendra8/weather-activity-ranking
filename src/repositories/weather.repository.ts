import { getPool } from '../db'
import { WeatherCacheRow } from '../types'

export interface UpsertForecastData {
  cityKey: string
  cityName: string
  country: string
  lat: number
  lon: number
  forecastDate: string
  weatherCode: number
  tempMax: number
  tempMin: number
  precipSum: number
  windMax: number
  uvIndexMax: number
  snowfallSum: number
  sunshineDuration: number
  scoreSkiing: number
  scoreSurfing: number
  scoreOutdoor: number
  scoreIndoor: number
}

export class WeatherRepository {
  /**
   * Fetches cached weather rows for a city from a given start date onwards.
   */
  async findCachedForecast(cityKey: string, fromDate: string): Promise<WeatherCacheRow[]> {
    const pool = getPool()
    const result = await pool.query<WeatherCacheRow>(
      `SELECT * FROM weather_cache
       WHERE city_key = $1 AND forecast_date >= $2
       ORDER BY forecast_date ASC`,
      [cityKey, fromDate]
    )
    return result.rows
  }

  /**
   * Upserts a single day's weather and computed activity rankings into PostgreSQL.
   */
  async upsertDailyForecast(data: UpsertForecastData): Promise<void> {
    const pool = getPool()
    await pool.query(
      `INSERT INTO weather_cache
         (city_key, city_name, country, lat, lon, forecast_date, fetched_at,
          weather_code, temp_max, temp_min, precip_sum, wind_max,
          uv_index_max, snowfall_sum, sunshine_duration,
          score_skiing, score_surfing, score_outdoor, score_indoor)
       VALUES ($1,$2,$3,$4,$5,$6,NOW(),$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
       ON CONFLICT (city_key, forecast_date)
       DO UPDATE SET
         fetched_at        = NOW(),
         weather_code      = EXCLUDED.weather_code,
         temp_max          = EXCLUDED.temp_max,
         temp_min          = EXCLUDED.temp_min,
         precip_sum        = EXCLUDED.precip_sum,
         wind_max          = EXCLUDED.wind_max,
         uv_index_max      = EXCLUDED.uv_index_max,
         snowfall_sum      = EXCLUDED.snowfall_sum,
         sunshine_duration = EXCLUDED.sunshine_duration,
         score_skiing      = EXCLUDED.score_skiing,
         score_surfing     = EXCLUDED.score_surfing,
         score_outdoor     = EXCLUDED.score_outdoor,
         score_indoor      = EXCLUDED.score_indoor`,
      [
        data.cityKey, data.cityName, data.country, data.lat, data.lon, data.forecastDate,
        data.weatherCode, data.tempMax, data.tempMin, data.precipSum,
        data.windMax, data.uvIndexMax, data.snowfallSum, data.sunshineDuration,
        data.scoreSkiing, data.scoreSurfing, data.scoreOutdoor, data.scoreIndoor,
      ]
    )
  }
}

export const weatherRepository = new WeatherRepository()
