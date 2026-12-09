import { useSyncExternalStore } from 'react'

const KEY = 'shy-data-saver'
const listeners = new Set<() => void>()

type NetworkInfo = { saveData?: boolean; type?: string; effectiveType?: string }
function connection(): NetworkInfo | undefined {
  return typeof navigator === 'undefined' ? undefined : (navigator as Navigator & { connection?: NetworkInfo }).connection
}

/** On unless the listener turned it off; defaults to on when the phone's own data saver is on. */
export function isDataSaverOn() {
  try {
    const stored = localStorage.getItem(KEY)
    if (stored === 'on') return true
    if (stored === 'off') return false
  } catch { /* storage unavailable */ }
  return Boolean(connection()?.saveData)
}

export function setDataSaver(on: boolean) {
  try { localStorage.setItem(KEY, on ? 'on' : 'off') } catch { /* storage unavailable */ }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => { if (event.key === KEY) listener() }
  window.addEventListener('storage', onStorage)
  return () => { listeners.delete(listener); window.removeEventListener('storage', onStorage) }
}

export function useDataSaver() {
  return useSyncExternalStore(subscribe, isDataSaverOn, () => false)
}

/** True when the browser reports a mobile-data connection (only some Android browsers tell us). */
export function onMobileData() {
  const info = connection()
  return info?.type === 'cellular' || (info?.type === undefined && ['slow-2g', '2g', '3g'].includes(info?.effectiveType ?? ''))
}

/** Text for the warning shown before a download, or null when no warning is needed. */
export function downloadWarning(saverOn: boolean, mobile: boolean, sizeBytes?: number | null) {
  if (!saverOn || !mobile) return null
  const size = sizeBytes && sizeBytes > 0 ? ` (about ${Math.max(1, Math.round(sizeBytes / 1_048_576))} MB)` : ''
  return `You are on mobile data. Download this${size} anyway?`
}
