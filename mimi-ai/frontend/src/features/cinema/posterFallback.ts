// A movie with no usable poster gets its own title card instead of another movie's artwork.
// Deterministic (hue from the title), so the same movie always looks the same and two movies never share an image.

const escapeXml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]!)

function hashHue(text: string): number {
  let h = 2166136261
  for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619)
  return (h >>> 0) % 360
}

function wrap(title: string, maxChars: number, maxLines: number): string[] {
  const words = title.replace(/\s+/g, ' ').trim().split(' ')
  const lines: string[] = []
  let line = ''
  for (const w of words) {
    const next = line ? `${line} ${w}` : w
    if (next.length > maxChars && line) {
      lines.push(line)
      line = w
    } else line = next
  }
  if (line) lines.push(line)
  if (lines.length > maxLines) {
    lines.length = maxLines
    lines[maxLines - 1] = `${(lines[maxLines - 1] ?? '').replace(/\s*\S*$/, '')}…`
  }
  return lines
}

export function posterFallback(title: string): string {
  const clean = title.replace(/\s*\((HANIFF|P|K|T13|T16|T18)\)\s*$/i, '').trim() || 'Phim'
  const hue = hashHue(clean)
  const lines = wrap(clean, 13, 5)
  const size = lines.length > 3 ? 26 : 32
  const lh = size * 1.22
  const y0 = 230 - ((lines.length - 1) * lh) / 2
  const text = lines
    .map((l, i) => `<text x="150" y="${(y0 + i * lh).toFixed(1)}">${escapeXml(l)}</text>`)
    .join('')
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 440" width="300" height="440">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="hsl(${hue} 46% 34%)"/><stop offset="1" stop-color="hsl(${(hue + 40) % 360} 52% 18%)"/>` +
    `</linearGradient></defs>` +
    `<rect width="300" height="440" fill="url(#g)"/>` +
    `<rect x="14" y="14" width="272" height="412" rx="10" fill="none" stroke="hsl(${hue} 60% 80% / .35)" stroke-width="2"/>` +
    `<g fill="#fff" font-family="Be Vietnam Pro, Segoe UI, sans-serif" font-weight="700" font-size="${size}" text-anchor="middle">${text}</g>` +
    `<text x="150" y="402" fill="hsl(${hue} 60% 86%)" font-family="Be Vietnam Pro, Segoe UI, sans-serif" font-size="15" letter-spacing="3" text-anchor="middle">CHƯA CÓ POSTER</text>` +
    `</svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}
