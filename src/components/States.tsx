import { useState } from 'react'
import { AlertTriangle, Music2 } from 'lucide-react'

export function LoadingState({ label = 'Loading SHY...' }: { label?: string }) {
  return <div className="skeleton-state" role="status" aria-live="polite"><span className="sr-only">{label}</span><i className="skeleton-block skeleton-title" /><i className="skeleton-block" /><i className="skeleton-block skeleton-short" /></div>
}

export function EmptyState({ title, text }: { title: string; text?: string }) {
  return <div className="state state-card"><Music2 aria-hidden="true" /><strong>{title}</strong>{text && <span>{text}</span>}</div>
}

function errorDetails(error: unknown) {
  const value = (error ?? {}) as { code?: string; message?: string }
  const message = typeof value.message === 'string' && value.message ? value.message : ''
  const notFound = value.code === 'PGRST116' || /0 rows|no rows|not found/i.test(message)
  const offline = typeof navigator !== 'undefined' && !navigator.onLine || /failed to fetch|network/i.test(message)
  return { message, notFound, offline }
}

export function ErrorState({ error, retry }: { error: unknown; retry?: () => void }) {
  const { message, notFound, offline } = errorDetails(error)
  if (notFound) return <div className="state state-card error-state"><Music2 aria-hidden="true" /><strong>We could not find that</strong><span>The link may be wrong, or this music is no longer available.</span><a className="button secondary" href={import.meta.env.BASE_URL}>Go to Home</a></div>
  return <div className="state state-card error-state"><AlertTriangle aria-hidden="true" /><strong>{offline ? 'You seem to be offline' : 'Could not load this page'}</strong><span>{offline ? 'Check your internet connection, then try again.' : message || 'Something went wrong. Please try again.'}</span>{retry && <button className="button secondary" onClick={retry}>Try again</button>}</div>
}

export function Cover({ src, alt, className = '' }: { src?: string | null; alt: string; className?: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  if (src && failedSrc !== src) return <img className={`cover ${className}`} src={src} alt={alt} loading="lazy" onError={() => setFailedSrc(src)} />
  return <div className={`cover cover-fallback ${className}`} role="img" aria-label={`${alt} cover`}><span>SHY</span></div>
}
