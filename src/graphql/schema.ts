export const typeDefs = `#graphql

  """
  Score for a single activity on a given day.
  """
  type ActivityScore {
    activity: String!
    score:    Int!      # 0-100
    label:    String!   # Poor | Fair | Good | Excellent
  }

  """
  Weather data and activity rankings for a single day.
  """
  type DayForecast {
    date:             String!   # YYYY-MM-DD
    weatherCode:      Int!      # WMO code
    tempMax:          Float!    # °C
    tempMin:          Float!    # °C
    precipSum:        Float!    # mm
    windMax:          Float!    # km/h
    uvIndexMax:       Float!    # UV index
    snowfallSum:      Float!    # cm
    sunshineDuration: Float!    # seconds
    rankings:         [ActivityScore!]!
  }

  """
  Full 7-day forecast and activity rankings for a city.
  """
  type CityForecast {
    city:      String!
    country:   String!
    lat:       Float!
    lon:       Float!
    fetchedAt: String!          # ISO timestamp of the data fetch
    days:      [DayForecast!]!
  }
  
  """
  Returns 7-day weather forecast with activity rankings for a given city.
  Data is cached in PostgreSQL and refreshed once per day.
  """
  type Query {
    activityRanking(city: String!): CityForecast!
  }
`
