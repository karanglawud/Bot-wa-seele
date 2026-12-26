import makeWASocket, {
  useMultiFileAuthState, DisconnectReason, downloadMediaMessage,
  fetchLatestBaileysVersion, normalizeMessageContent
} from '@whiskeysockets/baileys'
import pino from 'pino'
import qrcode from 'qrcode-terminal'

import {
  BOT_NAME, PREFIX, DEBUG, OWNER_NUMBERS, OWNER_READY,
  USER_COOLDOWN, OWNER_EXEMPT_COOLDOWN, SEND_GAP, MAX_MSG_AGE, MAX_QUEUE,
  BLOCK_DM, DM_STRIKES, ALLOWED_GROUPS_ONLY, JOIN_GRACE, LOCK_GROUP_ADD,
  DAILY_LIMIT, OWNER_PERSONA, OWNER_PERSONA_IN_GROUP, PERSONA_MAX_WORDS,
} from './config.js'
import { OWNER_REPLIES } from './persona.js'
import { db, save, g, getUser } from './lib/db.js'
import { sleep, jidNum, normalize, pick } from './lib/util.js'
import { commandList, registry } from './commands/index.js'
import { badwordHook, antilinkHook, afkHook } from './commands/admin.js'

const logger = pino({ level: 'silent' })

// error tak tertangani cukup dicatat, jangan sampai bot langsung mati
process.on('unhandledRejection', (e) => console.error('⚠️ unhandledRejection:', e?.message || e))
process.on('uncaughtException', (e) => console.error('⚠️ uncaughtException:', e?.message || e))

const getText = (c) =>
  c?.conversation || c?.extendedTextMessage?.text ||
  c?.imageMessage?.caption || c?.videoMessage?.caption || ''
const toNum = (x) => Number(x?.toString?.() ?? x ?? 0) || 0
const kindOf = (m) => m?.imageMessage ? 'image' : m?.videoMessage ? 'video'
  : m?.audioMessage ? 'audio' : m?.stickerMessage ? 'sticker' : null

// cooldown per orang & hitungan DM
const lastAccepted = new Map()
const dmStrikes = new Map()
setInterval(() => {
  const now = Date.now()
  for (const [k, t] of lastAccepted) if (now - t > 60_000) lastAccepted.delete(k)
}, 60_000)

function onCooldown(jid) {
  const now = Date.now()
  if (now - (lastAccepted.get(jid) || 0) < USER_COOLDOWN) return true   // diabaikan diam-diam
  lastAccepted.set(jid, now)
  return false
}

function isOwnerMsg(key, isGroup) {
  const ids = isGroup ? [key.participant, key.participantAlt] : [key.remoteJid, key.remoteJidAlt]
  return ids.filter(Boolean).some(j => OWNER_NUMBERS.includes(jidNum(j)))
}

