import { promises as fsp } from 'node:fs'
import path from 'node:path'
import googleTTS from 'google-tts-api'
import { PREFIX, MAX_AUDIO_SECONDS } from '../config.js'
import { getMedia } from '../lib/media.js'
import { ffmpeg, withTmp } from '../lib/util.js'

const CAT = 'Audio & Video'
const MP3 = { ext: 'mp3', mime: 'audio/mpeg', codec: ['-c:a', 'libmp3lame', '-q:a', '4'] }
const VN = { ext: 'ogg', mime: 'audio/ogg; codecs=opus', codec: ['-c:a', 'libopus', '-b:a', '48k', '-ar', '48000', '-ac', '1'], ptt: true }

const encode = (input, { filter, fmt }) => withTmp(async (dir) => {
  const inp = path.join(dir, 'in.bin'), out = path.join(dir, `out.${fmt.ext}`)
  await fsp.writeFile(inp, input)
  await ffmpeg(['-i', inp, '-vn', ...(filter ? ['-af', filter] : []), ...fmt.codec, out])
  return fsp.readFile(out)
})

// ambil audio dari audio/video yang di-reply, olah pakai filter ffmpeg, kirim balik
async function fromMedia(c, { filter, fmt }) {
  const m = getMedia(c, ['audio', 'video'], `Reply audio/video dengan ${PREFIX}${c.key}`)
  if (!m) return
  if (m.seconds > MAX_AUDIO_SECONDS) return c.reply(`Durasi maksimal ${MAX_AUDIO_SECONDS} detik.`)
  const out = await encode(await m.download(), { filter, fmt })
  c.charge()
  return c.send({ audio: out, mimetype: fmt.mime, ptt: !!fmt.ptt })
}

const num = (s, def, min, max) => {
  const n = parseFloat(String(s).replace(',', '.'))
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def
}

const TTS_LANGS = new Set(['id', 'en', 'ja', 'ar', 'ko', 'es', 'fr', 'de', 'ms', 'hi', 'th'])

export default [
  {
    name: 'tomp3', aliases: ['toaudio'], category: CAT, usage: '(reply video)', desc: 'video jadi audio mp3', cost: 1,
    run: (c) => fromMedia(c, { fmt: MP3 }),
  },
  {
    name: 'tovn', category: CAT, usage: '(reply audio/video)', desc: 'jadikan voice note', cost: 1,
    run: (c) => fromMedia(c, { fmt: VN }),
  },
  {
    name: 'slow', category: CAT, usage: '[0.5-0.95]', desc: 'perlambat audio (default 0.75x)', cost: 1,
    run: (c) => fromMedia(c, { filter: `atempo=${num(c.args[0], 0.75, 0.5, 0.95)}`, fmt: MP3 }),
  },
  {
    name: 'speed', category: CAT, usage: '[1.1-2]', desc: 'percepat audio (default 1.5x)', cost: 1,
    run: (c) => fromMedia(c, { filter: `atempo=${num(c.args[0], 1.5, 1.1, 2)}`, fmt: MP3 }),
  },
  {
    name: 'bass', category: CAT, usage: '[1-20]', desc: 'perkuat bass (default 12)', cost: 1,
    run: (c) => fromMedia(c, { filter: `bass=g=${Math.round(num(c.args[0], 12, 1, 20))},alimiter=limit=0.95`, fmt: MP3 }),
  },
  {
    name: 'tts', category: CAT, usage: '[bahasa] <teks>', desc: 'teks jadi voice note (id, en, ja, ar, ko, ...)', cost: 1,
    async run(c) {
      let text = c.argRaw
      let lang = 'id'
      const first = c.args[0]?.toLowerCase()
      if (first && TTS_LANGS.has(first) && c.args.length > 1) { lang = first; text = c.argRaw.slice(first.length).trim() }
      if (!text) text = c.quotedText || ''
      if (!text) return c.reply(`Contoh: ${PREFIX}tts halo semuanya\nBahasa lain: ${PREFIX}tts en hello everyone`)
      if (text.length > 300) return c.reply('Teks maksimal 300 karakter.')
      const parts = await googleTTS.getAllAudioBase64(text, {
        lang, slow: false, host: 'https://translate.google.com', splitPunct: ',.?!', timeout: 15_000,
      })
      const mp3 = Buffer.concat(parts.map(p => Buffer.from(p.base64, 'base64')))
      const out = await encode(mp3, { fmt: VN })
      c.charge()
      return c.send({ audio: out, mimetype: VN.mime, ptt: true })
    },
  },
]
