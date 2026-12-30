/** Network helpers: timeouts, retries with exponential backoff, Retry-After. */

const UA = 'Mozilla/5.0 (compatible; sea-watch/2.0)'
const MAX_WAIT_MS = 60000

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
export const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a)

/** Retry-After as milliseconds: seconds ("30", "0.5") or an HTTP date. 0 when absent or in the past. */
export function retryAfterMs(value, now = Date.now()) {
  if (!value) return 0
  const seconds = Number(value)
  const ms = Number.isFinite(seconds) ? seconds * 1000 : Date.parse(value) - now
  return ms > 0 ? ms : 0
}

const backoff = (wait, n) => wait * 2 ** (n - 1) * (0.75 + Math.random() / 2)

/**
 * fetch with a timeout that covers the body too. Retries network errors, 429
 * and 5xx, waiting longer each time.
 *
 * read: 'text' or 'json' reads the body inside the retry loop, so a download
 * that breaks halfway is retried as well, and resolves to { res, body }.
 * Without it the raw Response comes back and the caller handles the body.
 */
export async function get(url, { tries = 3, timeout = 20000, wait = 2000, read, ...init } = {}) {
  let last
  for (let n = 1; n <= tries; n++) {
    let pause = backoff(wait, n)
    try {
      const res = await fetch(url, { ...init, headers: { 'User-Agent': UA, ...init.headers }, signal: AbortSignal.timeout(timeout) })
      if (res.status !== 429 && res.status < 500) {
        if (!read) return res
        const text = await res.text()
        return { res, body: read === 'json' && res.ok ? JSON.parse(text) : text }
      }
      last = new Error(`HTTP ${res.status}`)
      pause = Math.max(pause, retryAfterMs(res.headers.get('retry-after')))
      await res.body?.cancel()
    } catch (err) {
      last = err
      // The other side may have received a POST that timed out: sending it again could post twice.
      if (init.method === 'POST' && err.name === 'TimeoutError') break
    }
    if (n < tries) await sleep(Math.min(MAX_WAIT_MS, pause))
  }
  const why = last?.name === 'TimeoutError' ? 'no answer in time' : last instanceof SyntaxError ? 'unreadable answer' : last?.cause?.code || last?.message
  throw new Error(why || 'no answer')
}
