import { describe, expect, it } from 'vitest'
// @ts-expect-error plain JavaScript build script without type declarations
import { clip, escapeHtml, safeSlug, storageUrl, withMeta } from '../../scripts/seo.mjs'

const template = `<html><head>
    <meta name="description" content="old" />
    <meta property="og:title" content="old" />
    <meta name="twitter:card" content="summary" />
    <title>SHY Music</title>
  </head><body></body></html>`

describe('withMeta', () => {
  it('replaces the title and every preview tag with page-specific ones', () => {
    const html = withMeta(template, { title: 'Wake Up by KOPA | SHY Music', description: 'Listen free', url: 'https://x.io/tracks/wake-up', image: 'https://x.io/c.jpg', type: 'music.song' })
    expect(html).toContain('<title>Wake Up by KOPA | SHY Music</title>')
    expect(html).toContain('<meta property="og:image" content="https://x.io/c.jpg" />')
    expect(html).toContain('<meta property="og:type" content="music.song" />')
    expect(html).not.toContain('content="old"')
    expect(html.match(/<title>/g)).toHaveLength(1)
  })
  it('escapes quotes and angle brackets in titles', () => {
    expect(escapeHtml('He said "hi" <b>')).toBe('He said &quot;hi&quot; &lt;b&gt;')
  })
})

describe('helpers', () => {
  it('clips long descriptions', () => {
    expect(clip('a'.repeat(300), 10)).toHaveLength(10)
  })
  it('builds public storage links and keeps full URLs', () => {
    expect(storageUrl('https://p.supabase.co', 'covers', 'kopa/a b.jpg')).toBe('https://p.supabase.co/storage/v1/object/public/covers/kopa/a%20b.jpg')
    expect(storageUrl('https://p.supabase.co', 'covers', 'https://cdn.io/x.jpg')).toBe('https://cdn.io/x.jpg')
    expect(storageUrl('https://p.supabase.co', 'covers', null)).toBeNull()
  })
  it('rejects unsafe slugs', () => {
    expect(safeSlug('wake-up-6a20c2ec')).toBe(true)
    expect(safeSlug('../etc')).toBe(false)
    expect(safeSlug('a/b')).toBe(false)
  })
})
