import { Copy, Download, Image as ImageIcon, MessageCircle, Share2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { createShareCard, fileSafeName, shareUrlFor, whatsappShareUrl } from '../lib/shareCard'

interface ShareSheetProps {
  title: string
  artistName: string
  artistSlug?: string | null
  coverUrl?: string | null
  /** App path such as /tracks/wake-up-123 */
  path: string
  kind?: 'song' | 'album'
}

export function ShareSheet({ title, artistName, artistSlug, coverUrl, path, kind = 'song' }: ShareSheetProps) {
  const [open, setOpen] = useState(false)
  const [card, setCard] = useState<{ blob: Blob; url: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const url = shareUrlFor(path)
  const text = `Listen to "${title}" by ${artistName} on SHY Music`
  const fileName = `${fileSafeName(`${artistName} ${title}`)}-SHY.png`

  useEffect(() => () => { if (card) URL.revokeObjectURL(card.url) }, [card])
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setMessage('Link copied.') } catch { setMessage(url) }
  }
  const nativeShare = async () => {
    try { await navigator.share({ title: `${title} on SHY`, text, url }) } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setMessage('Could not open sharing on this device.')
    }
  }
  const makeCard = async () => {
    setBusy(true)
    setMessage('')
    try {
      const blob = await createShareCard({ title, artistName, coverUrl, url, motivate: artistSlug === 'kopa' || artistName.trim().toLowerCase() === 'kopa' })
      setCard({ blob, url: URL.createObjectURL(blob) })
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not create the story card.')
    } finally {
      setBusy(false)
    }
  }
  const shareCard = async () => {
    if (!card) return
    const file = new File([card.blob], fileName, { type: 'image/png' })
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], text: `${text} ${url}` }); return } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }
    setMessage('Sharing images is not supported here. Use Download instead.')
  }

  return <>
    <button className="button secondary" onClick={() => { setOpen(true); setMessage('') }}><Share2 />Share</button>
    {open && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false) }}>
      <section className="modal share-sheet" role="dialog" aria-modal="true" aria-labelledby="share-title">
        <span className="modal-drag-handle" aria-hidden="true" />
        <button className="icon-button modal-close" onClick={() => setOpen(false)} aria-label="Close sharing"><X /></button>
        <h2 id="share-title">Share this {kind}</h2>
        <p className="share-sub">{title} · {artistName}</p>
        <div className="share-options">
          <a className="share-option whatsapp" href={whatsappShareUrl(text, url)} target="_blank" rel="noreferrer"><MessageCircle />WhatsApp</a>
          <button className="share-option" onClick={() => void copy()}><Copy />Copy link</button>
          <button className="share-option" onClick={() => void makeCard()} disabled={busy}><ImageIcon />{busy ? 'Creating…' : 'Story card'}</button>
          {'share' in navigator && <button className="share-option" onClick={() => void nativeShare()}><Share2 />More apps</button>}
        </div>
        {card && <div className="share-card-preview">
          <img src={card.url} alt={`Story card for ${title}`} />
          <div className="hero-actions">
            <a className="button primary" href={card.url} download={fileName}><Download />Download</a>
            {'share' in navigator && <button className="button secondary" onClick={() => void shareCard()}><Share2 />Share image</button>}
          </div>
          <p className="share-hint">Post it to WhatsApp Status, TikTok or Instagram Stories. Fans scan the code to listen.</p>
        </div>}
        {message && <p className="form-message" role="status">{message}</p>}
      </section>
    </div>}
  </>
}
