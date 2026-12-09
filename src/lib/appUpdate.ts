/** Decides what to do when the live site reports a build different from the one running. */
export function shouldReloadForBuild(running: string, live: string | null | undefined, alreadyTried: string | null) {
  if (!live || running === 'dev' || live === 'dev') return false
  if (live === running) return false
  // Never loop: if we already reloaded for this build and still run the old one, stop.
  return alreadyTried !== live
}

/** True when the installed Android app is older than the minimum the site asks for. */
export function nativeUpdateNeeded(installedBuild: string | number | null | undefined, requiredVersionCode: number | null | undefined) {
  const installed = Number(installedBuild)
  const required = Number(requiredVersionCode)
  if (!Number.isFinite(installed) || !Number.isFinite(required) || required <= 0) return false
  return installed < required
}

/** Same page, with a cache-busting parameter so a stale cached index.html is skipped. */
export function freshUrl(href: string, build: string) {
  const url = new URL(href)
  url.searchParams.set('v', build)
  return url.toString()
}
