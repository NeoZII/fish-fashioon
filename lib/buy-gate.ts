'use client'

import type { MouseEvent } from 'react'
import { track, type SignupPlace } from './track'

/**
 * Kakobuy sign-up gate. The first BUY tap opens a small sheet: people with an
 * account go straight to the item, new people get the sign-up link (with the
 * coupons) first. What we know is kept in this browser, in one of three states:
 *
 *   started    tapped a sign-up link, hasn't told us they finished
 *   confirmed  came back and said the account is made
 *   existing   already had an account
 *
 * Only confirmed and existing let BUY through without asking. While started,
 * the picked item is kept: the sheet asks "Account made?" once when they come
 * back, and a small reminder shows on a visit 24 hours or more later.
 */
export { SIGNUP_URL } from './buy-gate-url'

/**
 * Same key the first version used, where any value meant "never ask again":
 * going back to that version can't break BUY.
 */
const SIGNUP_KEY = 'fs:kakobuy-account'
const REMIND_AFTER_MS = 24 * 60 * 60 * 1000
/** Some people finish and never tell us: don't remind them forever. */
const MAX_REMINDERS = 3

export const BUY_GATE_EVENT = 'fs:buy-gate'

export type GateItem = { key: string; link: string; title: string; image: string; price: string }
export type GateStep = 'ask' | 'returned'
export type GateRequest = { item: GateItem; step: GateStep }

type Started = {
  state: 'started'
  /** Last sign-up tap or reminder. */
  at: number
  item: GateItem | null
  /** The "Account made?" question is still to be answered or closed. */
  awaiting: boolean
  /** Reminders shown since the last sign-up tap. */
  reminders: number
}
type Signup = Started | { state: 'confirmed' } | { state: 'existing' }

function parseItem(value: unknown): GateItem | null {
  const v = value as Partial<GateItem> | null
  if (!v || typeof v.link !== 'string' || !/^https?:\/\//i.test(v.link)) return null
  const text = (x: unknown) => (typeof x === 'string' ? x : '')
  return { key: text(v.key), link: v.link, title: text(v.title), image: text(v.image), price: text(v.price) }
}

/** null: nothing known yet. Throws when storage is blocked. */
function readSignup(): Signup | null {
  const raw = window.localStorage.getItem(SIGNUP_KEY)
  if (raw === null) return null
  // Answers saved by the first version. "new" only meant the link was tapped.
  if (raw === 'has-account') return { state: 'existing' }
  if (raw === 'new') return { state: 'started', at: 0, item: null, awaiting: false, reminders: 0 }
  try {
    const v = JSON.parse(raw) as Partial<Started> | null
    const state = v?.state as string | undefined
    if (state === 'confirmed' || state === 'existing') return { state }
    if (v && state === 'started') {
      return {
        state: 'started',
        at: Number(v.at) || 0,
        item: parseItem(v.item),
        awaiting: v.awaiting === true,
        reminders: Number(v.reminders) || 0,
      }
    }
  } catch {
    // unreadable value: ask again
  }
  return null
}

function writeSignup(value: Signup) {
  try {
    window.localStorage.setItem(SIGNUP_KEY, JSON.stringify(value))
  } catch {
    // ignore
  }
}

function updateStarted(change: (s: Started) => Partial<Started>) {
  try {
    const s = readSignup()
    if (s?.state === 'started') writeSignup({ ...s, ...change(s) })
  } catch {
    // ignore
  }
}

/** They told us they have an account: just made (confirmed) or already (existing). */
export function rememberAccount(state: 'confirmed' | 'existing') {
  writeSignup({ state })
}

/** "Account made?" was closed without an answer: don't open it by itself again. */
export function stopAwaiting() {
  updateStarted(() => ({ awaiting: false }))
}

/** A reminder is on screen: the next one is at least 24 hours away. */
export function markReminded() {
  updateStarted((s) => ({ at: Date.now(), awaiting: false, reminders: s.reminders + 1 }))
}

/** What to show someone who opens the site or comes back to the tab. */
export function dueOnReturn(): { show: 'question' | 'reminder'; item: GateItem } | null {
  try {
    const s = readSignup()
    if (s?.state !== 'started' || !s.item) return null
    if (Date.now() - s.at >= REMIND_AFTER_MS) {
      return s.reminders < MAX_REMINDERS ? { show: 'reminder', item: s.item } : null
    }
    return s.awaiting ? { show: 'question', item: s.item } : null
  } catch {
    return null
  }
}

const TAPS_KEY = 'fs:taps'

/**
 * True the first time this browser taps BUY on an item today. The server only
 * counts one tap per person, item and day anyway, so repeats aren't sent
 * (saves a database command each).
 */
function firstTapToday(key: string): boolean {
  try {
    // Same calendar day as the server (Brussels), see dayKey in lib/clicks.ts.
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Brussels' }).format(new Date())
    const saved = JSON.parse(window.localStorage.getItem(TAPS_KEY) || 'null') as { day?: string; keys?: string[] } | null
    const keys = saved && saved.day === today && Array.isArray(saved.keys) ? saved.keys : []
    if (keys.includes(key)) return false
    window.localStorage.setItem(TAPS_KEY, JSON.stringify({ day: today, keys: [...keys, key].slice(-200) }))
    return true
  } catch {
    return true // storage blocked: let the server dedupe
  }
}

/** onClick for every BUY link: counts the tap, opens the sheet until we know they have an account. */
export function onBuyClick(e: MouseEvent<HTMLAnchorElement>, product: GateItem) {
  if (firstTapToday(product.key)) track({ t: 'buy', k: product.key })
  const item = parseItem(product)
  if (!item) return
  let signup: Signup | null
  try {
    signup = readSignup()
  } catch {
    return // storage blocked: never block the BUY link
  }
  if (signup && signup.state !== 'started') return
  // Let ctrl/cmd-click etc. behave normally.
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
  e.preventDefault()
  // The newest pick is the one to keep.
  updateStarted(() => ({ item }))
  window.dispatchEvent(
    new CustomEvent<GateRequest>(BUY_GATE_EVENT, { detail: { item, step: signup ? 'returned' : 'ask' } }),
  )
}

/** onClick for every Kakobuy sign-up link on the site; the sheet also passes the picked item. */
export function onSignupClick(place: SignupPlace, item?: GateItem) {
  track({ t: 'signup', p: place })
  try {
    const s = readSignup()
    if (s && s.state !== 'started') return // they already told us they have an account
    writeSignup({ state: 'started', at: Date.now(), item: item ?? s?.item ?? null, awaiting: true, reminders: 0 })
  } catch {
    // storage blocked
  }
}
