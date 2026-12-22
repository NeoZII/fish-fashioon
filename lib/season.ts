/**
 * Which look the offer banner on the home menu and its page (/burberry) have.
 * They switch by themselves on these dates (Brussels time, UTC+1 in winter):
 * Christmas until 25 December, New Year until 15 January, then plain.
 */
export type Season = 'christmas' | 'newyear' | 'plain'

const NEW_YEAR_FROM = Date.parse('2026-12-26T00:00:00+01:00')
const PLAIN_FROM = Date.parse('2027-01-16T00:00:00+01:00')

export function currentSeason(now: number = Date.now()): Season {
  if (now >= PLAIN_FROM) return 'plain'
  return now >= NEW_YEAR_FROM ? 'newyear' : 'christmas'
}

/** Sign-up tap counter name per season (see app/api/track). */
export const SEASON_PLACE = { christmas: 'christmas', newyear: 'newyear', plain: 'offer' } as const
