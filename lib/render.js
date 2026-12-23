// Pembuat gambar dari teks (SVG -> PNG lewat sharp). Font memakai font sistem (Arial/Impact kalau ada).
import sharp from 'sharp'
import { esc, fitText, nameColor } from './util.js'

const svgWrap = (w, h, inner) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${inner}</svg>`

// gaya "brat": latar hijau lime, teks hitam huruf kecil, agak blur
export async function bratImage(text) {
  const { lines, size } = fitText(text.toLowerCase(), { width: 450, maxHeight: 440, lineHeight: 1.1, maxSize: 130, minSize: 24, ratio: 0.5 })
  const lh = Math.round(size * 1.1)
  const body = lines.map((l, i) => `<text x="30" y="${Math.round(30 + size * 0.9 + i * lh)}">${esc(l)}</text>`).join('')
  const svg = svgWrap(512, 512,
    `<rect width="512" height="512" fill="#8ACF00"/>` +
    `<g font-family="Arial Narrow, Arial, Helvetica, sans-serif" font-size="${size}" fill="#000">${body}</g>`)
  return sharp(Buffer.from(svg)).blur(1.5).png().toBuffer()
}

// gambar + teks atas/bawah gaya meme
export async function memeImage(imgBuf, top = '', bottom = '') {
  const base = await sharp(imgBuf).resize(512, 512, { fit: 'cover' }).png().toBuffer()
  const block = (text, fromTop) => {
    if (!text) return ''
    const { lines, size } = fitText(text.toUpperCase(), { width: 480, maxLines: 3, maxHeight: 200, lineHeight: 1.08, maxSize: 60, minSize: 24, ratio: 0.62 })
    const lh = Math.round(size * 1.08)
    return lines.map((l, i) => {
      const y = fromTop ? 14 + size + i * lh : 512 - 18 - (lines.length - 1 - i) * lh
      return `<text x="256" y="${y}" font-size="${size}" stroke-width="${Math.max(3, Math.round(size * 0.08))}">${esc(l)}</text>`
    }).join('')
  }
  const svg = svgWrap(512, 512,
    `<g text-anchor="middle" font-family="Impact, 'Arial Black', Arial, sans-serif" font-weight="900" ` +
    `fill="#fff" stroke="#000" stroke-linejoin="round" paint-order="stroke">` +
    `${block(top, true)}${block(bottom, false)}</g>`)
  return sharp(base).composite([{ input: Buffer.from(svg) }]).png().toBuffer()
}

// kartu kutipan chat (gelembung gelap + nama berwarna)
export async function quoteImage({ name, text }) {
  const W = 512, PAD = 26, nameSize = 24
  const shortName = String(name).length > 22 ? String(name).slice(0, 21) + '…' : String(name)
  const { lines, size } = fitText(text, { width: W - PAD * 2 - 24, maxHeight: 512 - PAD * 2 - nameSize - 14, lineHeight: 1.3, maxSize: 34, minSize: 18, ratio: 0.55 })
  const lh = Math.round(size * 1.3)
  const H = Math.max(120, PAD * 2 + nameSize + 14 + lines.length * lh)
  const body = lines.map((l, i) => `<text x="${PAD + 12}" y="${PAD + nameSize + 14 + size + i * lh - 4}">${esc(l)}</text>`).join('')
  const svg = svgWrap(W, H,
    `<rect x="6" y="6" width="${W - 12}" height="${H - 12}" rx="28" fill="#1f2c34"/>` +
    `<g font-family="Arial, Helvetica, sans-serif">` +
    `<text x="${PAD + 12}" y="${PAD + nameSize - 2}" font-size="${nameSize}" font-weight="bold" fill="${nameColor(name)}">${esc(shortName)}</text>` +
    `<g font-size="${size}" fill="#e9edef">${body}</g></g>`)
  return sharp(Buffer.from(svg)).png().toBuffer()
}

// teks warna-warni berkedip: kembalikan beberapa frame PNG transparan
export async function attpFrames(text) {
  const { lines, size } = fitText(text, { width: 470, maxHeight: 430, lineHeight: 1.15, maxSize: 110, minSize: 30, ratio: 0.62 })
  const lh = Math.round(size * 1.15)
  const startY = Math.round(256 - ((lines.length - 1) * lh) / 2 + size * 0.35)
  const colors = ['#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#00c7be', '#007aff', '#af52de']
  return Promise.all(colors.map((color) => {
    const body = lines.map((l, i) => `<text x="256" y="${startY + i * lh}">${esc(l)}</text>`).join('')
    const svg = svgWrap(512, 512,
      `<g text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="bold" font-size="${size}" ` +
      `fill="${color}" stroke="#000" stroke-width="5" stroke-linejoin="round" paint-order="stroke">${body}</g>`)
    return sharp(Buffer.from(svg)).png().toBuffer()
  }))
}
