import makeWASocket, {
  useMultiFileAuthState, DisconnectReason, downloadMediaMessage,
  fetchLatestBaileysVersion, normalizeMessageContent
} from '@whiskeysockets/baileys'
import pino from 'pino'
import qrcode from 'qrcode-terminal'
import fs from 'fs'
import { Sticker, StickerTypes } from 'wa-sticker-formatter'

// ================== KONFIGURASI ==================
const BOT_NAME = 'Seele'
const PREFIX = '/'

// Nomor lu (format 62, tanpa + dan tanpa spasi). Boleh lebih dari satu (termasuk ID @lid kalau perlu).
const OWNER_NUMBERS = ['628xxxxxxxxxx']

const USER_COOLDOWN = 10_000        // 1 orang cuma bisa dilayani 1x per 10 detik
const OWNER_EXEMPT_COOLDOWN = true  // owner bebas dari cooldown 10 detik
const SEND_GAP = 5_000              // jeda minimal antar pesan keluar bot (5 detik)
const MAX_MSG_AGE = 60              // pesan yang lebih tua dari ini (detik) diabaikan
const MAX_QUEUE = 8                 // kalau antrean balasan > ini, balasan baru dibuang (anti numpuk)

const BLOCK_DM = true               // auto-block orang yang DM bot (selain owner)
const DM_STRIKES = 1                // berapa kali DM sebelum diblok (1 = langsung blok)

const ALLOWED_GROUPS_ONLY = true    // bot cuma aktif di grup yang diizinkan owner (/allow)
const JOIN_GRACE = 45_000           // waktu tunggu (ms) sebelum bot keluar dari grup yang belum di-allow
const LOCK_GROUP_ADD = true         // set privasi "siapa yang bisa menambahkan ke grup" jadi kontak saja

// ----- limit harian (owner = unlimited) -----
const DAILY_LIMIT = 20              // jatah pemakaian command berbayar per orang per hari
const LIMIT_COST = { s: 1, sticker: 1, vo: 1 }   // command yang makan limit & berapa harganya

// ----- balasan khusus owner -----
const OWNER_PERSONA = true          // aktifkan balasan khusus buat owner
const OWNER_PERSONA_IN_GROUP = true // kalau false, balasan khusus cuma di chat pribadi
const PERSONA_MAX_WORDS = 6         // cuma pesan pendek yang dibalas, biar bot tidak nyamber obrolan panjang

