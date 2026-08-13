import { WeatherRepository, weatherRepository } from '../repositories/weather.repository'
import { OpenMeteoService, openMeteoService } from './open-meteo.service'
import { ScoringService, scoringService } from './scoring.service'
import { CityForecast, WeatherCacheRow, DayWeather } from '../types'

export class WeatherService {
  constructor(
    private repository: WeatherRepository = weatherRepository,
    private openMeteo: OpenMeteoService = openMeteoService,
    private scoring: ScoringService = scoringService
  ) {}

  private getTodayString(): string {
    return new Date().toISOString().slice(0, 10)
  }

  /**
   * Retrieves the 7-day activity ranking forecast for a city.
   * Checks database cache first; on miss, fetches from Open-Meteo, calculates scores,
   * persists to DB, and returns formatted result.
   */
  async getActivityRanking(cityName: string): Promise<CityForecast> {
    const cityKey = cityName.trim().toLowerCase()
    const todayStr = this.getTodayString()

    // 1. Check cache in repository
    const cachedRows = await this.repository.findCachedForecast(cityKey, todayStr)

    if (cachedRows.length >= 7) {
      console.log(`📦 Cache hit for "${cityKey}" (${todayStr})`)
      return this.formatRows(cachedRows)
    }

    // 2. Cache miss — fetch fresh data from Open-Meteo
    console.log(`🌐 Cache miss for "${cityKey}" — fetching from Open-Meteo`)

    const { lat, lon, name: canonicalName, country = '' } = await this.openMeteo.geocodeCity(cityName)
    const forecast: DayWeather[] = await this.openMeteo.fetchForecast(lat, lon)

    // 3. Score each day and persist to repository
    for (const day of forecast) {
      const rankings = this.scoring.scoreDay(day)
      const skiing  = rankings.find(r => r.activity === 'Skiing')!.score
      const surfing = rankings.find(r => r.activity === 'Surfing')!.score
      const outdoor = rankings.find(r => r.activity === 'Outdoor Sightseeing')!.score
      const indoor  = rankings.find(r => r.activity === 'Indoor Sightseeing')!.score

      await this.repository.upsertDailyForecast({
        cityKey,
        cityName: canonicalName,
        country,
        lat,
        lon,
        forecastDate: day.date,
        weatherCode: day.weatherCode,
        tempMax: day.tempMax,
        tempMin: day.tempMin,
        precipSum: day.precipSum,
        windMax: day.windMax,
        uvIndexMax: day.uvIndexMax,
        snowfallSum: day.snowfallSum,
        sunshineDuration: day.sunshineDuration,
        scoreSkiing: skiing,
        scoreSurfing: surfing,
        scoreOutdoor: outdoor,
        scoreIndoor: indoor,
      })
    }

    // 4. Re-read fresh data from repository
    const freshRows = await this.repository.findCachedForecast(cityKey, todayStr)
    return this.formatRows(freshRows)
  }

  /**
   * Formats database rows into the domain/GraphQL CityForecast response.
   */
  private formatRows(rows: WeatherCacheRow[]): CityForecast {
    const first = rows[0]

    return {
      city:      first.city_name,
      country:   first.country ?? '',
      lat:       parseFloat(first.lat),
      lon:       parseFloat(first.lon),
      fetchedAt: first.fetched_at.toISOString(),
      days: rows.map(row => ({
        date:             row.forecast_date instanceof Date
                            ? row.forecast_date.toISOString().slice(0, 10)
                            : String(row.forecast_date),
        weatherCode:      row.weather_code,
        tempMax:          parseFloat(row.temp_max),
        tempMin:          parseFloat(row.temp_min),
        precipSum:        parseFloat(row.precip_sum),
        windMax:          parseFloat(row.wind_max),
        uvIndexMax:       parseFloat(row.uv_index_max),
        snowfallSum:      parseFloat(row.snowfall_sum),
        sunshineDuration: parseFloat(row.sunshine_duration),
        rankings: [
          { activity: 'Skiing',              score: row.score_skiing,  label: this.scoring.scoreToLabel(row.score_skiing) },
          { activity: 'Surfing',             score: row.score_surfing, label: this.scoring.scoreToLabel(row.score_surfing) },
          { activity: 'Outdoor Sightseeing', score: row.score_outdoor, label: this.scoring.scoreToLabel(row.score_outdoor) },
          { activity: 'Indoor Sightseeing',  score: row.score_indoor,  label: this.scoring.scoreToLabel(row.score_indoor) },
        ],
      })),
    }
  }
}

export const weatherService = new WeatherService()
