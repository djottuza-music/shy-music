// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { downloadWarning, isDataSaverOn, setDataSaver } from './dataSaver'

describe('data saver setting', () => {
  beforeEach(() => localStorage.clear())
  it('is off by default and remembers the listener choice', () => {
    expect(isDataSaverOn()).toBe(false)
    setDataSaver(true)
    expect(isDataSaverOn()).toBe(true)
    setDataSaver(false)
    expect(isDataSaverOn()).toBe(false)
  })
})

describe('downloadWarning', () => {
  it('warns only with data saver on and mobile data', () => {
    expect(downloadWarning(false, true, 5_000_000)).toBeNull()
    expect(downloadWarning(true, false, 5_000_000)).toBeNull()
    expect(downloadWarning(true, true, 5_242_880)).toBe('You are on mobile data. Download this (about 5 MB) anyway?')
    expect(downloadWarning(true, true, null)).toBe('You are on mobile data. Download this anyway?')
  })
})