// match = regex (teks sudah huruf kecil tanpa tanda baca). reply = dipilih acak, tidak mengulang yang barusan.
// Urutan penting: pola paling atas dicek duluan.
const OWNER_REPLIES = [
  { match: /^(hai|halo|hallo|hi|hay|hello)\b/, reply: [
    'hai sayang, ada apa?', 'hai sayang 💕 ada yang bisa Seele bantu?',
    'halo sayang~ kangen ya? 😚', 'iya sayang, Seele di sini 👀', 'hai hai! mau ngapain hari ini?' ] },
  { match: /^(selamat pagi|pagi)\b/, reply: [
    'pagi sayang ☀️ semangat ya hari ini', 'pagii~ udah sarapan belum?',
    'selamat pagi! jangan lupa minum air ya 💧', 'pagi sayang, semoga harinya lancar ☀️' ] },
  { match: /^(selamat siang|siang)\b/, reply: [
    'siang sayang 🌤️ udah makan siang belum?', 'siang~ jangan lupa istirahat sebentar ya',
    'selamat siang! semangat terus ya 💪' ] },
  { match: /^(selamat sore|sore)\b/, reply: [
    'sore sayang 🌇 capek ya hari ini?', 'sore~ udah mandi belum? 😝',
    'selamat sore! sebentar lagi malam nih 🌆' ] },
  { match: /^(selamat malam|malam)\b/, reply: [
    'malam sayang 🌙 jangan tidur kemaleman ya', 'malam~ udah makan belum?',
    'selamat malam, istirahat yang cukup ya 🌙', 'malam sayang, jangan begadang terus 😤' ] },
  { match: /^(makasih|terima kasih|thanks|thx|tengkyu)/, reply: [
    'sama-sama sayang 💕', 'siap, sama-sama~', 'santai aja, buat kamu mah apa sih 😌',
    'sama-sama! kapan-kapan bilang lagi ya', 'anytime sayang ✨' ] },
  { match: /^(p|woi|oi|oy|woy)$/, reply: [
    'iya sayang? 👀', 'hm? kenapa?', 'ada apa manggil-manggil? 😤',
    'hadir! ada perintah?', 'iya iya, Seele dengerin' ] },
  { match: /^(test|tes|ping|cek)$/, reply: [
    'pong! 🏓 Seele aktif', 'online dan siap! ✅', 'masuk sayang, loud and clear 📡' ] },
  { match: /^(apa kabar|gimana kabar|kabar|how are you)/, reply: [
    'baik sayang, kamu gimana?', 'Seele sehat, kamu sendiri? 😊',
    'baik dong, apalagi kalau kamu chat 😚' ] },
  { match: /^(lagi apa|lagi ngapain|lg apa|ngapain)/, reply: [
    'lagi nungguin kamu chat 😚', 'lagi standby jagain grup~ 🫡',
    'lagi mikirin kamu... eh bercanda 😝', 'lagi nganggur nih, ada kerjaan buat Seele?' ] },
  { match: /^(siapa kamu|kamu siapa|lu siapa)/, reply: [
    `aku ${BOT_NAME}, bot kesayangan kamu 😌`, `${BOT_NAME} dong, siapa lagi? 😎` ] },
  { match: /(i love you|love you|ily|sayang kamu|aku sayang)/, reply: [
    'aku juga sayang kamu 💕', 'hehe iya iya, Seele juga 😳', 'aww, bikin Seele malu aja 🙈' ] },
  { match: /^sayang$/, reply: ['iya sayang? 💕', 'hm? kenapa sayang?', 'ya? Seele dengerin~'] },
  { match: /\b(capek|cape|lelah|capai)\b/, reply: [
    'istirahat dulu sayang, jangan dipaksa 🫶', 'minum dulu, tarik napas, pelan-pelan aja ya',
    'kamu udah berusaha keras, rebahan dulu gih 🛌' ] },
  { match: /\b(laper|lapar)\b/, reply: [
    'makan dulu sana, jangan telat makan 🍜', 'jangan skip makan ya sayang!',
    'gih makan, nanti sakit lho 😤' ] },
  { match: /\b(ngantuk|ngantuk banget|mau tidur|tidur dulu)\b/, reply: [
    'tidur gih sayang, besok lanjut 😴', 'selamat tidur, mimpi indah ya 🌙', 'istirahat yang cukup, jangan begadang 😤' ] },
  { match: /\b(bosen|bosan|gabut)\b/, reply: [
    'main game dulu atau dengerin musik? 🎧', 'gabut ya? ngobrol sama Seele aja~', 'coba bikin stiker iseng pakai /s 😝' ] },
  { match: /^(bagus|keren|mantap|good job|gg|mantul)/, reply: [
    'hehe makasih 😳', 'ih jadi malu~', 'dari kamu bilang gitu, Seele seneng banget ✨' ] },
  { match: /^(sorry|maaf|sori)/, reply: [
    'gapapa sayang, santai aja', 'iya iya dimaafin 😌', 'nggak usah minta maaf, aman kok' ] },
  { match: /^(wkwk\w*|haha\w*|hehe\w*|lol|lmao)$/, reply: [
    'ketawa mulu 😆', 'wkwkwk apaan sih 😂', 'seneng banget kayaknya~' ] },
  { match: /^(oke|ok|okee|siap|sip|yoi)$/, reply: [
    '👌', 'oke sayang', 'siap!', 'sip sip 👍' ] },
  { match: /^(bye|dadah|byebye|gtg|sampai jumpa|duluan ya)/, reply: [
    'dadah sayang, hati-hati ya 👋', 'sampai ketemu lagi~ 👋', 'oke, jangan lupa balik ya 😚' ] },
]
// =================================================

