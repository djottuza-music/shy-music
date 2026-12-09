import { useQuery } from '@tanstack/react-query'
import { Check, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Cover, LoadingState } from '../components/States'
import { VerifiedBadge } from '../components/VerifiedBadge'
import { useAuth } from '../contexts/AuthContext'
import { useArtistFollow } from '../hooks/social'
import { listArtists } from '../lib/catalog'
import { formatCount } from '../lib/format'
import { readTaste, saveTaste, starterGenres, starterMoods } from '../lib/taste'
import type { Artist } from '../types'

function toggle(values: string[], value: string) {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value]
}

function FollowArtist({ artist }: { artist: Artist }) {
  const follow = useArtistFollow(artist.id)
  return <div className="welcome-artist">
    <Cover src={artist.avatar_url} alt={`${artist.display_name} profile photo`} className="artist-avatar" />
    <div><strong>{artist.display_name}{artist.verified && <VerifiedBadge />}</strong><span>{formatCount(artist.followers_count)} followers</span></div>
    <button className={`button ${follow.followed ? 'secondary' : 'primary'} compact-button`} onClick={follow.toggle} disabled={follow.busy} aria-pressed={follow.followed}>{follow.followed ? <><Check />Following</> : 'Follow'}</button>
  </div>
}

/** First-run setup: pick genres and moods, then follow a few artists. */
export function WelcomePage() {
  const auth = useAuth()
  const navigate = useNavigate()
  const existing = readTaste(auth.user?.id)
  const [step, setStep] = useState<1 | 2>(1)
  const [genres, setGenres] = useState<string[]>(existing?.genres ?? [])
  const [moods, setMoods] = useState<string[]>(existing?.moods ?? [])
  const artists = useQuery({ queryKey: ['artists'], queryFn: listArtists, enabled: step === 2 })
  const picked = genres.length + moods.length

  const save = (done: boolean) => saveTaste(auth.user?.id, { genres, moods, done })
  const finish = () => { save(true); navigate('/', { replace: true }) }

  if (step === 1) return <div className="welcome-page">
    <span className="eyebrow"><Sparkles />Welcome to SHY</span>
    <h1>What do you love to hear?</h1>
    <p>Pick at least 3. We will use them to fill your Home with music you will like. You can change this any time.</p>
    <section className="welcome-group"><h2>Genres</h2><div className="chip-row">{starterGenres.map((value) => <button key={value} className={`choice-chip ${genres.includes(value) ? 'selected' : ''}`} aria-pressed={genres.includes(value)} onClick={() => setGenres((current) => toggle(current, value))}>{value}</button>)}</div></section>
    <section className="welcome-group"><h2>Moods</h2><div className="chip-row">{starterMoods.map((value) => <button key={value} className={`choice-chip ${moods.includes(value) ? 'selected' : ''}`} aria-pressed={moods.includes(value)} onClick={() => setMoods((current) => toggle(current, value))}>{value}</button>)}</div></section>
    <div className="welcome-actions">
      <button className="button primary" disabled={picked < 3} onClick={() => { save(false); setStep(2) }}>{picked < 3 ? `Pick ${3 - picked} more` : 'Next'}</button>
      <button className="text-button" onClick={() => { saveTaste(auth.user?.id, { genres, moods, done: true }); navigate('/', { replace: true }) }}>Skip for now</button>
    </div>
  </div>

  return <div className="welcome-page">
    <span className="eyebrow"><Sparkles />Almost done</span>
    <h1>Follow a few artists</h1>
    <p>You will hear about their new releases first.</p>
    {!auth.user && <p className="form-message">To follow artists, <Link to="/auth">sign in or create a free account</Link>.</p>}
    {artists.isLoading ? <LoadingState label="Finding artists..." /> : <div className="welcome-artists">{(artists.data ?? []).slice(0, 12).map((artist) => auth.user ? <FollowArtist key={artist.id} artist={artist} /> : <Link key={artist.id} className="welcome-artist" to={`/artists/${artist.slug}`}><Cover src={artist.avatar_url} alt="" className="artist-avatar" /><div><strong>{artist.display_name}</strong><span>{formatCount(artist.followers_count)} followers</span></div></Link>)}</div>}
    <div className="welcome-actions">
      <button className="button primary" onClick={finish}>Start listening</button>
      <button className="text-button" onClick={() => setStep(1)}>Back</button>
    </div>
  </div>
}
