import { describe, expect, it } from 'vitest'
import { freshUrl, nativeUpdateNeeded, shouldReloadForBuild } from './appUpdate'

describe('shouldReloadForBuild', () => {
  it('reloads when a different build is live', () => {
    expect(shouldReloadForBuild('aaaaaaa', 'bbbbbbb', null)).toBe(true)
  })
  it('does nothing when the build matches or during local development', () => {
    expect(shouldReloadForBuild('aaaaaaa', 'aaaaaaa', null)).toBe(false)
    expect(shouldReloadForBuild('dev', 'bbbbbbb', null)).toBe(false)
    expect(shouldReloadForBuild('aaaaaaa', null, null)).toBe(false)
  })
  it('does not reload again for a build it already tried', () => {
    expect(shouldReloadForBuild('aaaaaaa', 'bbbbbbb', 'bbbbbbb')).toBe(false)
  })
})

describe('nativeUpdateNeeded', () => {
  it('asks for an update only when the installed app is older than required', () => {
    expect(nativeUpdateNeeded('3', 5)).toBe(true)
    expect(nativeUpdateNeeded('5', 5)).toBe(false)
    expect(nativeUpdateNeeded('3', 0)).toBe(false)
    expect(nativeUpdateNeeded(undefined, 5)).toBe(false)
  })
})

describe('freshUrl', () => {
  it('keeps the path and other parameters', () => {
    expect(freshUrl('https://x.io/shy-music/charts?tab=albums', 'abc1234')).toBe('https://x.io/shy-music/charts?tab=albums&v=abc1234')
  })
})
