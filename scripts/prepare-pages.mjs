import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { clip, safeSlug, sitemap, storageUrl, withMeta } from './seo.mjs'

if (!existsSync('dist/index.html')) throw new Error('Build output is missing dist/index.html')
copyFileSync('dist/index.html', 'dist/404.html')
console.log('GitHub Pages SPA fallback created.')

const site = (process.env.SHY_SITE_URL || 'https://djottuza-music.github.io/shy-music/').replace(/\/?$/, '/')
const supabaseUrl = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
const template = readFileSync('dist/index.html', 'utf8')
const logo = `${site}assets/brand/shy-logo-512.png`
const urls = []

// GitHub Pages serves dist/tracks/wake-up.html at /tracks/wake-up with HTTP 200 and no redirect.
function writePage(route, meta) {
  const parts = route.split('/')
  const file = `${parts.pop()}.html`
  const folder = join('dist', ...parts)
  mkdirSync(folder, { recursive: true })
  const url = `${site}${route}`
  writeFileSync(join(folder, file), withMeta(template, { ...meta, url, image: meta.image || logo }))
  urls.push(url)
}

// Fixed pages: real files, so they no longer come back as "404 not found".
const fixed = {
  charts: ['SHY Charts: the music moving now', 'Top songs and albums on SHY Music this week, this month and of all time, for Zambia, Africa and the world.'],
  discover: ['Discover music on SHY', 'Browse independent African music by genre and mood.'],
  radio: ['SHY Radio', 'Non-stop independent music, picked by mood.'],
  artists: ['Artists on SHY Music', 'Independent artists and songwriters from Zambia and beyond.'],
  library: ['Your library on SHY Music', 'Liked songs, playlists and the artists you follow.'],
  fans: ['SHY Fans', 'The listeners keeping independent music alive.'],
  auth: ['Sign in to SHY Music', 'Sign in or create a free SHY Music account.'],
  legal: ['Legal | SHY Music', 'Terms, privacy and policies for SHY Music.'],
  support: ['Support | SHY Music', 'Get help with SHY Music.'],
}
for (const [route, [title, description]] of Object.entries(fixed)) writePage(route, { title, description })
urls.unshift(site)

async function rows(table, query) {
  const response = await fetch(`${supabaseUrl.replace(/\/$/, '')}/rest/v1/${table}?${query}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } })
  if (!response.ok) throw new Error(`${table}: HTTP ${response.status}`)
  return response.json()
}

if (supabaseUrl && key) {
  try {
    const [tracks, albums, artists] = await Promise.all([
      rows('tracks', 'select=slug,title,description,cover_path,genres,artist:artists(display_name),album:albums(cover_path)&release_status=eq.published&limit=5000'),
      rows('albums', 'select=slug,title,description,cover_path,release_type,artist:artists(display_name)&release_status=eq.published&limit=2000'),
      rows('artists', 'select=slug,display_name,bio,avatar_url,banner_url&is_active=eq.true&limit=2000'),
    ])
    for (const track of tracks) {
      if (!safeSlug(track.slug)) continue
      const artist = track.artist?.display_name ?? 'SHY Artist'
      writePage(`tracks/${track.slug}`, {
        type: 'music.song',
        title: `${track.title} by ${artist} | SHY Music`,
        description: clip(track.description || `Listen to ${track.title} by ${artist} free on SHY Music${track.genres?.[0] ? `. ${track.genres[0]}.` : '.'}`),
        image: storageUrl(supabaseUrl, 'covers', track.cover_path ?? track.album?.cover_path),
      })
    }
    for (const album of albums) {
      if (!safeSlug(album.slug)) continue
      const artist = album.artist?.display_name ?? 'SHY Artist'
      writePage(`albums/${album.slug}`, {
        type: 'music.album',
        title: `${album.title} by ${artist} | SHY Music`,
        description: clip(album.description || `Listen to the ${album.release_type ?? 'album'} ${album.title} by ${artist} free on SHY Music.`),
        image: storageUrl(supabaseUrl, 'covers', album.cover_path),
      })
    }
    for (const artist of artists) {
      if (!safeSlug(artist.slug)) continue
      writePage(`artists/${artist.slug}`, {
        type: 'profile',
        title: `${artist.display_name} | SHY Music`,
        description: clip(artist.bio || `Listen to ${artist.display_name} free on SHY Music.`),
        image: storageUrl(supabaseUrl, 'artist-avatars', artist.avatar_url) || storageUrl(supabaseUrl, 'artist-covers', artist.banner_url),
      })
    }
    console.log(`Preview pages created: ${tracks.length} songs, ${albums.length} albums, ${artists.length} artists.`)
  } catch (error) {
    // A catalogue problem must never block a deploy: the app still works through 404.html.
    console.warn(`Skipped song, album and artist preview pages: ${error.message}`)
  }
} else {
  console.log('No Supabase settings: only fixed pages were created.')
}

writeFileSync('dist/sitemap.xml', sitemap(urls))
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site}sitemap.xml\n`)
console.log(`Sitemap written with ${urls.length} links.`)