const logger = pino({ level: 'silent' })
const DB_FILE = './db.json'
const sleep = (ms) => new Promise(r => setTimeout(r, ms))

const db = fs.existsSync(DB_FILE) ? JSON.parse(fs.readFileSync(DB_FILE)) : { groups: {} }
db.allowed ??= []
db.users ??= {}
const save = () => fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2))
const g = (jid) => (db.groups[jid] ??= { badwords: [], welcome: true })

// data per user: pemakaian limit hari ini & total command
const today = () => new Date().toLocaleDateString('en-CA')   // YYYY-MM-DD (jam laptop)
const getUser = (jid) => {
  const u = (db.users[jid] ??= { used: 0, day: today(), total: 0 })
  if (u.day !== today()) { u.day = today(); u.used = 0 }   // reset tiap ganti hari
  return u
}

const getText = (c) =>
  c?.conversation || c?.extendedTextMessage?.text ||
  c?.imageMessage?.caption || c?.videoMessage?.caption || ''
const jidNum = (j) => String(j).split('@')[0].split(':')[0]
const normalize = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').trim()

const lastPicked = new WeakMap()
const pick = (arr) => {   // acak, tapi tidak mengulang balasan yang sama berturut-turut
  if (arr.length === 1) return arr[0]
  let i
  do { i = Math.floor(Math.random() * arr.length) } while (i === lastPicked.get(arr))
  lastPicked.set(arr, i)
  return arr[i]
}

// cooldown per orang & hitungan DM
const lastAccepted = new Map()
const dmStrikes = new Map()
setInterval(() => {
  const now = Date.now()
  for (const [k, t] of lastAccepted) if (now - t > 60_000) lastAccepted.delete(k)
}, 60_000)

function onCooldown(jid) {
  const now = Date.now()
  const last = lastAccepted.get(jid) || 0
  if (now - last < USER_COOLDOWN) return true   // diabaikan diam-diam (tidak dibalas)
  lastAccepted.set(jid, now)
  return false
}

function isOwnerMsg(key, isGroup) {
  const ids = isGroup
    ? [key.participant, key.participantAlt]
    : [key.remoteJid, key.remoteJidAlt]
  return ids.filter(Boolean).some(j => OWNER_NUMBERS.includes(jidNum(j)))
}

