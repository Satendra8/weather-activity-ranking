// ─── Activity & Rating Types ──────────────────────────────────────────────

export type ActivityName =
  | 'Skiing'
  | 'Surfing'
  | 'Outdoor Sightseeing'
  | 'Indoor Sightseeing'

export type ScoreLabel = 'Poor' | 'Fair' | 'Good' | 'Excellent'

export interface ActivityScore {
  activity: ActivityName
  score: number           // 0–100
  label: ScoreLabel
}

// ─── Geocoding Types ──────────────────────────────────────────────────────

export interface GeocodeResult {
  lat: number
  lon: number
  name: string
  country: string
}

export interface GeocodeApiResult {
  latitude: number
  longitude: number
  name: string
  country: string
  country_code: string
}

export interface GeocodeApiResponse {
  results?: GeocodeApiResult[]
  error?: boolean
  reason?: string
}

// ─── Open-Meteo Weather API Types ───────────────────────────────────────────

export interface OpenMeteoDaily {
  time:                string[]
  weather_code:        number[]
  temperature_2m_max:  number[]
  temperature_2m_min:  number[]
  precipitation_sum:   number[]
  windspeed_10m_max:   number[]
  uv_index_max:        number[]
  snowfall_sum:        number[]
  sunshine_duration:   number[]
}

export interface OpenMeteoResponse {
  daily: OpenMeteoDaily
  timezone: string
  timezone_abbreviation: string
}

// ─── Domain Weather & Forecast Models ──────────────────────────────────────

export interface DayWeather {
  date: string            // YYYY-MM-DD
  weatherCode: number     // WMO code
  tempMax: number         // °C
  tempMin: number         // °C
  precipSum: number       // mm
  windMax: number         // km/h
  uvIndexMax: number
  snowfallSum: number     // cm
  sunshineDuration: number // seconds
}

export interface DayForecast extends DayWeather {
  rankings: ActivityScore[]
}

export interface CityForecast {
  city: string
  country: string
  lat: number
  lon: number
  fetchedAt: string
  days: DayForecast[]
}

// ─── Database Models ───────────────────────────────────────────────────────

export interface WeatherCacheRow {
  id: number
  city_key: string
  city_name: string
  country: string
  lat: string             // pg returns numeric as string
  lon: string
  forecast_date: Date     // pg returns date as Date
  fetched_at: Date
  weather_code: number
  temp_max: string
  temp_min: string
  precip_sum: string
  wind_max: string
  uv_index_max: string
  snowfall_sum: string
  sunshine_duration: string
  score_skiing: number
  score_surfing: number
  score_outdoor: number
  score_indoor: number
}

// ─── GraphQL Query Resolver Args ────────────────────────────────────────────

export interface ActivityRankingArgs {
  city: string
}
