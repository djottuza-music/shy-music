import { describe, expect, it } from 'vitest'
import { nextPlaylistPosition } from './playlists'

describe('nextPlaylistPosition', () => {
  it('starts an empty playlist at position 0', () => {
    expect(nextPlaylistPosition([])).toBe(0)
  })

  it('goes after the highest position even when earlier songs were removed', () => {
    expect(nextPlaylistPosition([0, 2, 5])).toBe(6)
  })

  it('ignores a song left in the temporary swap slot', () => {
    expect(nextPlaylistPosition([0, 1, 2_000_000_000])).toBe(2)
  })
})