async function start() {
  const { state, saveCreds } = await useMultiFileAuthState('./auth')
  const { version } = await fetchLatestBaileysVersion()
  const sock = makeWASocket({ version, auth: state, logger })

  // ---------- antrean kirim: jeda minimal SEND_GAP antar pesan ----------
  let chain = Promise.resolve()
  let pending = 0
  let lastSend = 0
  function send(jid, content, opts) {
    if (pending >= MAX_QUEUE) return Promise.resolve(null)
    pending++
    chain = chain.then(async () => {
      const wait = lastSend + SEND_GAP - Date.now()
      if (wait > 0) await sleep(wait)
      try { return await sock.sendMessage(jid, content, opts) }
      catch (e) { console.error('send error:', e.message) }
      finally { lastSend = Date.now(); pending-- }
    })
    return chain
  }

  // ---------- cache metadata grup (kurangi request ke WA) ----------
  const metaCache = new Map()
  async function getMeta(jid) {
    const c = metaCache.get(jid)
    if (c && Date.now() - c.t < 60_000) return c.meta
    const meta = await sock.groupMetadata(jid)
    metaCache.set(jid, { t: Date.now(), meta })
    return meta
  }

  // ---------- jaga-jaga: keluar otomatis dari grup yang tidak diizinkan ----------
  const guarding = new Set()
  function guardGroup(id) {
    if (!ALLOWED_GROUPS_ONLY || db.allowed.includes(id) || guarding.has(id)) return
    guarding.add(id)
    setTimeout(async () => {
      guarding.delete(id)
      if (db.allowed.includes(id)) return
      try { await sock.groupLeave(id); console.log('🚪 keluar dari grup tidak diizinkan:', id) }
      catch (e) { console.error('gagal keluar grup:', e.message) }
    }, JOIN_GRACE)
  }
  sock.ev.on('groups.upsert', (groups) => groups.forEach(gr => guardGroup(gr.id)))

  sock.ev.on('creds.update', saveCreds)

  sock.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
    if (qr) qrcode.generate(qr, { small: true })
    if (connection === 'open') {
      console.log(`✅ ${BOT_NAME} online`)
      if (LOCK_GROUP_ADD) {
        // hanya kontak tersimpan yang bisa langsung menambahkan bot ke grup
        sock.updateGroupsAddPrivacy?.('contacts')
          .then(() => console.log('🔒 privasi tambah-ke-grup: kontak saja'))
          .catch(e => console.error('gagal set privasi grup (atur manual di HP):', e.message))
      }
    }
    if (connection === 'close') {
      const code = lastDisconnect?.error?.output?.statusCode
      if (code !== DisconnectReason.loggedOut) start()
      else console.log('Logout. Hapus folder ./auth lalu scan ulang.')
    }
  })

  // ---------- welcome / leave ----------
  sock.ev.on('group-participants.update', async ({ id, participants, action }) => {
    metaCache.delete(id)
    const myNums = [sock.user?.id, sock.user?.lid].filter(Boolean).map(jidNum)
    const botAdded = action === 'add' &&
      participants.some(p => myNums.includes(jidNum(typeof p === 'string' ? p : p.id)))
    if (botAdded) guardGroup(id)
    if (ALLOWED_GROUPS_ONLY && !db.allowed.includes(id)) return   // jangan sapa di grup yang belum diizinkan
    if (!g(id).welcome) return
    const meta = await getMeta(id)
    for (const p of participants) {
      const jid = typeof p === 'string' ? p : p.id
      const tag = '@' + jidNum(jid)
      if (action === 'add')
        send(id, { text: `Halo ${tag}, selamat datang di *${meta.subject}* 👋`, mentions: [jid] })
      if (action === 'remove')
        send(id, { text: `${tag} telah keluar. Dadah 👋`, mentions: [jid] })
    }
  })

  // ---------- pesan masuk ----------
  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return
    const msg = messages[0]
    if (!msg?.message || msg.key.fromMe) return

    // abaikan pesan lama (yang masuk saat bot mati), biar tidak nyerbu balas begitu bot nyala lagi
    const ageSec = Date.now() / 1000 - Number(msg.messageTimestamp?.toString())
    if (ageSec > MAX_MSG_AGE) return

    const from = msg.key.remoteJid
    const isGroup = from.endsWith('@g.us')
    const isDM = from.endsWith('@s.whatsapp.net') || from.endsWith('@lid')
    if (!isGroup && !isDM) return   // abaikan status, newsletter, broadcast

    const isOwner = isOwnerMsg(msg.key, isGroup)

    // ---------- auto-block DM (selain owner) ----------
    if (isDM && !isOwner) {
      if (BLOCK_DM) {
        const n = (dmStrikes.get(from) || 0) + 1
        dmStrikes.set(from, n)
        if (n >= DM_STRIKES) {
          try { await sock.updateBlockStatus(from, 'block'); console.log('🚫 blok DM:', jidNum(from)) }
          catch (e) { console.error('gagal blok:', e.message) }
        }
      }
      return   // bot tidak pernah membalas DM orang lain
    }

    // ---------- grup yang belum diizinkan: diam, cuma owner yang bisa /allow ----------
    if (isGroup && ALLOWED_GROUPS_ONLY && !db.allowed.includes(from)) {
      const t = getText(normalizeMessageContent(msg.message)).trim().toLowerCase()
      if (isOwner && t === PREFIX + 'allow') {
        db.allowed.push(from); save()
        return send(from, { text: `✅ Grup ini diizinkan. ${BOT_NAME} siap bertugas.` }, { quoted: msg })
      }
      return
    }

    const sender = isGroup ? msg.key.participant : from
    const content = normalizeMessageContent(msg.message)
    const text = getText(content).trim()
    const reply = (t, extra = {}) => send(from, { text: t, ...extra }, { quoted: msg })

    // ---------- info admin grup ----------
    let isAdmin = false, botAdmin = false, groupName = ''
    if (isGroup) {
      const meta = await getMeta(from)
      groupName = meta.subject
      const isAdm = (j) => meta.participants.some(p => (p.id === j || p.phoneNumber === j) && p.admin)
      isAdmin = isAdm(sender)
      botAdmin = isAdm(sock.user.id.split(':')[0] + '@s.whatsapp.net') ||
                 (sock.user.lid ? isAdm(sock.user.lid.split(':')[0] + '@lid') : false)
    }

    // ---------- filter kata terlarang (tidak kena cooldown) ----------
    if (isGroup && !isAdmin && !isOwner && text) {
      const hit = g(from).badwords.find(w => text.toLowerCase().includes(w))
      if (hit && botAdmin) {
        await sock.sendMessage(from, { delete: msg.key })   // hapus langsung, tanpa antrean
        return send(from, {
          text: `⚠️ @${jidNum(sender)} pesan dihapus (kata terlarang).`, mentions: [sender]
        })
      }
    }

    // ---------- tentukan apakah pesan ini perlu direspon bot ----------
    const isCmd = text.startsWith(PREFIX)
    const norm = normalize(text)
    const persona = OWNER_PERSONA && isOwner && (isDM || OWNER_PERSONA_IN_GROUP) && !isCmd &&
      norm && norm.split(/\s+/).length <= PERSONA_MAX_WORDS
      ? OWNER_REPLIES.find(r => r.match.test(norm))
      : null
    if (!isCmd && !persona) return

    // ---------- cooldown 10 detik per orang ----------
    if (!(isOwner && OWNER_EXEMPT_COOLDOWN) && onCooldown(sender)) return

    if (persona) return reply(pick(persona.reply))

    // ---------- command ----------
    const [cmd, ...args] = text.slice(PREFIX.length).split(/\s+/)
    const key = cmd.toLowerCase()
    const arg = args.join(' ').toLowerCase()

    const user = getUser(sender)
    user.total++
    save()

    // limit harian: dicek sebelum jalan, dipotong setelah berhasil
    const cost = LIMIT_COST[key] || 0
    if (cost && !isOwner && user.used + cost > DAILY_LIMIT)
      return reply(`⛔ Limit harianmu habis (${user.used}/${DAILY_LIMIT}). Reset tiap tengah malam.\nCek sisa limit pakai ${PREFIX}info`)
    const charge = () => { if (cost && !isOwner) { user.used += cost; save() } }

    const ctx = content?.extendedTextMessage?.contextInfo
    const quoted = ctx?.quotedMessage ? normalizeMessageContent(ctx.quotedMessage) : null
    const target = (c) => c?.imageMessage ? 'image' : c?.videoMessage ? 'video' : null
    const mediaContent = target(content) ? content : target(quoted) ? quoted : null
    const mediaMsg = mediaContent && {
      key: mediaContent === content ? msg.key
        : { remoteJid: from, id: ctx.stanzaId, participant: ctx.participant },
      message: mediaContent
    }
    const dl = () => downloadMediaMessage(mediaMsg, 'buffer', {}, {
      logger, reuploadRequest: sock.updateMediaMessage
    })

    try {
      switch (key) {

        case 'menu': case 'help':
          return reply(
`*MENU ${BOT_NAME.toUpperCase()}*

📌 *Umum*
${PREFIX}help — daftar command ini
${PREFIX}info — info akunmu & sisa limit

🎨 *Media* (makan limit)
${PREFIX}s — kirim/reply gambar/video jadi stiker
${PREFIX}vo — reply gambar/video, kirim ulang sebagai sekali lihat

🛡️ *Admin grup*
${PREFIX}addword <kata> — tambah kata terlarang
${PREFIX}delword <kata> — hapus kata terlarang
${PREFIX}words — daftar kata terlarang
${PREFIX}kick @user — keluarkan member
${PREFIX}welcome on|off — sapaan masuk/keluar
${isOwner ? `
👑 *Owner*
${PREFIX}allow — izinkan bot aktif di grup ini
${PREFIX}leave — bot keluar dari grup ini
` : ''}
_Limit harian: ${DAILY_LIMIT}x (media). Jeda 10 detik per orang. DM ke bot akan diblok._`)

        case 'info': {
          const phoneJid = [isGroup ? msg.key.participantAlt : msg.key.remoteJidAlt, sender]
            .find(j => j?.endsWith('@s.whatsapp.net'))
          const status = isOwner ? '👑 Owner' : isAdmin ? '🛡️ Admin grup' : '👤 Member'
          const limitLine = isOwner
            ? '♾️ Unlimited'
            : `${Math.max(0, DAILY_LIMIT - user.used)}/${DAILY_LIMIT} (reset tiap tengah malam)`
          return reply(
`👤 *INFO USER*
Nama    : ${msg.pushName || '-'}
Nomor   : ${phoneJid ? '+' + jidNum(phoneJid) : '-'}
Status  : ${status}
Limit   : ${limitLine}
Command : ${user.total}x dipakai${isGroup ? `\nGrup    : ${groupName}` : ''}`)
        }

        case 's': case 'sticker': {
          if (!mediaMsg) return reply('Kirim gambar/video dengan caption /s atau reply medianya dengan /s')
          const buf = await dl()
          const st = new Sticker(buf, {
            pack: BOT_NAME, author: 'Bot', type: StickerTypes.FULL, quality: 60
          })
          const out = await st.toMessage()
          charge()
          return send(from, out, { quoted: msg })
        }

        case 'vo': {
          if (!mediaMsg) return reply('Reply gambar/video dengan /vo')
          const buf = await dl()
          const t = target(mediaContent)
          charge()
          return send(from, { [t]: buf, viewOnce: true, caption: '👁️ sekali lihat' }, { quoted: msg })
        }

        case 'leave': {   // owner only: bot keluar dari grup ini
          if (!isGroup || !isOwner) return
          db.allowed = db.allowed.filter(x => x !== from); save()
          await send(from, { text: 'Dadah semua 👋' })
          return sock.groupLeave(from)
        }

        case 'addword': case 'delword': case 'words': case 'kick': case 'welcome': {
          if (!isGroup) return reply('Command ini cuma buat grup.')
          const gd = g(from)

          if (key === 'words')
            return reply(gd.badwords.length ? 'Kata terlarang:\n- ' + gd.badwords.join('\n- ') : 'Belum ada kata terlarang.')

          if (!isAdmin && !isOwner) return reply('Khusus admin grup.')

          if (key === 'addword') {
            if (!arg) return reply('Contoh: /addword anjing')
            if (!gd.badwords.includes(arg)) gd.badwords.push(arg)
            save(); return reply(`✅ "${arg}" ditambahkan.`)
          }
          if (key === 'delword') {
            gd.badwords = gd.badwords.filter(w => w !== arg)
            save(); return reply(`🗑️ "${arg}" dihapus.`)
          }
          if (key === 'welcome') {
            gd.welcome = arg === 'on'
            save(); return reply(`Welcome ${gd.welcome ? 'aktif' : 'mati'}.`)
          }
          if (key === 'kick') {
            if (!botAdmin) return reply('Jadikan bot admin dulu.')
            const targets = ctx?.mentionedJid?.length ? ctx.mentionedJid : ctx?.participant ? [ctx.participant] : []
            if (!targets.length) return reply('Tag atau reply orangnya.')
            await sock.groupParticipantsUpdate(from, targets, 'remove')
            return reply('👢 Done.')
          }
        }
      }
    } catch (e) {
      console.error(e)
      reply('❌ Error: ' + e.message)
    }
  })
}

start()
