import { useSyncExternalStore } from 'react'
import type { Track } from '../types'

export interface Taste { genres: string[]; moods: string[]; done: boolean }

const listeners = new Set<() => void>()
const keyFor = (userId?: string | null) => `shy-taste-v1:${userId ?? 'guest'}`
const cache = new Map<string, Taste | null>()

export function readTaste(userId?: string | null): Taste | null {
  const key = keyFor(userId)
  if (cache.has(key)) return cache.get(key) ?? null
  let value: Taste | null = null
  try {
    const parsed = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (parsed && Array.isArray(parsed.genres) && Array.isArray(parsed.moods)) value = { genres: parsed.genres.filter((item: unknown) => typeof item === 'string'), moods: parsed.moods.filter((item: unknown) => typeof item === 'string'), done: Boolean(parsed.done) }
  } catch { value = null }
  cache.set(key, value)
  return value
}

export function saveTaste(userId: string | null | undefined, taste: Taste) {
  const key = keyFor(userId)
  cache.set(key, taste)
  try { localStorage.setItem(key, JSON.stringify(taste)) } catch { /* storage unavailable */ }
  listeners.forEach((listener) => listener())
}

export function useTaste(userId?: string | null) {
  return useSyncExternalStore(
    (listener) => { listeners.add(listener); return () => listeners.delete(listener) },
    () => readTaste(userId),
    () => null,
  )
}

/** Songs that share the listener's genres or moods, most overlap first, then most played. */
export function tracksForTaste(tracks: Track[], taste: Taste | null, limit = 20) {
  if (!taste || (taste.genres.length + taste.moods.length) === 0) return []
  const genres = new Set(taste.genres)
  const moods = new Set(taste.moods)
  return tracks
    .map((track) => ({ track, score: (track.genres ?? []).filter((item) => genres.has(item)).length * 2 + (track.moods ?? []).filter((item) => moods.has(item)).length }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || (b.track.plays_count ?? 0) - (a.track.plays_count ?? 0))
    .slice(0, limit)
    .map((entry) => entry.track)
}

/** Heading for the personal shelf: names the listener's first genre, or mood if no genre. */
export function tasteShelfTitle(taste: Taste | null) {
  const first = taste?.genres[0] ?? taste?.moods[0]
  return first ? `Because you like ${first}` : 'Picked for you'
}

export const starterGenres = ['Zamrock', 'Kalindula', 'Afrobeats', 'Amapiano', 'Afropop', 'Gospel', 'Hiphop', 'R&B', 'Afrosoul', 'Dancehall', 'Reggae', 'Highlife', 'Kwaito', 'Bongo Flava', 'Pop', 'Lo-fi']
export const starterMoods = ['Chill', 'Spiritual / Devotional', 'Hype / Party', 'Romantic', 'Motivational', 'Late Night', 'Melancholy', 'Uplifting', 'Dark', 'Heartbreak', 'Workout', 'Peaceful']
