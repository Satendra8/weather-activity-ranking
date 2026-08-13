import { DayWeather, ActivityScore, ScoreLabel } from '../types'

function clamp(val: number, min = 0, max = 100): number {
  return Math.min(max, Math.max(min, val))
}

export class ScoringService {
  /**
   * SKIING (0-100)
   */
  scoreSkiing({ snowfallSum, tempMax, tempMin, windMax, weatherCode }: DayWeather): number {
    const snowScore = clamp((snowfallSum / 20) * 100)

    const avgTemp = (tempMax + tempMin) / 2
    let tempScore: number
    if (avgTemp <= -10)     tempScore = 60
    else if (avgTemp <= 0)  tempScore = 100
    else if (avgTemp <= 5)  tempScore = clamp(100 - (avgTemp / 5) * 60)
    else                    tempScore = 0

    const windScore = clamp(100 - ((windMax / 40) * 100))

    const isRain  = (weatherCode >= 61 && weatherCode <= 67) || (weatherCode >= 80 && weatherCode <= 82)
    const isStorm = weatherCode >= 95
    const weatherScore = isStorm ? 0 : isRain ? 20 : 100

    return Math.round(
      snowScore    * 0.50 +
      tempScore    * 0.25 +
      windScore    * 0.15 +
      weatherScore * 0.10
    )
  }

  /**
   * SURFING (0-100)
   */
  scoreSurfing({ windMax, tempMax, weatherCode }: DayWeather): number {
    let windScore: number
    if (windMax < 10)      windScore = clamp((windMax / 10) * 40)
    else if (windMax <= 35) windScore = clamp(40 + ((windMax - 10) / 25) * 60)
    else if (windMax <= 50) windScore = clamp(100 - ((windMax - 35) / 15) * 60)
    else                    windScore = 0

    let tempScore: number
    if (tempMax < 5)        tempScore = 20
    else if (tempMax < 15)  tempScore = clamp(20 + ((tempMax - 5) / 10) * 60)
    else if (tempMax <= 32) tempScore = 100
    else                    tempScore = clamp(100 - ((tempMax - 32) / 10) * 30)

    const isStorm     = weatherCode >= 95
    const isHeavyRain = weatherCode === 65 || weatherCode === 67 || weatherCode === 82
    const weatherScore = isStorm ? 0 : isHeavyRain ? 40 : 100

    return Math.round(
      windScore    * 0.50 +
      tempScore    * 0.30 +
      weatherScore * 0.20
    )
  }

  /**
   * OUTDOOR SIGHTSEEING (0-100)
   */
  scoreOutdoorSightseeing({ sunshineDuration, precipSum, tempMax, windMax }: DayWeather): number {
    const sunshineScore = clamp((sunshineDuration / 36_000) * 100)
    const precipScore = clamp(100 - (precipSum / 20) * 100)

    let tempScore: number
    if (tempMax < 5)        tempScore = 10
    else if (tempMax < 15)  tempScore = clamp(10 + ((tempMax - 5) / 10) * 70)
    else if (tempMax <= 28) tempScore = 100
    else if (tempMax <= 38) tempScore = clamp(100 - ((tempMax - 28) / 10) * 50)
    else                    tempScore = 30

    const windScore = clamp(100 - ((windMax / 40) * 80))

    return Math.round(
      sunshineScore * 0.40 +
      precipScore   * 0.30 +
      tempScore     * 0.20 +
      windScore     * 0.10
    )
  }

  /**
   * INDOOR SIGHTSEEING (0-100)
   */
  scoreIndoorSightseeing(dayData: DayWeather): number {
    const outdoorScore = this.scoreOutdoorSightseeing(dayData)
    return Math.round(clamp(30 + (100 - outdoorScore) * 0.70))
  }

  /**
   * Maps a numeric score to a human-readable label.
   */
  scoreToLabel(score: number): ScoreLabel {
    if (score >= 75) return 'Excellent'
    if (score >= 50) return 'Good'
    if (score >= 25) return 'Fair'
    return 'Poor'
  }

  /**
   * Scores all four activities for a single day.
   */
  scoreDay(day: DayWeather): ActivityScore[] {
    const skiingScore  = this.scoreSkiing(day)
    const surfingScore = this.scoreSurfing(day)
    const outdoorScore = this.scoreOutdoorSightseeing(day)
    const indoorScore  = this.scoreIndoorSightseeing(day)

    return [
      { activity: 'Skiing',              score: skiingScore,  label: this.scoreToLabel(skiingScore) },
      { activity: 'Surfing',             score: surfingScore, label: this.scoreToLabel(surfingScore) },
      { activity: 'Outdoor Sightseeing', score: outdoorScore, label: this.scoreToLabel(outdoorScore) },
      { activity: 'Indoor Sightseeing',  score: indoorScore,  label: this.scoreToLabel(indoorScore) },
    ]
  }
}

export const scoringService = new ScoringService()
