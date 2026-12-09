import { describe, expect, it } from 'vitest'
import { fileSafeName, shareCardFooter, whatsappShareUrl, wrapLines } from './shareCard'

const measure = (value: string) => value.length * 10

describe('wrapLines', () => {
  it('keeps short titles on one line', () => {
    expect(wrapLines('Wake Up', 200, measure)).toEqual(['Wake Up'])
  })
  it('wraps long titles and cuts with an ellipsis after the line limit', () => {
    const lines = wrapLines("If it wasn't for given I wouldn't be forgiven at all", 120, measure, 2)
    expect(lines).toHaveLength(2)
    expect(lines[1].endsWith('…')).toBe(true)
    lines.forEach((line) => expect(measure(line)).toBeLessThanOrEqual(130))
  })
})

describe('share text helpers', () => {
  it('ends KOPA cards with the Motivate call to action', () => {
    expect(shareCardFooter({ artistName: 'Kopa', motivate: true })).toBe('MOTIVATE KOPA @SHYMUSIC')
    expect(shareCardFooter({ artistName: 'Someone' })).toBe('LISTEN FREE @SHYMUSIC')
  })
  it('builds a WhatsApp link with the message and link encoded', () => {
    expect(whatsappShareUrl('Listen to Wake Up', 'https://x.io/t/1')).toBe('https://wa.me/?text=Listen%20to%20Wake%20Up%20https%3A%2F%2Fx.io%2Ft%2F1')
  })
  it('makes safe file names', () => {
    expect(fileSafeName("Côte d'Ivoire: Remix!")).toBe('Cote-dIvoire-Remix')
  })
})
