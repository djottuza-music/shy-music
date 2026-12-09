import QRCode from 'qrcode'

export const STORY_WIDTH = 1080
export const STORY_HEIGHT = 1920

export interface ShareCardInput {
  title: string
  artistName: string
  coverUrl?: string | null
  url: string
  /** True for KOPA's songs: the card ends with the Motivate call to action. */
  motivate?: boolean
}

export function shareCardFooter(input: Pick<ShareCardInput, 'artistName' | 'motivate'>) {
  return input.motivate ? `MOTIVATE ${input.artistName.toUpperCase()} @SHYMUSIC` : 'LISTEN FREE @SHYMUSIC'
}

/** Splits a title into at most `maxLines` lines that fit `maxWidth`, adding an ellipsis if it is cut. */
export function wrapLines(text: string, maxWidth: number, measure: (value: string) => number, maxLines = 2) {
  const words = text.trim().split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (measure(next) <= maxWidth || !line) line = next
    else { lines.push(line); line = word }
  }
  if (line) lines.push(line)
  if (lines.length <= maxLines) return lines
  const kept = lines.slice(0, maxLines)
  let last = kept[maxLines - 1]
  while (last.length > 1 && measure(`${last}…`) > maxWidth) last = last.slice(0, -1).trimEnd()
  kept[maxLines - 1] = `${last}…`
  return kept
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Could not load the cover art.'))
    image.src = src
  })
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/** Draws a 1080x1920 story card (WhatsApp Status, TikTok, Instagram) and returns it as a PNG blob. */
export async function createShareCard(input: ShareCardInput): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = STORY_WIDTH
  canvas.height = STORY_HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('This device cannot create images.')
  const font = 'Inter, "Segoe UI", Roboto, Arial, sans-serif'

  const background = ctx.createLinearGradient(0, 0, STORY_WIDTH, STORY_HEIGHT)
  background.addColorStop(0, '#1a0533')
  background.addColorStop(0.55, '#0d0d1a')
  background.addColorStop(1, '#0A0A0F')
  ctx.fillStyle = background
  ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT)

  let cover: HTMLImageElement | null = null
  if (input.coverUrl) cover = await loadImage(input.coverUrl).catch(() => null)

  if (cover) {
    // Soft, dark backdrop made from the cover itself.
    ctx.save()
    ctx.filter = 'blur(60px) brightness(0.45)'
    ctx.drawImage(cover, -200, -200, STORY_WIDTH + 400, STORY_WIDTH + 400)
    ctx.restore()
    const fade = ctx.createLinearGradient(0, 700, 0, STORY_HEIGHT)
    fade.addColorStop(0, 'rgba(10,10,15,0)')
    fade.addColorStop(0.45, 'rgba(10,10,15,0.92)')
    fade.addColorStop(1, '#0A0A0F')
    ctx.fillStyle = fade
    ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT)
  }

  const size = 760
  const x = (STORY_WIDTH - size) / 2
  const y = 220
  ctx.save()
  ctx.shadowColor = 'rgba(124,58,237,0.55)'
  ctx.shadowBlur = 90
  roundedRect(ctx, x, y, size, size, 36)
  ctx.fillStyle = '#16161f'
  ctx.fill()
  ctx.restore()
  ctx.save()
  roundedRect(ctx, x, y, size, size, 36)
  ctx.clip()
  if (cover) ctx.drawImage(cover, x, y, size, size)
  else {
    const art = ctx.createLinearGradient(x, y, x + size, y + size)
    art.addColorStop(0, '#7C3AED')
    art.addColorStop(1, '#1a0533')
    ctx.fillStyle = art
    ctx.fillRect(x, y, size, size)
  }
  ctx.restore()

  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = '#FFFFFF'
  ctx.font = `800 84px ${font}`
  const titleLines = wrapLines(input.title, 920, (value) => ctx.measureText(value).width, 2)
  let textY = y + size + 150
  for (const line of titleLines) { ctx.fillText(line, STORY_WIDTH / 2, textY); textY += 96 }
  ctx.fillStyle = '#C4B5FD'
  ctx.font = `600 52px ${font}`
  ctx.fillText(input.artistName, STORY_WIDTH / 2, textY + 6)

  const qr = document.createElement('canvas')
  await QRCode.toCanvas(qr, input.url, { width: 230, margin: 1, color: { dark: '#0A0A0F', light: '#FFFFFF' } })
  const qrY = STORY_HEIGHT - 430
  ctx.save()
  roundedRect(ctx, (STORY_WIDTH - 270) / 2, qrY - 20, 270, 270, 24)
  ctx.fillStyle = '#FFFFFF'
  ctx.fill()
  ctx.restore()
  ctx.drawImage(qr, (STORY_WIDTH - 230) / 2, qrY)

  ctx.fillStyle = '#A1A1AA'
  ctx.font = `500 34px ${font}`
  ctx.fillText('Scan to listen on SHY Music', STORY_WIDTH / 2, qrY + 300)
  ctx.fillStyle = '#A78BFA'
  ctx.font = `800 40px ${font}`
  ctx.fillText(shareCardFooter(input), STORY_WIDTH / 2, STORY_HEIGHT - 70)

  return new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Could not create the image.')), 'image/png'))
}

/** WhatsApp link that opens a chat picker with the message ready to send. */
export function whatsappShareUrl(text: string, url: string) {
  return `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`
}

export function fileSafeName(value: string) {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 _-]+/g, '').trim().replace(/\s+/g, '-').slice(0, 60) || 'SHY-Music'
}

/** Full public link to a page of the app, for example /tracks/wake-up-123. */
export function shareUrlFor(path: string) {
  return new URL(path.replace(/^\//, ''), `${window.location.origin}${import.meta.env.BASE_URL}`).toString()
}
