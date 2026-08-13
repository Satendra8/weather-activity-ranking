# Weather Activity Ranking

A **Node.js + GraphQL** backend service that takes a city/town name and ranks how good the next 7 days will be for:

- 🎿 **Skiing**
- 🏄 **Surfing**
- 🏛️ **Outdoor Sightseeing**
- 🎭 **Indoor Sightseeing**

Weather data from [Open-Meteo](https://open-meteo.com) — free, no API key required.

---

## Stack

| Layer | Technology |
|-------|-------|
| Runtime | Node.js v24.14.0 |
| API | GraphQL via `@apollo/server` v5 + `@as-integrations/express5` |
| Framework | Express v5 |
| Storage | PostgreSQL (via `pg`) |
| Weather | Open-Meteo (forecast + geocoding APIs) |

## Architecture (Controller-Service-Repository)

```
src/
├── controllers/            # Controller layer — validates input & maps GraphQL requests
│   └── weather.controller.ts
├── services/               # Business Service layer
│   ├── weather.service.ts  # Main orchestrator (caching, geocoding, scoring, persistence)
│   ├── open-meteo.service.ts # External API service (Open-Meteo Geocoding & Forecast API)
│   └── scoring.service.ts  # Pure business logic (activity scoring algorithms)
├── repositories/           # Repository layer — database operations
│   └── weather.repository.ts # PostgreSQL queries and upserts
├── db/                     # DB Connection pool singleton & table migrations
│   └── index.ts
├── graphql/                # GraphQL SDL schemas & resolver bindings
│   ├── schema.ts
│   └── resolvers.ts
├── types.ts                # Shared domain interfaces & types
└── index.ts                # Application entrypoint & Express/Apollo bootstrap
```

## How to Run

```bash
# 1. Clone and install (using Node v24)
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env with your PostgreSQL credentials

# 3. Start the server
npm start

# 4. Development mode (auto-restart)
npm run dev
```

Server starts at: **http://localhost:4000/graphql**

## Example Query

```graphql
query {
  activityRanking(city: "London") {
    city
    country
    fetchedAt
    days {
      date
      tempMax
      tempMin
      precipSum
      rankings {
        activity
        score
        label
      }
    }
  }
}
```

## Scoring Algorithm

Each activity is scored **0–100** using documented weighted formulas against Open-Meteo daily variables:

### Skiing
- 50% **Snowfall** — fresh snow is the #1 factor
- 25% **Temperature** — ideal −10°C to 0°C; above 5°C = slushy
- 15% **Wind** — above 40 km/h = dangerous whiteout conditions
- 10% **Weather code** — rain penalised heavily (melts snow, icy runs)

### Surfing
- 50% **Wind** — 15–35 km/h creates optimal swell; calm = flat, storm = dangerous
- 30% **Temperature** — comfortable paddling above 15°C
- 20% **Weather code** — thunderstorms disqualify the day

### Outdoor Sightseeing
- 40% **Sunshine duration** — the biggest driver of a great tourist day
- 30% **Precipitation** — even 5mm of rain noticeably impacts score
- 20% **Temperature** — ideal 15–28°C
- 10% **Wind** — strong wind is unpleasant for walking

### Indoor Sightseeing
- Inverse of outdoor score — bad weather outside = great museum day
- Floor of 30 so museums are always at least a "Fair" option

**Labels**: Poor (0–24) · Fair (25–49) · Good (50–74) · Excellent (75–100)

## Caching & Refresh Strategy

On each query:
1. Normalise city name to a lowercase key
2. Check PostgreSQL for rows where `city_key = ? AND forecast_date >= today`
3. **Cache hit** (7 rows found) → return instantly, no API call
4. **Cache miss** → geocode city → fetch Open-Meteo → score → `UPSERT` into DB

Data is **at most 1 day stale**. No background jobs needed — the refresh is triggered lazily on the first query of each new day.

## Assumptions

- Top geocoding result is used for ambiguous city names (e.g. "Paris" → Paris, France)
- Wind speed is used as a swell proxy for surfing — Open-Meteo daily doesn't include wave height
- Scores are intentionally transparent and rule-based, not ML-derived, so reviewers can follow the logic
- The `master` database is used as-is; the service creates its own `weather_cache` table on startup



# Steps

## Basic Setup

1. Create simple express server
2. add apollo server
3. make a simple schema and resolver grapql
4. add basic database connectivity (postgreSQL)
5. create resolver function
  - validate city
  - check the data in cache (basically postgresdb)
  - if data found return the same after formatting the response (no need api call)
  - get geocode by city (by using geocoding-api), validate response
  - Now finally call the openmeteo-api using the geocode data and get forecast
  - get the forecast and score
  - and upsert in the database
  - fetch the record again (for freshness)
  - format the response and return
6. write scoring in scoring service
7. write queries to get and upsert data in db
    


## Optimazation
  1. use singleton for db connection and close connection if server closed
  2. add types and interfaces where ever possible
  3. add validations
  4. use the controller, service and repository pattern
  5. move static urls in constant file
  6. code cleanup
  7. update readme


## Future scope

  1. we can use strategy pattern to connect with different weather api (openweather, weathe)
  2. we can use better caching systems (like redis)
  3. typeorm can be used instead of raw query (make db independent)
  4. add relevent indexes (mostly on city and date)
  5. logging monitoring can be added
  6. add authorization and authentication
  7. add unit tests
  8. for scoring logic in future we can use strategy desing pattern to select different kind of algorithms
  9. add a global error handlding middleware