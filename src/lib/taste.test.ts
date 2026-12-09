// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import type { Track } from '../types'
import { readTaste, saveTaste, tasteShelfTitle, tracksForTaste } from './taste'

const track = (id: string, genres: string[], moods: string[], plays = 0) => ({ id, genres, moods, plays_count: plays }) as unknown as Track

describe('taste', () => {
  it('saves and reads per user', () => {
    saveTaste('user-1', { genres: ['Zamrock'], moods: ['Dark'], done: true })
    expect(readTaste('user-1')?.genres).toEqual(['Zamrock'])
    expect(readTaste('user-2')).toBeNull()
  })
  it('orders songs by how much they match, then by plays', () => {
    const tracks = [track('a', ['Gospel'], []), track('b', ['Zamrock'], ['Dark'], 5), track('c', ['Zamrock'], [], 50), track('d', ['Pop'], [])]
    expect(tracksForTaste(tracks, { genres: ['Zamrock', 'Gospel'], moods: ['Dark'], done: true }).map((item) => item.id)).toEqual(['b', 'c', 'a'])
    expect(tracksForTaste(tracks, null)).toEqual([])
  })
  it('names the shelf after the first choice', () => {
    expect(tasteShelfTitle({ genres: ['Kalindula'], moods: [], done: true })).toBe('Because you like Kalindula')
    expect(tasteShelfTitle({ genres: [], moods: ['Chill'], done: true })).toBe('Because you like Chill')
  })
})
