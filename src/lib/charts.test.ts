import { describe, expect, it } from 'vitest'
import { chartLimit, inChartRegion } from './charts'

describe('chart regions', () => {
  it('matches Zambia regardless of case or spacing', () => {
    expect(inChartRegion(' Zambia ', 'zambia')).toBe(true)
    expect(inChartRegion('Malawi', 'zambia')).toBe(false)
  })

  it('includes African countries, including accented spellings', () => {
    expect(inChartRegion('Malawi', 'africa')).toBe(true)
    expect(inChartRegion("Côte d'Ivoire", 'africa')).toBe(true)
    expect(inChartRegion('Brazil', 'africa')).toBe(false)
  })

  it('treats a missing country as outside regional charts but inside the global chart', () => {
    expect(inChartRegion(null, 'africa')).toBe(false)
    expect(inChartRegion(undefined, 'world')).toBe(true)
  })

  it('limits the Zambia chart to 50 entries', () => {
    expect(chartLimit('zambia')).toBe(50)
    expect(chartLimit('world')).toBe(100)
  })
})
