import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, Pencil, Play, Share2, Shuffle, Trash2, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { PlaylistMosaic } from '../components/PlaylistMosaic'
import { EmptyState, ErrorState, LoadingState } from '../components/States'
import { TrackRow } from '../components/TrackRow'
import { useAuth } from '../contexts/AuthContext'
import { usePlayer } from '../contexts/usePlayer'
import { playlistCoverUrls, swapPlaylistTracks } from '../lib/playlists'
import { publicStorageUrl, requireSupabase } from '../lib/supabase'
import type { Playlist, Track } from '../types'

type PlaylistTrack = Track & { playlist_position: number }

function totalDuration(tracks: Track[]) {
  const minutes = Math.round(tracks.reduce((sum, track) => sum + Number(track.duration_seconds ?? 0), 0) / 60)
  if (minutes < 60) return `${minutes} min`
  return `${Math.floor(minutes / 60)} hr ${minutes % 60} min`
}

export function PlaylistPage() {
  const { id = '' } = useParams()
  const auth = useAuth()
  const player = usePlayer()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ name: '', description: '', isPublic: false })
  const [notice, setNotice] = useState('')
  const query = useQuery({ queryKey: ['playlist', id], queryFn: async () => {
    const db = requireSupabase()
    const [playlistResult, tracksResult] = await Promise.all([
      db.from('playlists').select('*').eq('id', id).single(),
      db.from('playlist_tracks').select('position, track:tracks(*, artist:artists(display_name,slug,avatar_url,verified,country), album:albums(title,slug,cover_path))').eq('playlist_id', id).order('position'),
    ])
    if (playlistResult.error) throw playlistResult.error.code === 'PGRST116' ? new Error('This playlist is private or no longer exists.') : playlistResult.error
    if (tracksResult.error) throw tracksResult.error
    const rows = (tracksResult.data ?? []).filter((row: any) => row.track)
    const tracks = rows.map((row: any) => ({ ...row.track, playlist_position: row.position, cover_url: publicStorageUrl('covers', row.track.cover_path ?? row.track.album?.cover_path) })) as PlaylistTrack[]
    return { playlist: playlistResult.data as Playlist, tracks, coverUrls: playlistCoverUrls(rows as never) }
  }, enabled: Boolean(id) })
  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['playlist', id] })
    await queryClient.invalidateQueries({ queryKey: ['playlists'] })
  }
  const remove = useMutation({ mutationFn: async (trackId: string) => {
    const { error } = await requireSupabase().from('playlist_tracks').delete().eq('playlist_id', id).eq('track_id', trackId)
    if (error) throw error
  }, onSuccess: refresh })
  const move = useMutation({ mutationFn: async ({ index, direction }: { index: number; direction: -1 | 1 }) => {
    const tracks = query.data?.tracks ?? []
    const current = tracks[index]
    const other = tracks[index + direction]
    if (!current || !other) return
    await swapPlaylistTracks(id, { trackId: current.id, position: current.playlist_position }, { trackId: other.id, position: other.playlist_position })
  }, onSettled: refresh })
  const save = useMutation({ mutationFn: async () => {
    const name = form.name.trim()
    if (!name) throw new Error('Give your playlist a name.')
    const description = form.description.trim()
    const { error } = await requireSupabase().from('playlists').update({ name, description: description || null, is_public: form.isPublic }).eq('id', id)
    if (error) throw error
  }, onSuccess: async () => { setEditing(false); setNotice('Playlist updated.'); await refresh(); await queryClient.invalidateQueries({ queryKey: ['playlist-picker'] }) } })
  const deletePlaylist = useMutation({ mutationFn: async () => {
    const { error } = await requireSupabase().from('playlists').delete().eq('id', id)
    if (error) throw error
  }, onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ['playlists'] }); await queryClient.invalidateQueries({ queryKey: ['playlist-picker'] }); navigate('/library') } })

  if (query.isLoading) return <LoadingState label="Loading playlist..." />
  if (query.error) return <ErrorState error={query.error} retry={() => query.refetch()} />
  if (!query.data) return null
  const { playlist, tracks, coverUrls } = query.data
  const owner = auth.user?.id === playlist.user_id
  const busy = move.isPending || remove.isPending
  const share = async () => {
    const url = window.location.href
    try {
      if (navigator.share) await navigator.share({ title: `${playlist.name} on SHY`, url })
      else { await navigator.clipboard.writeText(url); setNotice('Playlist link copied.') }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setNotice('Could not share this playlist.')
    }
  }
  const startEditing = () => { setForm({ name: playlist.name, description: playlist.description ?? '', isPublic: playlist.is_public }); setNotice(''); setEditing(true) }
  const shuffle = () => {
    const order = [...tracks]
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]] }
    void player.play(order[0], order)
  }
  const submit = (event: FormEvent) => { event.preventDefault(); save.mutate() }

  return <div>
    <section className="playlist-hero">
      <PlaylistMosaic urls={coverUrls} name={playlist.name} className="playlist-cover" />
      <div>
        <span className="eyebrow">{playlist.is_public ? 'Public playlist' : 'Private playlist'}</span>
        <h1>{playlist.name}</h1>
        {playlist.description && <p>{playlist.description}</p>}
        <p>{tracks.length} {tracks.length === 1 ? 'song' : 'songs'}{tracks.length > 0 && ` · ${totalDuration(tracks)}`}</p>
        <div className="hero-actions">
          {tracks[0] && <button className="button primary" onClick={() => void player.play(tracks[0], tracks)}><Play fill="currentColor" />Play</button>}
          {tracks.length > 1 && <button className="button secondary" onClick={shuffle}><Shuffle />Shuffle</button>}
          {playlist.is_public && <button className="icon-button playlist-share-button" onClick={() => void share()} aria-label="Share playlist"><Share2 /></button>}
          {owner && !editing && <button className="button secondary" onClick={startEditing}><Pencil />Edit</button>}
          {owner && <button className="button secondary" onClick={() => { if (window.confirm(`Delete ${playlist.name}? This cannot be undone.`)) deletePlaylist.mutate() }} disabled={deletePlaylist.isPending}><Trash2 />Delete</button>}
        </div>
        {notice && <p role="status">{notice}</p>}
      </div>
    </section>
    {owner && editing && <form className="dashboard-panel form-stack playlist-edit" onSubmit={submit}>
      <h2>Edit playlist</h2>
      <label>Name<input value={form.name} maxLength={100} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
      <label>Description<textarea value={form.description} maxLength={500} rows={3} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="What is this playlist for?" /></label>
      <label className="check-label"><input type="checkbox" checked={form.isPublic} onChange={(event) => setForm({ ...form, isPublic: event.target.checked })} />Allow anyone with the link to listen</label>
      {save.error && <p className="form-message error" role="alert">{save.error.message}</p>}
      <div className="hero-actions"><button className="button primary" disabled={save.isPending}>Save changes</button><button type="button" className="button secondary" onClick={() => setEditing(false)}><X />Cancel</button></div>
    </form>}
    {(move.error || remove.error) && <p className="form-message error" role="alert">{(move.error ?? remove.error)?.message}</p>}
    {tracks.length ? <div className="playlist-track-list">{tracks.map((track, index) => <div className="playlist-track" key={track.id}>
      <TrackRow track={track} queue={tracks} index={index} showShare />
      {owner && <div className="playlist-track-tools">
        <button className="icon-button" onClick={() => move.mutate({ index, direction: -1 })} disabled={busy || index === 0} aria-label={`Move ${track.title} up`}><ArrowUp /></button>
        <button className="icon-button" onClick={() => move.mutate({ index, direction: 1 })} disabled={busy || index === tracks.length - 1} aria-label={`Move ${track.title} down`}><ArrowDown /></button>
        <button className="text-button remove-track" onClick={() => remove.mutate(track.id)} disabled={busy}>Remove</button>
      </div>}
    </div>)}</div> : <EmptyState title="This playlist is empty" text={owner ? "Open any song's ... menu and choose Add to playlist." : 'The owner has not added any songs yet.'} />}
  </div>
}
