import { publicStorageUrl, requireSupabase } from './supabase'

/** Temporary slot used while swapping two songs, so the unique (playlist, position) rule is never broken. */
const SWAP_SLOT = 2_000_000_000

export function nextPlaylistPosition(positions: number[]) {
  return positions.reduce((highest, position) => (position >= SWAP_SLOT ? highest : Math.max(highest, position)), -1) + 1
}

export async function addTrackToPlaylist(playlistId: string, trackId: string) {
  const db = requireSupabase()
  const { data, error: positionError } = await db.from('playlist_tracks').select('position').eq('playlist_id', playlistId).lt('position', SWAP_SLOT).order('position', { ascending: false }).limit(1)
  if (positionError) throw positionError
  const { error } = await db.from('playlist_tracks').insert({ playlist_id: playlistId, track_id: trackId, position: nextPlaylistPosition((data ?? []).map((row) => row.position)) })
  if (error?.code === '23505') {
    const { data: existing } = await db.from('playlist_tracks').select('track_id').eq('playlist_id', playlistId).eq('track_id', trackId).maybeSingle()
    throw new Error(existing ? 'This song is already in that playlist.' : 'The playlist changed at the same time. Please try again.')
  }
  if (error) throw error
  await db.from('playlists').update({ updated_at: new Date().toISOString() }).eq('id', playlistId)
}

export async function swapPlaylistTracks(playlistId: string, first: { trackId: string; position: number }, second: { trackId: string; position: number }) {
  const db = requireSupabase()
  const move = async (trackId: string, position: number) => {
    const { error } = await db.from('playlist_tracks').update({ position }).eq('playlist_id', playlistId).eq('track_id', trackId)
    if (error) throw error
  }
  await move(first.trackId, SWAP_SLOT)
  await move(second.trackId, first.position)
  await move(first.trackId, second.position)
}

type CoverRow = { position?: number; track?: { cover_path?: string | null; album?: { cover_path?: string | null } | null } | null }

/** Up to four distinct cover images, in playlist order. */
export function playlistCoverUrls(rows: CoverRow[] | null | undefined) {
  const urls: string[] = []
  for (const row of [...(rows ?? [])].sort((a, b) => (a.position ?? 0) - (b.position ?? 0))) {
    const url = publicStorageUrl('covers', row.track?.cover_path ?? row.track?.album?.cover_path ?? null)
    if (url && !urls.includes(url)) urls.push(url)
    if (urls.length === 4) break
  }
  return urls
}
