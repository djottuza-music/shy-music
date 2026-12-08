import { useQuery, useQueryClient } from '@tanstack/react-query'
import { BarChart3, Disc3, Music2, Pause, Play } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState, ErrorState, LoadingState, Cover } from '../components/States'
import { TrackRow } from '../components/TrackRow'
import { VerifiedBadge } from '../components/VerifiedBadge'
import { usePlayer } from '../contexts/usePlayer'
import { chartLimit, chartPeriods, chartRegions, inChartRegion, type ChartPeriod, type ChartRegion } from '../lib/charts'
import { listPublishedAlbums, listPublishedTracks, listRankedAlbums, listRankedTracks } from '../lib/catalog'
import { formatCount } from '../lib/format'
import type { Album, Track } from '../types'

type ChartKind = 'songs' | 'albums'

function periodDays(period: ChartPeriod) {
  return chartPeriods.find((item) => item.value === period)?.days ?? null
}

async function loadSongChart(period: ChartPeriod): Promise<Track[]> {
  const days = periodDays(period)
  return days ? listRankedTracks('plays', days, 100) : listPublishedTracks(100)
}

async function loadAlbumChart(period: ChartPeriod): Promise<Album[]> {
  const days = periodDays(period)
  if (days) return listRankedAlbums(days, 20)
  const albums = await listPublishedAlbums(100)
  return [...albums].sort((a, b) => (b.stream_count ?? 0) - (a.stream_count ?? 0)).slice(0, 20)
}

export function ChartsPage() {
  const player = usePlayer()
  const [kind, setKind] = useState<ChartKind>('songs')
  const queryClient = useQueryClient()
  const [chosenPeriod, setPeriod] = useState<ChartPeriod | null>(null)
  const [region, setRegion] = useState<ChartRegion>('world')
  // Until the listener picks a period, open on the most recent one that has plays.
  const autoPeriod = useQuery({ queryKey: ['charts', 'auto-period'], queryFn: async () => {
    for (const candidate of ['week', 'month'] as ChartPeriod[]) {
      const tracks = await queryClient.fetchQuery({ queryKey: ['charts', 'songs', candidate], queryFn: () => loadSongChart(candidate) })
      if (tracks.length) return candidate
    }
    return 'all' as ChartPeriod
  }, enabled: chosenPeriod === null })
  const period: ChartPeriod = chosenPeriod ?? autoPeriod.data ?? 'week'
  const periodReady = chosenPeriod !== null || autoPeriod.isSuccess || autoPeriod.isError
  const songs = useQuery({ queryKey: ['charts', 'songs', period], queryFn: () => loadSongChart(period), enabled: kind === 'songs' && periodReady })
  const albums = useQuery({ queryKey: ['charts', 'albums', period], queryFn: () => loadAlbumChart(period), enabled: kind === 'albums' && periodReady })
  const tracks = useMemo(() => (songs.data ?? []).filter((track) => inChartRegion(track.artist?.country, region)).slice(0, chartLimit(region)), [songs.data, region])

  const active = kind === 'songs' ? songs : albums
  const periodLabel = chartPeriods.find((item) => item.value === period)?.label.toLowerCase() ?? ''
  const leader = tracks[0]
  const leaderPlaying = Boolean(leader && player.current?.id === leader.id && player.isPlaying)

  const playChart = async () => {
    if (!leader) return
    if (player.current?.id === leader.id) await player.toggle()
    else await player.play(leader, tracks)
  }

  const controls = <div className="chart-controls">
    <div className="chart-tabs" role="group" aria-label="Chart type">
      <button className={kind === 'songs' ? 'active' : ''} aria-pressed={kind === 'songs'} onClick={() => setKind('songs')}><Music2 />Songs</button>
      <button className={kind === 'albums' ? 'active' : ''} aria-pressed={kind === 'albums'} onClick={() => setKind('albums')}><Disc3 />Albums</button>
    </div>
    <div className="chart-tabs" role="group" aria-label="Chart period">
      {chartPeriods.map((item) => <button key={item.value} className={period === item.value ? 'active' : ''} aria-pressed={period === item.value} onClick={() => setPeriod(item.value)}>{item.label}</button>)}
    </div>
    {kind === 'songs' && <div className="chart-tabs" role="group" aria-label="Chart region">
      {chartRegions.map((item) => <button key={item.value} className={region === item.value ? 'active' : ''} aria-pressed={region === item.value} onClick={() => setRegion(item.value)}>{item.label}</button>)}
    </div>}
  </div>

  const emptyAction = period !== 'all' && <button className="button secondary" onClick={() => setPeriod('all')}>See the all-time chart</button>

  let body
  if (!periodReady || active.isLoading) body = <LoadingState label="Building the charts..." />
  else if (active.error) body = <ErrorState error={active.error} retry={() => void active.refetch()} />
  else if (kind === 'songs') {
    body = tracks.length ? <>
      <section className="chart-leader">
        <Link to={`/tracks/${leader.slug}`} className="chart-leader-art"><Cover src={leader.cover_url} alt={`${leader.title} cover art`} /></Link>
        <div className="chart-leader-copy">
          <span className="eyebrow">Number 1 · {chartRegions.find((item) => item.value === region)?.label} · {periodLabel}</span>
          <h2><Link to={`/tracks/${leader.slug}`}>{leader.title}</Link></h2>
          {leader.artist && <Link className="chart-leader-artist" to={`/artists/${leader.artist.slug}`}>{leader.artist.display_name}{leader.artist.verified && <VerifiedBadge />}</Link>}
          <div className="hero-actions"><button className="button primary" onClick={() => void playChart()}>{leaderPlaying ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}{leaderPlaying ? 'Pause' : `Play top ${tracks.length}`}</button></div>
        </div>
      </section>
      <div className="track-list chart-list">{tracks.map((track, index) => <TrackRow key={track.id} track={track} queue={tracks} index={index} />)}</div>
    </> : <div className="chart-empty"><EmptyState title={`No ${region === 'world' ? 'global' : chartRegions.find((item) => item.value === region)?.label} chart ${period === 'all' ? 'yet' : periodLabel}`} text={region === 'world' ? 'Songs appear here as listeners complete qualifying plays.' : 'Artists need their country set on their profile to appear in regional charts.'} />{emptyAction}</div>
  } else {
    const list = albums.data ?? []
    body = list.length ? <ol className="album-chart">{list.map((album, index) => <li key={album.id}>
      <span className="album-chart-rank">{index + 1}</span>
      <Link to={`/albums/${album.slug}`}><Cover src={album.cover_url} alt={`${album.title} cover art`} /></Link>
      <div><Link className="track-title" to={`/albums/${album.slug}`}>{album.title}</Link><span>{album.artist?.display_name ?? 'SHY Artist'}{album.artist?.verified && <VerifiedBadge />} · {album.track_count ?? 0} tracks · {formatCount(album.stream_count ?? 0)} streams</span></div>
    </li>)}</ol> : <div className="chart-empty"><EmptyState title={`No album chart ${period === 'all' ? 'yet' : periodLabel}`} text="Albums appear here as listeners play their songs." />{emptyAction}</div>
  }

  return <div>
    <div className="page-heading chart-heading"><div><span className="eyebrow"><BarChart3 />SHY Charts</span><h1>The music moving now</h1><p>{period === 'all' ? 'Ranked by total streams on SHY.' : `Ranked by qualifying streams ${periodLabel}.`}</p></div></div>
    {controls}
    {body}
  </div>
}
