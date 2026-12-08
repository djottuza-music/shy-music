import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Heart, ListMusic, Play, Plus, UsersRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { ArtistCard } from '../components/Cards'
import { PlaylistMosaic } from '../components/PlaylistMosaic'
import { EmptyState, ErrorState, LoadingState } from '../components/States'
import { TrackRow } from '../components/TrackRow'
import { useAuth } from '../contexts/AuthContext'
import { usePlayer } from '../contexts/usePlayer'
import { playlistCoverUrls } from '../lib/playlists'
import { publicStorageUrl, requireSupabase } from '../lib/supabase'
import type { Artist, Playlist, Track } from '../types'

type LibraryTab = 'liked' | 'playlists' | 'artists'
type LibraryPlaylist = Playlist & { track_count: number; cover_urls: string[] }

export function LibraryPage() {
  const auth = useAuth()
  const player = usePlayer()
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<LibraryTab>('liked')
  const [name, setName] = useState('')
  const [isPublic, setPublic] = useState(false)
  const liked = useQuery({ queryKey: ['library', auth.user?.id], queryFn: async () => {
    const { data, error } = await requireSupabase().from('likes').select('track:tracks(*, artist:artists(display_name,slug,avatar_url,verified,country), album:albums(title,slug,cover_path))').eq('user_id', auth.user!.id).order('created_at', { ascending: false })
    if (error) throw error
    return (data ?? []).filter((row: any) => row.track).map((row: any) => ({ ...row.track, cover_url: publicStorageUrl('covers', row.track.cover_path ?? row.track.album?.cover_path) })) as Track[]
  }, enabled: Boolean(auth.user) })
  const playlists = useQuery({ queryKey: ['playlists', auth.user?.id], queryFn: async () => {
    const { data, error } = await requireSupabase().from('playlists').select('*, playlist_tracks(position, track:tracks(cover_path, album:albums(cover_path)))').eq('user_id', auth.user!.id).order('updated_at', { ascending: false })
    if (error) throw error
    return (data ?? []).map(({ playlist_tracks: rows, ...playlist }: any) => ({ ...playlist, track_count: rows?.length ?? 0, cover_urls: playlistCoverUrls(rows) })) as LibraryPlaylist[]
  }, enabled: Boolean(auth.user) })
  const artists = useQuery({ queryKey: ['followed-artists', auth.user?.id], queryFn: async () => {
    const { data, error } = await requireSupabase().from('follows').select('created_at, artist:artists(*)').eq('user_id', auth.user!.id).order('created_at', { ascending: false })
    if (error) throw error
    return (data ?? []).map((row: any) => row.artist).filter((artist: Artist | null) => artist?.is_active) as Artist[]
  }, enabled: Boolean(auth.user && tab === 'artists') })
  const create = useMutation({ mutationFn: async () => {
    const cleanName = name.trim()
    if (!cleanName) throw new Error('Give your playlist a name.')
    const { error } = await requireSupabase().from('playlists').insert({ user_id: auth.user!.id, name: cleanName, is_public: isPublic })
    if (error) throw error
  }, onSuccess: async () => {
    setName('')
    setPublic(false)
    await queryClient.invalidateQueries({ queryKey: ['playlists', auth.user?.id] })
    await queryClient.invalidateQueries({ queryKey: ['playlist-picker'] })
  } })

  if (auth.loading) return <LoadingState />
  if (!auth.user) return <Navigate to="/auth" replace />
  if (liked.isLoading || playlists.isLoading) return <LoadingState label="Loading your library..." />
  const loadError = liked.error || playlists.error
  if (loadError) return <ErrorState error={loadError} retry={() => { void liked.refetch(); void playlists.refetch() }} />

  const likedTracks = liked.data ?? []
  const submit = (event: FormEvent) => { event.preventDefault(); create.mutate() }

  let content
  if (tab === 'liked') {
    content = likedTracks.length ? <>
      <div className="hero-actions library-actions"><button className="button primary" onClick={() => void player.play(likedTracks[0], likedTracks)}><Play fill="currentColor" />Play liked songs</button><span>{likedTracks.length} songs</span></div>
      <div className="track-list">{likedTracks.map((track, index) => <TrackRow key={track.id} track={track} queue={likedTracks} index={index} />)}</div>
    </> : <EmptyState title="Your liked songs are quiet" text="Tap the heart on any song and it will appear here." />
  } else if (tab === 'playlists') {
    content = <div className="playlist-layout">
      <form className="dashboard-panel form-stack" onSubmit={submit}><h2>New playlist</h2><label>Playlist name<input value={name} maxLength={100} onChange={(event) => setName(event.target.value)} placeholder="Late night favourites" /></label><label className="check-label"><input type="checkbox" checked={isPublic} onChange={(event) => setPublic(event.target.checked)} />Allow anyone with the link to listen</label>{create.error && <p className="form-message error" role="alert">{create.error.message}</p>}{create.isSuccess && <p className="form-message success" role="status">Playlist created.</p>}<button className="button primary" disabled={create.isPending}><Plus />Create playlist</button></form>
      <section><div className="section-heading"><h2>Your playlists</h2></div>{playlists.data?.length ? <div className="playlist-grid">{playlists.data.map((playlist) => <Link className="playlist-card" to={`/playlists/${playlist.id}`} key={playlist.id}><PlaylistMosaic urls={playlist.cover_urls} name={playlist.name} /><div><strong>{playlist.name}</strong><span>{playlist.track_count} {playlist.track_count === 1 ? 'song' : 'songs'} · {playlist.is_public ? 'Public' : 'Private'}</span></div></Link>)}</div> : <EmptyState title="No playlists yet" text="Create one, then add songs from any song's ... menu." />}</section>
    </div>
  } else if (artists.isLoading) content = <LoadingState label="Loading artists you follow..." />
  else if (artists.error) content = <ErrorState error={artists.error} retry={() => void artists.refetch()} />
  else content = artists.data?.length ? <div className="artist-grid followed-artists">{artists.data.map((artist) => <ArtistCard key={artist.id} artist={artist} />)}</div> : <div className="chart-empty"><EmptyState title="You are not following anyone yet" text="Follow artists from their profile to keep them here." /><Link className="button secondary" to="/artists">Find artists</Link></div>

  return <div>
    <div className="page-heading"><div><span className="eyebrow">Your library</span><h1>Saved music</h1><p>Liked songs, your playlists and the artists you follow, all in one place.</p></div></div>
    <nav className="library-tabs" aria-label="Library sections">
      <button className={tab === 'liked' ? 'active' : ''} aria-pressed={tab === 'liked'} onClick={() => setTab('liked')}><Heart />Liked songs</button>
      <button className={tab === 'playlists' ? 'active' : ''} aria-pressed={tab === 'playlists'} onClick={() => setTab('playlists')}><ListMusic />Playlists</button>
      <button className={tab === 'artists' ? 'active' : ''} aria-pressed={tab === 'artists'} onClick={() => setTab('artists')}><UsersRound />Artists</button>
    </nav>
    {content}
  </div>
}
