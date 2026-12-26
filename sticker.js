import { promises as fsp } from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { PREFIX, BOT_NAME, STICKER_PACK, STICKER_AUTHOR, MAX_STICKER_SECONDS, MAX_MEDIA_MB } from '../config.js'
import { getMedia } from '../lib/media.js'
import { mkSticker, retag, StickerTypes } from '../lib/sticker.js'
import { bratImage, memeImage, quoteImage, attpFrames } from '../lib/render.js'
import { ffmpeg, withTmp, jidNum } from '../lib/util.js'

const CAT = 'Stiker & Gambar'
const textInput = (c) => (c.argRaw || c.quotedText || '').trim()

const EXT = { image: 'jpg', video: 'mp4', audio: 'mp3', sticker: 'webp' }

export default [
  {
    name: 's', aliases: ['sticker', 'stiker'], category: CAT, usage: '(gambar/video)', desc: 'jadikan stiker', cost: 1,
    async run(c) {
      const m = getMedia(c, ['image', 'video'], `Kirim gambar/video dengan caption ${PREFIX}s atau reply medianya dengan ${PREFIX}s`)
      if (!m) return
      if (m.kind === 'video' && m.seconds > MAX_STICKER_SECONDS) return c.reply(`Video maksimal ${MAX_STICKER_SECONDS} detik.`)
      const out = await mkSticker(await m.download())
      c.charge()
      return c.send({ sticker: out })
    },
  },
  {
    name: 'svs', aliases: ['stikersuara', 'soundsticker', 'ssuara'], category: CAT, usage: '(video) / (gambar + reply audio)',
    desc: 'stiker bersuara (Sound Sticker)', cost: 2,
    async run(c) {
      const hint = `Reply video dengan ${PREFIX}svs (suara diambil dari video), atau kirim gambar dengan caption ${PREFIX}svs sambil reply voice note/audio.`
      if (c.media?.kind === 'audio') return c.reply(`Itu cuma audio. ${hint}`)
      const m = getMedia(c, ['image', 'video'], hint)
      if (!m) return

      // sumber suara: dari videonya sendiri, atau dari audio yang di-reply (kalau medianya gambar)
      let snd = m
      if (m.kind === 'video') {
        if (m.seconds > MAX_STICKER_SECONDS) return c.reply(`Video maksimal ${MAX_STICKER_SECONDS} detik.`)
      } else {
        snd = c.quotedMedia
        if (snd?.kind !== 'audio') return c.reply(`Gambar butuh suara. ${hint}`)
        if (snd.viewOnce) return c.reply('Pesan sekali lihat tidak diproses oleh bot.')
        if (snd.size > MAX_MEDIA_MB * 1024 * 1024) return c.reply(`Audio terlalu besar (maks ${MAX_MEDIA_MB} MB).`)
      }

      // suara -> Ogg Opus mono (syarat WhatsApp: Opus/M4A, maks 1 MB & 30 detik); dipotong sesuai batas durasi stiker
      let sound
      try {
        sound = await withTmp(async (dir) => {
          const inp = path.join(dir, 'in.bin'), out = path.join(dir, 'out.ogg')
          await fsp.writeFile(inp, await snd.download())
          await ffmpeg(['-i', inp, '-vn', '-t', String(MAX_STICKER_SECONDS),
            '-c:a', 'libopus', '-b:a', '32k', '-ar', '48000', '-ac', '1', out])
          return fsp.readFile(out)
        })
      } catch (e) {
        if (/does not contain any stream|Stream map|no audio/i.test(e.message)) return c.reply('Video ini tidak punya suara 🔇')
        throw e
      }

      const sticker = await mkSticker(await m.download())
      c.charge()
      return c.send({ sticker, sound, isAnimated: m.kind === 'video' })
    },
  },
  {
    name: 'toimg', category: CAT, usage: '(reply stiker)', desc: 'stiker jadi gambar', cost: 1,
    async run(c) {
      const m = getMedia(c, ['sticker'], `Reply stiker dengan ${PREFIX}toimg`)
      if (!m) return
      if (m.animated) return c.reply(`Itu stiker animasi, pakai ${PREFIX}tovid.`)
      const png = await sharp(await m.download()).png().toBuffer()
      c.charge()
      return c.send({ image: png, caption: '✅ Done' })
    },
  },
  {
    name: 'tovid', aliases: ['togif'], category: CAT, usage: '(reply stiker animasi)', desc: 'stiker animasi jadi video', cost: 1,
    async run(c) {
      const m = getMedia(c, ['sticker'], `Reply stiker animasi dengan ${PREFIX}tovid`)
      if (!m) return
      if (!m.animated) return c.reply(`Itu stiker biasa, pakai ${PREFIX}toimg.`)
      const gif = await sharp(await m.download(), { animated: true }).gif().toBuffer()
      const mp4 = await withTmp(async (dir) => {
        const inp = path.join(dir, 'in.gif'), out = path.join(dir, 'out.mp4')
        await fsp.writeFile(inp, gif)
        await ffmpeg(['-i', inp, '-movflags', 'faststart', '-pix_fmt', 'yuv420p',
          '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', out])
        return fsp.readFile(out)
      })
      c.charge()
      return c.send({ video: mp4, gifPlayback: true, caption: '✅ Done' })
    },
  },
  {
    name: 'brat', category: CAT, usage: '<teks>', desc: 'teks jadi stiker gaya brat', cost: 1,
    async run(c) {
      const text = textInput(c)
      if (!text) return c.reply(`Contoh: ${PREFIX}brat halo dunia (atau reply sebuah pesan teks)`)
      if (text.length > 200) return c.reply('Teks maksimal 200 karakter.')
      const out = await mkSticker(await bratImage(text), { type: StickerTypes.DEFAULT })
      c.charge()
      return c.send({ sticker: out })
    },
  },
  {
    name: 'attp', category: CAT, usage: '<teks>', desc: 'teks warna-warni berkedip jadi stiker animasi', cost: 1,
    async run(c) {
      const text = textInput(c)
      if (!text) return c.reply(`Contoh: ${PREFIX}attp halo`)
      if (text.length > 60) return c.reply('Teks maksimal 60 karakter.')
      const frames = await attpFrames(text)
      const webp = await withTmp(async (dir) => {
        await Promise.all(frames.map((f, i) => fsp.writeFile(path.join(dir, `f${i + 1}.png`), f)))
        const out = path.join(dir, 'out.webp')
        await ffmpeg(['-framerate', '6', '-i', path.join(dir, 'f%d.png'),
          '-c:v', 'libwebp_anim', '-loop', '0', '-lossless', '0', '-q:v', '70', '-an', out])
        return fsp.readFile(out)
      })
      const out = await retag(webp, STICKER_PACK, STICKER_AUTHOR)
      c.charge()
      return c.send({ sticker: out })
    },
  },
  {
    name: 'smeme', category: CAT, usage: 'atas|bawah', desc: 'gambar + teks gaya meme jadi stiker', cost: 1,
    async run(c) {
      const m = getMedia(c, ['image', 'sticker'], `Kirim/reply gambar dengan ${PREFIX}smeme teks atas|teks bawah`)
      if (!m) return
      if (m.animated) return c.reply('Stiker animasi tidak didukung, pakai gambar biasa.')
      const [top = '', bottom = ''] = c.argRaw.split('|').map(s => s.trim())
      if (!top && !bottom) return c.reply(`Contoh: ${PREFIX}smeme kemarin|hari ini (reply/kirim gambar)`)
      if (top.length > 80 || bottom.length > 80) return c.reply('Teks maksimal 80 karakter per bagian.')
      const png = await memeImage(await m.download(), top, bottom)
      const out = await mkSticker(png, { type: StickerTypes.DEFAULT })
      c.charge()
      return c.send({ sticker: out })
    },
  },
  {
    name: 'take', aliases: ['wm'], category: CAT, usage: 'pack|author', desc: 'ganti nama pack/author stiker (reply stiker)', cost: 1,
    async run(c) {
      const m = getMedia(c, ['sticker'], `Reply stiker dengan ${PREFIX}take nama pack|author`)
      if (!m) return
      const [p1, p2 = ''] = c.argRaw.split('|').map(s => s.trim())
      const pack = p1 || c.msg.pushName || 'Stiker'
      const author = p1 ? p2 : BOT_NAME
      const out = await retag(await m.download(), pack, author)
      c.charge()
      return c.send({ sticker: out })
    },
  },
  {
    name: 'qc', category: CAT, usage: '<teks>', desc: 'kutipan chat jadi stiker', cost: 1,
    async run(c) {
      const text = textInput(c)
      if (!text) return c.reply(`Contoh: ${PREFIX}qc halo semua (atau reply sebuah pesan teks)`)
      if (text.length > 300) return c.reply('Teks maksimal 300 karakter.')
      // kalau tanpa teks (reply pesan orang), nama tidak diketahui -> pakai 4 digit terakhir
      const name = c.argRaw
        ? (c.msg.pushName || 'Kamu')
        : (c.ci?.participant ? '~' + jidNum(c.ci.participant).slice(-4) : (c.msg.pushName || 'Kamu'))
      const out = await mkSticker(await quoteImage({ name, text }), { type: StickerTypes.FULL })
      c.charge()
      return c.send({ sticker: out })
    },
  },
  {
    name: 'tourl', aliases: ['upload'], category: CAT, usage: '(gambar/video/audio)', desc: 'upload media jadi link publik', cost: 1,
    async run(c) {
      const m = getMedia(c, ['image', 'video', 'audio', 'sticker'], `Kirim/reply media dengan ${PREFIX}tourl`)
      if (!m) return
      const buf = await m.download()
      const ext = (m.mime || '').split('/')[1]?.split(';')[0] || EXT[m.kind]
      const form = new FormData()
      form.append('reqtype', 'fileupload')
      form.append('fileToUpload', new Blob([buf], { type: m.mime || 'application/octet-stream' }), `seele.${ext}`)
      const r = await fetch('https://catbox.moe/user/api.php', { method: 'POST', body: form, signal: AbortSignal.timeout(60_000) })
      const url = (await r.text()).trim()
      if (!url.startsWith('https://')) throw new Error('upload gagal: ' + url.slice(0, 80))
      c.charge()
      return c.reply(`🔗 ${url}\n_Link ini publik, siapa pun yang punya link bisa membukanya._`)
    },
  },
]
