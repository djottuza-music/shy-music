// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { clearRecentSearches, editDistance, normalizeSearch, rankSearch, readRecentSearches, rememberSearch, searchScore } from './search'

describe('normalizeSearch', () => {
  it('ignores case, accents, punctuation and extra spaces', () => {
    expect(normalizeSearch('  Côte   d’Ivoire! ')).toBe('cote d ivoire')
  })
})

describe('searchScore', () => {
  const song = ['Nshilabila', 'KOPA', 'Zamrock']
  it('finds the song with different case, spaces and a typo', () => {
    expect(searchScore('nshilabila', song)).toBeGreaterThan(0)
    expect(searchScore('Nshilabila ', song)).toBeGreaterThan(0)
    expect(searchScore('nshilabla', song)).toBeGreaterThan(0)
    expect(searchScore('nshila', song)).toBeGreaterThan(0)
  })
  it('matches artist and genre words too', () => {
    expect(searchScore('kopa', song)).toBeGreaterThan(0)
    expect(searchScore('zamrok', song)).toBeGreaterThan(0)
  })
  it('does not match unrelated words', () => {
    expect(searchScore('gospel', song)).toBe(0)
    expect(searchScore('ab', song)).toBe(0)
  })
  it('ranks an exact title above a word found elsewhere', () => {
    const items = [{ title: 'Morning Wake', artist: 'Wake Up Crew' }, { title: 'Wake Up', artist: 'KOPA' }]
    expect(rankSearch(items, 'wake up', (item) => [item.title, item.artist])[0].title).toBe('Wake Up')
  })
})

describe('editDistance', () => {
  it('counts single edits', () => {
    expect(editDistance('kopa', 'kpa')).toBe(1)
    expect(editDistance('abcdef', 'zzzzzz', 2)).toBe(3)
  })
})

describe('recent searches', () => {
  beforeEach(() => clearRecentSearches())
  it('keeps the newest first without duplicates, up to 8', () => {
    rememberSearch('kopa')
    rememberSearch('Wake up')
    rememberSearch('KOPA ')
    expect(readRecentSearches()).toEqual(['KOPA', 'Wake up'])
    for (let i = 0; i < 10; i++) rememberSearch(`song ${i}`)
    expect(readRecentSearches()).toHaveLength(8)
  })
})
