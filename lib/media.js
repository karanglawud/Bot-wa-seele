import { MAX_MEDIA_MB } from '../config.js'

// ambil media dari pesan itu sendiri atau pesan yang di-reply; balas pesan bantuan kalau tidak cocok
export function getMedia(c, kinds, hint) {
  const m = c.media
  if (!m || !kinds.includes(m.kind)) { c.reply(hint); return null }
  if (m.viewOnce) { c.reply('Pesan sekali lihat tidak diproses oleh bot.'); return null }
  if (m.size > MAX_MEDIA_MB * 1024 * 1024) { c.reply(`File terlalu besar (maks ${MAX_MEDIA_MB} MB).`); return null }
  return m
}
