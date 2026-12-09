/** Lowercase, no accents, punctuation turned into spaces, single spaces. */
export function normalizeSearch(value: string | null | undefined) {
  return (value ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

/** Edit distance with an early stop once it exceeds `limit`. */
export function editDistance(a: string, b: string, limit = 2) {
  if (Math.abs(a.length - b.length) > limit) return limit + 1
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index)
  for (let i = 1; i <= a.length; i++) {
    const current = [i]
    let rowMin = i
    for (let j = 1; j <= b.length; j++) {
      const value = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      current.push(value)
      rowMin = Math.min(rowMin, value)
    }
    if (rowMin > limit) return limit + 1
    previous = current
  }
  return previous[b.length]
}

function allowedTypos(word: string) {
  return word.length >= 8 ? 2 : word.length >= 4 ? 1 : 0
}

/**
 * How well `query` matches the fields (0 = no match, higher = better).
 * The first field counts most (for example the song title). Every query word must match
 * some word, exactly, as a prefix, or within a small number of typos.
 */
export function searchScore(query: string, fields: Array<string | null | undefined>) {
  const q = normalizeSearch(query)
  if (!q) return 0
  const normalized = fields.map(normalizeSearch)
  const joined = normalized.join(' ')
  const compactQuery = q.replace(/ /g, '')
  let score = 0
  if (normalized[0] === q) score += 100
  else if (normalized[0]?.startsWith(q)) score += 60
  else if (q.length >= 3 && joined.includes(q)) score += 40
  else if (q.length >= 3 && joined.replace(/ /g, '').includes(compactQuery)) score += 30

  const words = normalized.map((field) => field.split(' ').filter(Boolean))
  for (const term of q.split(' ')) {
    let best = 0
    words.forEach((fieldWords, fieldIndex) => {
      const weight = fieldIndex === 0 ? 1 : 0.6
      for (const word of fieldWords) {
        let points = 0
        if (word === term) points = 20
        else if (word.startsWith(term)) points = 14
        else if (term.length >= 4 && editDistance(term, word, allowedTypos(term)) <= allowedTypos(term)) points = 9
        else if (term.length >= 4 && word.length > term.length && editDistance(term, word.slice(0, term.length), 1) <= 1) points = 6
        best = Math.max(best, points * weight)
      }
    })
    if (best === 0 && score === 0) return 0
    score += best
  }
  return Math.round(score)
}

/** Items that match, best first. */
export function rankSearch<T>(items: T[], query: string, fields: (item: T) => Array<string | null | undefined>) {
  return items
    .map((item) => ({ item, score: searchScore(query, fields(item)) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.item)
}

const RECENT_KEY = 'shy-recent-searches'

export function readRecentSearches(): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]')
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string').slice(0, 8) : []
  } catch { return [] }
}

export function rememberSearch(query: string) {
  const clean = query.trim().slice(0, 80)
  if (!clean) return readRecentSearches()
  const next = [clean, ...readRecentSearches().filter((item) => normalizeSearch(item) !== normalizeSearch(clean))].slice(0, 8)
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)) } catch { /* storage unavailable */ }
  return next
}

export function clearRecentSearches() {
  try { localStorage.removeItem(RECENT_KEY) } catch { /* storage unavailable */ }
}
