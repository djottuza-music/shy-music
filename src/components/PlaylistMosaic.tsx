import { ListMusic } from 'lucide-react'
import { Cover } from './States'

export function PlaylistMosaic({ urls, name, className = '' }: { urls: string[]; name: string; className?: string }) {
  if (!urls.length) return <div className={`playlist-mosaic empty ${className}`} role="img" aria-label={`${name} playlist`}><ListMusic /></div>
  const shown = urls.length >= 4 ? urls.slice(0, 4) : urls.slice(0, 1)
  return <div className={`playlist-mosaic ${shown.length === 1 ? 'single' : ''} ${className}`} role="img" aria-label={`${name} playlist cover`}>
    {shown.map((url) => <Cover key={url} src={url} alt="" />)}
  </div>
}
