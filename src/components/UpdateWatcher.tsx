import { App as CapacitorApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { Download, RefreshCw, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { usePlayer } from '../contexts/usePlayer'
import { freshUrl, nativeUpdateNeeded, shouldReloadForBuild } from '../lib/appUpdate'

const CHECK_EVERY_MS = 5 * 60_000
const TRIED_KEY = 'shy-update-tried'

async function fetchJson<T>(file: string): Promise<T | null> {
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}${file}?t=${Date.now()}`, { cache: 'no-store' })
    return response.ok ? await response.json() as T : null
  } catch {
    return null
  }
}

function readTried() {
  try { return sessionStorage.getItem(TRIED_KEY) } catch { return null }
}

/**
 * Keeps the web app and the Android app (which loads the live site) on the newest build.
 * Checks on start, every 5 minutes, and whenever the app comes back to the foreground.
 */
export function UpdateWatcher() {
  const player = usePlayer()
  const playingRef = useRef(player.isPlaying)
  useEffect(() => { playingRef.current = player.isPlaying }, [player.isPlaying])
  const [pendingBuild, setPendingBuild] = useState<string | null>(null)
  const [nativeApk, setNativeApk] = useState<string | null>(null)
  const [dismissed, setDismissed] = useState(false)

  const reload = useCallback((build: string) => {
    try { sessionStorage.setItem(TRIED_KEY, build) } catch { /* storage unavailable */ }
    window.location.replace(freshUrl(window.location.href, build))
  }, [])

  const check = useCallback(async () => {
    const live = await fetchJson<{ build?: string }>('version.json')
    if (live?.build && shouldReloadForBuild(__SHY_BUILD__, live.build, readTried())) {
      // Do not cut off a song: refresh straight away only when nothing is playing.
      if (playingRef.current) setPendingBuild(live.build)
      else reload(live.build)
    }
    if (Capacitor.isNativePlatform()) {
      const [latest, info] = await Promise.all([fetchJson<{ versionCode?: number; apkUrl?: string }>('android-latest.json'), CapacitorApp.getInfo().catch(() => null)])
      if (latest?.apkUrl && nativeUpdateNeeded(info?.build, latest.versionCode)) setNativeApk(latest.apkUrl)
    }
  }, [reload])

  useEffect(() => {
    const first = window.setTimeout(() => void check(), 0)
    const timer = window.setInterval(() => void check(), CHECK_EVERY_MS)
    const onVisible = () => { if (document.visibilityState === 'visible') void check() }
    document.addEventListener('visibilitychange', onVisible)
    let removeResume: (() => Promise<void>) | undefined
    if (Capacitor.isNativePlatform()) void CapacitorApp.addListener('resume', () => void check()).then((handle) => { removeResume = handle.remove })
    return () => { window.clearTimeout(first); window.clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); void removeResume?.() }
  }, [check])

  // Apply a waiting update as soon as the song stops.
  useEffect(() => { if (pendingBuild && !player.isPlaying) reload(pendingBuild) }, [pendingBuild, player.isPlaying, reload])

  if (dismissed) return null
  if (nativeApk) return <div className="update-banner" role="status">
    <span>A new version of the SHY Android app is ready.</span>
    <a className="button primary compact-button" href={nativeApk} target="_blank" rel="noreferrer"><Download />Download</a>
    <button className="icon-button" onClick={() => setDismissed(true)} aria-label="Hide update message"><X /></button>
  </div>
  if (pendingBuild) return <div className="update-banner" role="status">
    <span>SHY has been updated. It will refresh after this song.</span>
    <button className="button secondary compact-button" onClick={() => reload(pendingBuild)}><RefreshCw />Refresh now</button>
  </div>
  return null
}
