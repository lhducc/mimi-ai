/** Self-contained SVG layout using unchanged, approved MiMi artwork. No image generation or API. */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { createHash } from 'node:crypto'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const out = path.join(root, 'docs/assets/readme')
await mkdir(out, { recursive: true })
const sources = {
  logo: 'mimi-ai/frontend/src/shared/assets/brand/mimi-brand-sheet.png',
  mascot: 'mimi-ai/frontend/src/shared/assets/mascot/voice/mimi-call-idle-v3.png',
}
const images = {}, manifest = {}
for (const [name, source] of Object.entries(sources)) {
  const bytes = await readFile(path.join(root, source))
  images[name] = { uri: `data:image/png;base64,${bytes.toString('base64')}`, width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }
  manifest[name] = { source, sha256: createHash('sha256').update(bytes).digest('hex') }
}
const logo = images.logo
const cover = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1280" height="460" viewBox="0 0 1280 460" role="img" aria-labelledby="title desc">
  <title id="title">MiMi — Bạn cứ nói, MiMi lo!</title>
  <desc id="desc">Artwork MiMi gốc, nền lavender và quỹ đạo tím hồng. Trợ lý AI cho những nhu cầu mỗi ngày.</desc>
  <defs>
    <linearGradient id="ground" x2="1" y2=".7"><stop stop-color="#fbf7ff"/><stop offset=".58" stop-color="#f5e7fb"/><stop offset="1" stop-color="#f9e6f3"/></linearGradient>
    <linearGradient id="orbit"><stop stop-color="#db44bc" stop-opacity=".1"/><stop offset=".5" stop-color="#a644cf" stop-opacity=".65"/><stop offset="1" stop-color="#7ddce5" stop-opacity=".4"/></linearGradient>
    <linearGradient id="accent"><stop stop-color="#cf1dab"/><stop offset="1" stop-color="#8837b0"/></linearGradient>
    <radialGradient id="halo"><stop stop-color="#dab2f2" stop-opacity=".8"/><stop offset="1" stop-color="#e9cffa" stop-opacity="0"/></radialGradient>
    <clipPath id="card"><rect x="1" y="1" width="1278" height="458" rx="30"/></clipPath>
    <style>.motion{display:inline}@media(prefers-reduced-motion:reduce){.motion{display:none}}</style>
  </defs>
  <g clip-path="url(#card)">
    <rect width="1280" height="460" fill="url(#ground)"/>
    <g transform="translate(-744 0)">
    <ellipse cx="1020" cy="245" rx="290" ry="270" fill="url(#halo)"/>
    <ellipse cx="1013" cy="253" rx="213" ry="145" fill="none" stroke="url(#orbit)" stroke-width="1.5" transform="rotate(-22 1013 253)"/>
    <ellipse cx="1013" cy="253" rx="264" ry="183" fill="none" stroke="#b378d0" stroke-opacity=".15" transform="rotate(-22 1013 253)"/>
    <path d="M737 410 Q979 324 1238 84" fill="none" stroke="white" stroke-opacity=".5" stroke-width="1.4"/>
    </g>
    <svg x="554" y="20" width="220" height="104" viewBox="0 0 ${logo.width} ${Math.round(logo.height * .55)}" overflow="hidden">
      <defs><clipPath id="wordmark"><rect width="${logo.width}" height="${Math.round(logo.height * .52)}"/></clipPath></defs>
      <image clip-path="url(#wordmark)" width="${logo.width}" height="${logo.height}" xlink:href="${logo.uri}"/>
    </svg>
    <g transform="translate(504 0)" font-family="Arial, Helvetica, sans-serif">
      <text x="64" y="190" fill="#432050" font-size="60" font-weight="700" letter-spacing="-1.4">Bạn cứ nói,</text>
      <text x="64" y="263" fill="url(#accent)" font-size="68" font-weight="700" letter-spacing="-1.8">MiMi lo!</text>
      <text x="67" y="315" fill="#755683" font-size="24">Trợ lý AI cho những nhu cầu mỗi ngày.</text>
      <text x="67" y="395" fill="#704d82" font-size="15" font-weight="700" letter-spacing="2">VOICE FIRST</text>
      <circle cx="210" cy="389" r="2.5" fill="#b078c6"/>
      <text x="230" y="395" fill="#704d82" font-size="15" font-weight="700" letter-spacing="2">CONTEXT AWARE</text>
      <circle cx="414" cy="389" r="2.5" fill="#b078c6"/>
      <text x="434" y="395" fill="#704d82" font-size="15" font-weight="700" letter-spacing="2">VOICE + TOUCH</text>
    </g>
    <g transform="translate(-744 0)">
    <image x="840" y="72" width="350" height="350" xlink:href="${images.mascot.uri}"/>
    <path d="M1179 63 Q1182 76 1195 79 Q1182 82 1179 95 Q1176 82 1163 79 Q1176 76 1179 63" fill="#ca74d6" opacity=".8"/>
    <path d="M800 323 Q802 331 810 333 Q802 335 800 343 Q798 335 790 333 Q798 331 800 323" fill="#ac6bc8" opacity=".65"/>
    <g class="motion" fill="#c945be">
      <circle r="3.5" opacity=".7"><animateMotion dur="16s" repeatCount="indefinite" path="M816 308 A213 145 -22 1 1 1210 198 A213 145 -22 1 1 816 308"/></circle>
    </g>
    </g>
    <g transform="translate(1148 381)" stroke="url(#accent)" stroke-width="3" stroke-linecap="round" opacity=".5">
      <path d="M0 3v12 M9 0v18 M18 5v8 M27 -4v26 M36 1v16 M45 5v8 M54 0v18"/>
      <path class="motion" d="M0 3v12 M9 0v18 M18 5v8 M27 -4v26 M36 1v16 M45 5v8 M54 0v18"><animate attributeName="opacity" values=".2;1;.2" dur="3.8s" repeatCount="indefinite"/></path>
    </g>
  </g>
  <rect x="1" y="1" width="1278" height="458" rx="30" fill="none" stroke="#d9b7e6" stroke-opacity=".65"/>
</svg>`
await writeFile(path.join(out, 'cover.svg'), cover)
await writeFile(path.join(out, 'sources.json'), JSON.stringify({ description: 'SVG layout only; original PNG bytes embedded unchanged. Source artwork is not modified.', assets: manifest }, null, 2)+'\n')
console.log('README SVG and source hashes written. No API calls.')
