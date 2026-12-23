import { PREFIX, DEFAULT_CITY } from '../config.js'

const CAT = 'Utilitas'
const cache = new Map()   // "kota|negara|tanggal" -> data (hemat request)

const clean = (t) => String(t).replace(/\s*\(.*\)/, '').trim()

export default [
  {
    name: 'sholat', aliases: ['jadwalsholat', 'salat'], category: CAT, usage: '[kota]', desc: 'jadwal sholat hari ini',
    async run(c) {
      let [city, country = 'Indonesia'] = (c.argRaw || DEFAULT_CITY).split(',').map(s => s.trim())
      if (!city) city = DEFAULT_CITY
      const day = new Date().toLocaleDateString('en-CA')
      const key = `${city.toLowerCase()}|${country.toLowerCase()}|${day}`
      let data = cache.get(key)
      if (!data) {
        const url = `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(city)}&country=${encodeURIComponent(country)}&method=20`
        const r = await fetch(url, { signal: AbortSignal.timeout(10_000) })
        const j = await r.json().catch(() => null)
        if (!j || j.code !== 200 || !j.data?.timings) {
          return c.reply(`Kota "${city}" tidak ketemu. Coba nama resmi, contoh: ${PREFIX}sholat Surakarta (bukan Solo).`)
        }
        data = j.data
        cache.set(key, data)
      }
      const t = data.timings
      const row = (label, v) => `${label.padEnd(8)}: ${clean(v)}`
      return c.reply(
`🕌 *Jadwal Sholat — ${city}*
📅 ${data.date?.readable ?? day}

\`\`\`
${row('Imsak', t.Imsak)}
${row('Subuh', t.Fajr)}
${row('Terbit', t.Sunrise)}
${row('Dzuhur', t.Dhuhr)}
${row('Ashar', t.Asr)}
${row('Maghrib', t.Maghrib)}
${row('Isya', t.Isha)}
\`\`\`
_Zona waktu: ${data.meta?.timezone ?? '-'} • metode Kemenag RI (Aladhan)_`)
    },
  },
]
