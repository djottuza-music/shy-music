// Helpers for writing one real HTML page per song, album and artist, so links return
// HTTP 200 and show a proper preview (title, description, cover art) on WhatsApp,
// Facebook, X and in search results.

export function escapeHtml(value) {
  return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

export function clip(value, max = 180) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim()
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text
}

/** Replaces the page title and every description, Open Graph and Twitter tag with page-specific ones. */
export function withMeta(html, { title, description, url, image, type = 'website' }) {
  const cleaned = html
    .replace(/<title>[\s\S]*?<\/title>\s*/i, '')
    .replace(/\s*<meta\s+(?:name="description"|property="og:[^"]+"|name="twitter:[^"]+")[^>]*>/gi, '')
    .replace(/\s*<link\s+rel="canonical"[^>]*>/gi, '')
  const tags = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}" />`,
    `<link rel="canonical" href="${escapeHtml(url)}" />`,
    `<meta property="og:type" content="${escapeHtml(type)}" />`,
    '<meta property="og:site_name" content="SHY Music" />',
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
    `<meta property="og:url" content="${escapeHtml(url)}" />`,
    `<meta property="og:image" content="${escapeHtml(image)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(image)}" />`,
  ].join('\n    ')
  return cleaned.replace(/<\/head>/i, `    ${tags}\n  </head>`)
}

export function storageUrl(supabaseUrl, bucket, path) {
  if (!path) return null
  if (/^https?:\/\//i.test(path)) return path
  return `${supabaseUrl.replace(/\/$/, '')}/storage/v1/object/public/${bucket}/${String(path).split('/').map(encodeURIComponent).join('/')}`
}

/** A slug is safe to use as a folder name only if it has no path tricks in it. */
export function safeSlug(slug) {
  return typeof slug === 'string' && /^[a-z0-9][a-z0-9._-]{0,150}$/i.test(slug) && !slug.includes('..')
}

export function sitemap(urls) {
  const items = urls.map((url) => `  <url><loc>${escapeHtml(url)}</loc></url>`).join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</urlset>\n`
}