async function start() {
  if (!OWNER_READY)
    console.warn('⚠️ Owner BELUM diisi! Bikin file config.json berisi {"ownerNumbers": ["62812xxxxxxx"]}. Selama belum, tidak ada yang dikenali sebagai owner dan auto-block DM ditahan.')
  else
    console.log('👑 owner terdaftar:', OWNER_NUMBERS.join(', '))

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
    if (ALLOWED_GROUPS_ONLY && !db.allowed.includes(id)) return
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
    if (ageSec > MAX_MSG_AGE) {
      if (DEBUG) console.log(`⏭️ pesan lama diabaikan (${Math.round(ageSec)} detik) — kalau semua pesan kena ini, jam laptop lu mungkin tidak sinkron`)
      return
    }

    const from = msg.key.remoteJid
    const isGroup = from.endsWith('@g.us')
    const isDM = from.endsWith('@s.whatsapp.net') || from.endsWith('@lid')
    if (!isGroup && !isDM) return   // abaikan status, newsletter, broadcast

    const isOwner = isOwnerMsg(msg.key, isGroup)
    if (DEBUG) console.log(`📩 ${isGroup ? 'GRUP' : 'DM'} | owner=${isOwner} | ${JSON.stringify(msg.key)}`)

    // ---------- auto-block DM (selain owner) ----------
    if (isDM && !isOwner) {
      if (BLOCK_DM && OWNER_READY) {
        const n = (dmStrikes.get(from) || 0) + 1
        dmStrikes.set(from, n)
        if (n >= DM_STRIKES) {
          try { await sock.updateBlockStatus(from, 'block'); console.log('🚫 blok DM:', jidNum(from)) }
          catch (e) { console.error('gagal blok:', e.message) }
        }
      }
      if (DEBUG && !OWNER_READY) console.log('ℹ️ DM diabaikan; auto-block ditahan karena owner belum diisi di config.json')
      return   // bot tidak pernah membalas DM orang lain
    }

    // ---------- grup yang belum diizinkan: diam, cuma owner yang bisa /allow ----------
    if (isGroup && ALLOWED_GROUPS_ONLY && !db.allowed.includes(from)) {
      const t = getText(normalizeMessageContent(msg.message)).trim().toLowerCase()
      if (isOwner && t === PREFIX + 'allow') {
        db.allowed.push(from); save()
        return send(from, { text: `✅ Grup ini diizinkan. ${BOT_NAME} siap bertugas.` }, { quoted: msg })
      }
      if (DEBUG) console.log('🔇 grup belum di-allow, diabaikan. Ketik /allow dari nomor owner:', from)
      return
    }

    const sender = isGroup ? msg.key.participant : from
    const content = normalizeMessageContent(msg.message)
    const text = getText(content).trim()

    // ---------- info admin grup ----------
    let meta = null, isAdmin = false, botAdmin = false, groupName = ''
    if (isGroup) {
      meta = await getMeta(from)
      groupName = meta.subject
      const isAdm = (j) => meta.participants.some(p => (p.id === j || p.phoneNumber === j) && p.admin)
      isAdmin = isAdm(sender)
      botAdmin = isAdm(sock.user.id.split(':')[0] + '@s.whatsapp.net') ||
                 (sock.user.lid ? isAdm(sock.user.lid.split(':')[0] + '@lid') : false)
    }

    // ---------- konteks pesan: reply, mention, media ----------
    const ci = Object.values(content || {}).find(v => v?.contextInfo)?.contextInfo
    const rawQ = ci?.quotedMessage
    const quoted = rawQ ? normalizeMessageContent(rawQ) : null
    const buildMedia = (src, fromQuote) => {
      const kind = kindOf(src), inner = src[`${kind}Message`]
      const key = fromQuote ? { remoteJid: from, id: ci.stanzaId, participant: ci.participant } : msg.key
      return {
        kind, mime: inner.mimetype, seconds: toNum(inner.seconds), size: toNum(inner.fileLength),
        animated: !!inner.isAnimated,
        viewOnce: !!(inner.viewOnce || (fromQuote && (rawQ.viewOnceMessage || rawQ.viewOnceMessageV2 || rawQ.viewOnceMessageV2Extension))),
        download: () => downloadMediaMessage({ key, message: src }, 'buffer', {}, { logger, reuploadRequest: sock.updateMediaMessage }),
      }
    }
    const quotedMedia = kindOf(quoted) ? buildMedia(quoted, true) : null   // media di pesan yang di-reply
    const media = kindOf(content) ? buildMedia(content, false) : quotedMedia // media yang dipakai command (milik sendiri dulu)

    // objek konteks yang dipakai semua command & hook
    const c = {
      sock, msg, from, sender, isGroup, isDM, isOwner, isAdmin, botAdmin, meta, groupName,
      text, content, ci, media, quotedMedia, quotedText: getText(quoted).trim(),
      commands: commandList, registry,
      get gd() { return isGroup ? g(from) : null },
      send: (payload, opts = {}) => send(from, payload, { quoted: msg, ...opts }),
      reply: (t, extra = {}) => send(from, { text: t, ...extra }, { quoted: msg }),
      targets: () => ci?.mentionedJid?.length ? ci.mentionedJid : ci?.participant ? [ci.participant] : [],
    }

    // ---------- hook grup: kata terlarang, antilink, AFK (tidak kena cooldown) ----------
    if (isGroup) {
      if (await badwordHook(c)) return
      if (await antilinkHook(c)) return
      await afkHook(c)
    }

    // ---------- tentukan apakah pesan ini perlu direspon bot ----------
    const isCmd = text.startsWith(PREFIX)
    let parsed = null, def = null
    if (isCmd) {
      const m = text.slice(PREFIX.length).match(/^(\S+)\s*([\s\S]*)$/)
      if (!m) return
      parsed = { cmd: m[1].toLowerCase(), argRaw: m[2].trim() }
      def = registry.get(parsed.cmd)
      if (!def) return                        // command tidak dikenal: abaikan
      if (def.owner && !isOwner) return       // command owner: diam saja buat yang lain
    }
    const norm = normalize(text)
    const persona = !isCmd && OWNER_PERSONA && isOwner && (isDM || OWNER_PERSONA_IN_GROUP) &&
      norm && norm.split(/\s+/).length <= PERSONA_MAX_WORDS
      ? OWNER_REPLIES.find(r => r.match.test(norm))
      : null
    if (!def && !persona) return

    // ---------- cooldown 10 detik per orang ----------
    if (!(isOwner && OWNER_EXEMPT_COOLDOWN) && onCooldown(sender)) return

    if (persona) {
      const r = pick(persona.reply)
      return c.reply(typeof r === 'function' ? r() : r)   // balasan boleh berupa fungsi (jam, tanggal, dll)
    }

    // ---------- command ----------
    if (def.group && !isGroup) return c.reply('Command ini cuma buat grup.')
    if (def.admin && !isAdmin && !isOwner) return c.reply('Khusus admin grup.')
    if (def.botAdmin && !botAdmin) return c.reply('Jadikan bot admin dulu.')

    const user = getUser(sender)
    user.total++
    save()

    // limit harian: dicek sebelum jalan, dipotong (c.charge) setelah berhasil
    const cost = def.cost || 0
    if (cost && !isOwner && user.used + cost > DAILY_LIMIT)
      return c.reply(`⛔ Limit harianmu habis (${user.used}/${DAILY_LIMIT}). Reset tiap tengah malam.\nCek sisa limit pakai ${PREFIX}info`)

    Object.assign(c, {
      def, key: parsed.cmd, user,
      argRaw: parsed.argRaw,
      args: parsed.argRaw.split(/\s+/).filter(Boolean),
      arg: parsed.argRaw.toLowerCase(),
      charge: () => { if (cost && !isOwner) { user.used += cost; save() } },
    })

    try {
      await def.run(c)
    } catch (e) {
      console.error(`error di /${parsed.cmd}:`, e)
      c.reply('❌ Error: ' + e.message)
    }
  })
}

start()
