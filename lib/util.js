import { execFile } from 'node:child_process'
import { promises as fsp } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export const sleep = (ms) => new Promise(r => setTimeout(r, ms))
export const jidNum = (j) => String(j).split('@')[0].split(':')[0]
export const normalize = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').trim()

const lastPicked = new WeakMap()
export const pick = (arr) => {   // acak, tapi tidak mengulang balasan yang sama berturut-turut
  if (arr.length === 1) return arr[0]
  let i
  do { i = Math.floor(Math.random() * arr.length) } while (i === lastPicked.get(arr))
  lastPicked.set(arr, i)
  return arr[i]
}

export const esc = (s) => String(s).replace(/[&<>"']/g, (ch) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[ch]))

// bungkus teks per baris (maksimal maxChars huruf), pecah kata yang kepanjangan
export function wrapText(text, maxChars) {
  const out = []
  for (const para of String(text).split('\n')) {
    let line = ''
    for (let word of para.split(/\s+/).filter(Boolean)) {
      while (word.length > maxChars) {
        if (line) { out.push(line); line = '' }
        out.push(word.slice(0, maxChars)); word = word.slice(maxChars)
      }
      if (!line) line = word
      else if ((line + ' ' + word).length <= maxChars) line += ' ' + word
      else { out.push(line); line = word }
    }
    out.push(line)
  }
  while (out.length > 1 && out[out.length - 1] === '') out.pop()
  return out
}

// cari ukuran font terbesar yang muat di lebar `width` dan tinggi `maxHeight`
// ratio = perkiraan lebar huruf / ukuran font, lineHeight = tinggi baris / ukuran font
export function fitText(text, { width, maxHeight = Infinity, maxLines = Infinity, lineHeight = 1.2, maxSize, minSize, ratio, step = 4 }) {
  const wrapAt = (size) => wrapText(text, Math.max(1, Math.floor(width / (size * ratio))))
  const fits = (lines, size) => lines.length <= maxLines && lines.length * size * lineHeight <= maxHeight
  for (let size = maxSize; size >= minSize; size -= step) {
    const lines = wrapAt(size)
    if (fits(lines, size)) return { lines, size }
  }
  let lines = wrapAt(minSize)
  const allowed = Math.max(1, Math.min(maxLines, Math.floor(maxHeight / (minSize * lineHeight))))
  if (lines.length > allowed) {
    lines = lines.slice(0, allowed)
    lines[allowed - 1] = lines[allowed - 1].replace(/.{0,2}$/, '…')
  }
  return { lines, size: minSize }
}

// warna nama stabil dari teks (HSL 70%/65% -> hex)
export function nameColor(name) {
  let h = 0
  for (const ch of String(name)) h = (h * 31 + ch.charCodeAt(0)) % 360
  const s = 0.7, l = 0.65, a = s * Math.min(l, 1 - l)
  const f = (n) => {
    const k = (n + h / 30) % 12
    const v = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    return Math.round(255 * v).toString(16).padStart(2, '0')
  }
  return `#${f(0)}${f(8)}${f(4)}`
}

export function fmtDur(ms) {
  const m = Math.max(1, Math.round(ms / 60_000))
  if (m < 60) return `${m} menit`
  const h = Math.floor(m / 60), r = m % 60
  if (h < 24) return r ? `${h} jam ${r} menit` : `${h} jam`
  const d = Math.floor(h / 24)
  return `${d} hari ${h % 24} jam`
}

// jalankan ffmpeg (harus terpasang & ada di PATH)
export function ffmpeg(args, timeout = 120_000) {
  return new Promise((resolve, reject) => {
    execFile('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...args],
      { timeout, maxBuffer: 1 << 24 }, (err, _out, stderr) => {
        if (!err) return resolve()
        reject(new Error(err.code === 'ENOENT'
          ? 'ffmpeg belum terpasang / belum masuk PATH'
          : String(stderr || err.message).slice(0, 300)))
      })
  })
}

// folder sementara yang otomatis dihapus
export async function withTmp(fn) {
  const dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'seele-'))
  try { return await fn(dir) }
  finally { fsp.rm(dir, { recursive: true, force: true }).catch(() => {}) }
}
