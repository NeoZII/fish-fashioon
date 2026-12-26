'use client'

import { useSyncExternalStore } from 'react'

/**
 * "My Haul": items someone plans to order together, with quantities. Saved in
 * the visitor's browser (localStorage), no account, like My Favourites.
 */
export type HaulEntry = {
  /** Item key (lib/item-key.ts). */
  k: string
  quantity: number
  /** Already opened on Kakobuy from the haul page. */
  opened: boolean
}

const STORAGE_KEY = 'fs:haul'
const CHANGE_EVENT = 'fs:haul-change'
export const HAUL_MAX = 50
export const QUANTITY_MAX = 9
const EMPTY: HaulEntry[] = []

let cache: HaulEntry[] | null = null

function parse(raw: string | null): HaulEntry[] {
  const list: unknown = raw ? JSON.parse(raw) : []
  if (!Array.isArray(list)) return []
  const seen = new Set<string>()
  return list
    .flatMap((e: Partial<HaulEntry> | null) => {
      if (!e || typeof e.k !== 'string' || seen.has(e.k)) return []
      seen.add(e.k)
      const quantity = Math.min(QUANTITY_MAX, Math.max(1, Math.round(Number(e.quantity)) || 1))
      return [{ k: e.k, quantity, opened: e.opened === true }]
    })
    .slice(0, HAUL_MAX)
}

function read(): HaulEntry[] {
  if (cache) return cache
  try {
    cache = parse(window.localStorage.getItem(STORAGE_KEY))
  } catch {
    cache = [] // storage blocked or unreadable
  }
  return cache
}

function write(list: HaulEntry[]) {
  cache = list
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
  } catch {
    // Storage full or blocked: keep the in-memory list for this visit.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY) return
    cache = null // another tab changed it
    onChange()
  }
  window.addEventListener(CHANGE_EVENT, onChange)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange)
    window.removeEventListener('storage', onStorage)
  }
}

/** Add items that aren't in the haul yet, at the end, up to HAUL_MAX. */
export function addToHaul(keys: string[]) {
  const list = read()
  const have = new Set(list.map((e) => e.k))
  const fresh = [...new Set(keys)].filter((k) => !have.has(k))
  if (fresh.length) write([...list, ...fresh.map((k) => ({ k, quantity: 1, opened: false }))].slice(0, HAUL_MAX))
}

export function removeFromHaul(keys: string[]) {
  const drop = new Set(keys)
  write(read().filter((e) => !drop.has(e.k)))
}

export function setHaulQuantity(key: string, quantity: number) {
  const q = Math.min(QUANTITY_MAX, Math.max(1, quantity))
  write(read().map((e) => (e.k === key ? { ...e, quantity: q } : e)))
}

export function markHaulOpened(key: string) {
  write(read().map((e) => (e.k === key ? { ...e, opened: true } : e)))
}

/** Forget which items were opened, to go through the haul again. */
export function resetHaulOpened() {
  write(read().map((e) => ({ ...e, opened: false })))
}

/** The haul, in the order items were added; empty during server render. */
export function useHaul(): HaulEntry[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY)
}
