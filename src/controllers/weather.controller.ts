import { WeatherService, weatherService } from '../services/weather.service'
import { ActivityRankingArgs, CityForecast } from '../types'

export class WeatherController {
  constructor(private service: WeatherService = weatherService) {}

  /**
   * Controller handler for activityRanking GraphQL query.
   */
  async getActivityRanking(
    parent : unknown,
    args: ActivityRankingArgs
  ): Promise<CityForecast> {
    if (!args.city || args.city.trim() === '') {
      throw new Error('City parameter is required and cannot be empty.')
    }
    return this.service.getActivityRanking(args.city)
  }
}

export const weatherController = new WeatherController()
