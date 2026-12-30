/** What Sea Watch remembers between runs, in one JSON file. */
import { readFile, rename, writeFile } from 'node:fs/promises'
import { log } from './net.mjs'
import { productId } from './catalogue.mjs'

/** Items that left the catalogue are remembered this long, so an alert can still name them. */
const KEEP_GONE_DAYS = 14

const isMap = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

/**
 * {
 *   count      items in the last normal catalogue
 *   problems   id → open problem
 *   items      key → [title, product, day its shop page was read, day its photo was read, day it was last in the catalogue]
 *   fullDay    last day a full check finished
 *   digest     { week, open } of the last weekly summary
 * }
 * A file from version 1 has no items or digest; one that is broken counts as empty.
 */
export async function readState(file) {
  let data = {}
  try {
    data = JSON.parse(await readFile(file, 'utf8'))
  } catch (err) {
    if (err.code !== 'ENOENT') log(`state file unreadable, starting fresh (${err.message})`)
  }
  if (!isMap(data)) data = {}
  return { ...data, problems: isMap(data.problems) ? data.problems : {}, items: isMap(data.items) ? data.items : {} }
}

/** Written next to the file and renamed, so a stopped run never leaves half a file. */
export async function writeState(file, state) {
  await writeFile(`${file}.tmp`, JSON.stringify(state))
  await rename(`${file}.tmp`, file)
}

/** Brings the remembered items up to date with the catalogue; `day` counts days since 1970. */
export function rememberItems(past, items, day) {
  const next = Object.fromEntries(Object.entries(past).filter(([, m]) => day - m[4] <= KEEP_GONE_DAYS))
  for (const p of items) next[p.key] = [p.title, productId(p.link), past[p.key]?.[2] || 0, past[p.key]?.[3] || 0, day]
  return next
}
