import { weatherController } from '../controllers/weather.controller'
import { ActivityRankingArgs } from '../types'

export const resolvers = {
  Query: {
    activityRanking: (parent: unknown, args: ActivityRankingArgs) =>
      weatherController.getActivityRanking(parent, args),
  },
}
