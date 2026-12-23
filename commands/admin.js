import { PREFIX, WARN_LIMIT, WARN_ON_ANTILINK, WARN_ON_BADWORD, AFK_NOTICE_GAP } from '../config.js'
import { db, save } from '../lib/db.js'
import { jidNum, fmtDur } from '../lib/util.js'

const GRP = 'Grup'
const ADM = 'Admin Grup'
const quietly = { quoted: undefined }   // kirim tanpa mengutip pesan pemicu

// ---------- helper ----------
const sameUser = (a, b) => jidNum(a) === jidNum(b)
const isAdminJid = (c, jid) => c.meta.participants.some(p =>
  p.admin && [p.id, p.phoneNumber].filter(Boolean).some(x => sameUser(x, jid)))

// tambah 1 peringatan; kalau mencapai batas, kick (butuh bot admin)
export async function addWarn(c, jid, reason = '') {
  const gd = c.gd, k = jidNum(jid)
  gd.warns[k] = (gd.warns[k] || 0) + 1
  const n = gd.warns[k]
  const tag = '@' + k
  if (n >= WARN_LIMIT) {
    delete gd.warns[k]; save()
    if (c.botAdmin) {
      try { await c.sock.groupParticipantsUpdate(c.from, [jid], 'remove') } catch (e) { console.error('gagal kick:', e.message) }
      return c.send({ text: `🚫 ${tag} mencapai ${WARN_LIMIT} peringatan dan dikeluarkan.`, mentions: [jid] }, quietly)
    }
    return c.send({ text: `🚫 ${tag} mencapai ${WARN_LIMIT} peringatan, tapi bot bukan admin jadi tidak bisa mengeluarkan.`, mentions: [jid] }, quietly)
  }
  save()
  return c.send({ text: `⚠️ ${tag} diperingatkan (${n}/${WARN_LIMIT})${reason ? `\nAlasan: ${reason}` : ''}`, mentions: [jid] }, quietly)
}

// ---------- hook yang jalan di setiap pesan grup (bukan command) ----------
export async function badwordHook(c) {
  if (!c.isGroup || c.isAdmin || c.isOwner || !c.botAdmin || !c.text) return false
  const hit = c.gd.badwords.find(w => c.text.toLowerCase().includes(w))
  if (!hit) return false
  await c.sock.sendMessage(c.from, { delete: c.msg.key })   // hapus langsung, tanpa antrean
  if (WARN_ON_BADWORD) await addWarn(c, c.sender, 'kata terlarang')
  else c.send({ text: `⚠️ @${jidNum(c.sender)} pesan dihapus (kata terlarang).`, mentions: [c.sender] }, quietly)
  return true
}

const LINK_WA = /chat\.whatsapp\.com\/[A-Za-z0-9]{10,}/i
const LINK_ALL = /(https?:\/\/|www\.)\S+|chat\.whatsapp\.com\/\S+/i
export async function antilinkHook(c) {
  if (!c.isGroup || c.isAdmin || c.isOwner || !c.botAdmin || !c.text) return false
  const mode = c.gd.antilink
  if (mode === 'off') return false
  if (!(mode === 'all' ? LINK_ALL : LINK_WA).test(c.text)) return false
  await c.sock.sendMessage(c.from, { delete: c.msg.key })
  if (WARN_ON_ANTILINK) await addWarn(c, c.sender, 'mengirim link')
  else c.send({ text: `🔗 @${jidNum(c.sender)} link tidak diperbolehkan, pesan dihapus.`, mentions: [c.sender] }, quietly)
  return true
}

// AFK: tandai orang yang kembali & kasih tahu kalau ada yang menyebut orang AFK
const noticeAt = new Map()
const findAfk = (nums) => Object.entries(db.afk).find(([k, r]) =>
  nums.includes(k) || (r.alts || []).some(a => nums.includes(a)))

export async function afkHook(c) {
  if (!c.isGroup) return
  const my = [jidNum(c.sender), c.msg.key.participantAlt && jidNum(c.msg.key.participantAlt)].filter(Boolean)

  const mine = findAfk(my)
  if (mine && !c.text.toLowerCase().startsWith(PREFIX + 'afk')) {
    delete db.afk[mine[0]]; save()
    c.send({ text: `👋 Selamat datang kembali @${jidNum(c.sender)}! Kamu AFK selama ${fmtDur(Date.now() - mine[1].since)}.`, mentions: [c.sender] }, quietly)
  }

  const mentioned = [...(c.ci?.mentionedJid || []), c.ci?.participant].filter(Boolean)
  let sent = 0
  for (const j of new Set(mentioned)) {
    const hit = findAfk([jidNum(j)])
    if (!hit || my.includes(hit[0])) continue
    const key = `${c.from}:${hit[0]}`
    if (Date.now() - (noticeAt.get(key) || 0) < AFK_NOTICE_GAP) continue
    noticeAt.set(key, Date.now())
    const [, rec] = hit
    c.send({
      text: `😴 @${jidNum(rec.jid)} sedang AFK sejak ${fmtDur(Date.now() - rec.since)} lalu${rec.reason ? `\nAlasan: ${rec.reason}` : ''}`,
      mentions: [rec.jid],
    }, { quoted: c.msg })
    if (++sent >= 2) break
  }
}

// ---------- command ----------
export default [
  // ===== untuk semua member =====
  {
    name: 'afk', category: GRP, group: true, usage: '[alasan]', desc: 'tandai dirimu sedang AFK',
    run(c) {
      const alt = c.msg.key.participantAlt
      db.afk[jidNum(c.sender)] = {
        jid: c.sender, alts: alt ? [jidNum(alt)] : [], since: Date.now(), reason: c.argRaw.slice(0, 100),
      }
      save()
      return c.send({ text: `😴 @${jidNum(c.sender)} sekarang AFK${c.argRaw ? `: ${c.argRaw.slice(0, 100)}` : ''}`, mentions: [c.sender] })
    },
  },
  {
    name: 'rules', aliases: ['aturan'], category: GRP, group: true, desc: 'lihat aturan grup',
    run(c) {
      return c.reply(c.gd.rules
        ? `📜 *Aturan ${c.groupName}*\n\n${c.gd.rules}`
        : `Belum ada aturan. Admin bisa mengisi dengan ${PREFIX}setrules <teks>.`)
    },
  },
  {
    name: 'words', category: GRP, group: true, desc: 'daftar kata terlarang',
    run: (c) => c.reply(c.gd.badwords.length ? 'Kata terlarang:\n- ' + c.gd.badwords.join('\n- ') : 'Belum ada kata terlarang.'),
  },
  {
    name: 'listwarn', aliases: ['warns'], category: GRP, group: true, desc: 'daftar peringatan di grup ini',
    run(c) {
      const rows = Object.entries(c.gd.warns).filter(([, n]) => n > 0)
      if (!rows.length) return c.reply('Belum ada yang kena peringatan 👍')
      return c.send({
        text: '⚠️ *Daftar peringatan*\n' + rows.map(([k, n]) => `• @${k} — ${n}/${WARN_LIMIT}`).join('\n'),
        mentions: c.meta.participants.map(p => p.id).filter(id => rows.some(([k]) => jidNum(id) === k)),
      })
    },
  },

  // ===== khusus admin =====
  {
    name: 'addword', category: ADM, group: true, admin: true, usage: '<kata>', desc: 'tambah kata terlarang',
    run(c) {
      if (!c.arg) return c.reply(`Contoh: ${PREFIX}addword anjing`)
      if (!c.gd.badwords.includes(c.arg)) c.gd.badwords.push(c.arg)
      save(); return c.reply(`✅ "${c.arg}" ditambahkan.`)
    },
  },
  {
    name: 'delword', category: ADM, group: true, admin: true, usage: '<kata>', desc: 'hapus kata terlarang',
    run(c) {
      c.gd.badwords = c.gd.badwords.filter(w => w !== c.arg)
      save(); return c.reply(`🗑️ "${c.arg}" dihapus.`)
    },
  },
  {
    name: 'kick', category: ADM, group: true, admin: true, botAdmin: true, usage: '@user', desc: 'keluarkan member',
    async run(c) {
      const t = c.targets()
      if (!t.length) return c.reply('Tag atau reply orangnya.')
      await c.sock.groupParticipantsUpdate(c.from, t, 'remove')
      return c.reply('👢 Done.')
    },
  },
  {
    name: 'promote', category: ADM, group: true, admin: true, botAdmin: true, usage: '@user', desc: 'jadikan admin',
    async run(c) {
      const t = c.targets()
      if (!t.length) return c.reply('Tag atau reply orangnya.')
      await c.sock.groupParticipantsUpdate(c.from, t, 'promote')
      return c.reply('⬆️ Berhasil dijadikan admin.')
    },
  },
  {
    name: 'demote', category: ADM, group: true, admin: true, botAdmin: true, usage: '@user', desc: 'cabut status admin',
    async run(c) {
      const t = c.targets()
      if (!t.length) return c.reply('Tag atau reply orangnya.')
      await c.sock.groupParticipantsUpdate(c.from, t, 'demote')
      return c.reply('⬇️ Status admin dicabut.')
    },
  },
  {
    name: 'group', aliases: ['grup'], category: ADM, group: true, admin: true, botAdmin: true, usage: 'open|close', desc: 'buka/tutup chat grup',
    async run(c) {
      if (['open', 'buka', 'on'].includes(c.arg)) {
        await c.sock.groupSettingUpdate(c.from, 'not_announcement')
        return c.reply('🔓 Grup dibuka, semua member bisa kirim pesan.')
      }
      if (['close', 'tutup', 'off'].includes(c.arg)) {
        await c.sock.groupSettingUpdate(c.from, 'announcement')
        return c.reply('🔒 Grup ditutup, hanya admin yang bisa kirim pesan.')
      }
      return c.reply(`Pakai: ${PREFIX}group open  atau  ${PREFIX}group close`)
    },
  },
  {
    name: 'tagall', category: ADM, group: true, admin: true, usage: '[pesan]', desc: 'tag semua member',
    async run(c) {
      const ids = c.meta.participants.map(p => p.id)
      if (ids.length > 1000) return c.reply('Grup terlalu besar untuk tagall.')
      const text = `📢 *${c.argRaw || 'Perhatian semua!'}*\n\n` + ids.map(j => `• @${jidNum(j)}`).join('\n')
      return c.send({ text, mentions: ids }, quietly)
    },
  },
  {
    name: 'hidetag', aliases: ['h'], category: ADM, group: true, admin: true, usage: '<pesan>', desc: 'kirim pesan yang menandai semua member tanpa terlihat',
    async run(c) {
      const text = c.argRaw || c.quotedText
      if (!text) return c.reply(`Contoh: ${PREFIX}hidetag rapat jam 8 ya`)
      return c.send({ text, mentions: c.meta.participants.map(p => p.id) }, quietly)
    },
  },
  {
    name: 'antilink', category: ADM, group: true, admin: true, usage: 'off|wa|all', desc: 'hapus link otomatis (wa = link grup WA, all = semua link)',
    run(c) {
      if (['off', 'wa', 'all'].includes(c.arg)) {
        c.gd.antilink = c.arg; save()
        return c.reply(`🔗 Antilink: *${c.arg}*${c.arg !== 'off' && !c.botAdmin ? '\n⚠️ Jadikan bot admin supaya bisa menghapus pesan.' : ''}`)
      }
      return c.reply(`Antilink sekarang: *${c.gd.antilink}*\nPakai: ${PREFIX}antilink off | wa | all`)
    },
  },
  {
    name: 'warn', category: ADM, group: true, admin: true, usage: '@user [alasan]', desc: `beri peringatan (${WARN_LIMIT}x = kick)`,
    async run(c) {
      const [t] = c.targets()
      if (!t) return c.reply('Tag atau reply orangnya.')
      if (isAdminJid(c, t)) return c.reply('Admin tidak bisa diberi peringatan.')
      const reason = c.argRaw.replace(/@\d+/g, '').trim()
      return addWarn(c, t, reason)
    },
  },
  {
    name: 'unwarn', category: ADM, group: true, admin: true, usage: '@user', desc: 'kurangi 1 peringatan',
    run(c) {
      const [t] = c.targets()
      if (!t) return c.reply('Tag atau reply orangnya.')
      const k = jidNum(t)
      c.gd.warns[k] = Math.max(0, (c.gd.warns[k] || 0) - 1)
      if (!c.gd.warns[k]) delete c.gd.warns[k]
      save()
      return c.send({ text: `✅ Peringatan @${k} dikurangi (sisa ${c.gd.warns[k] || 0}/${WARN_LIMIT}).`, mentions: [t] })
    },
  },
  {
    name: 'setrules', category: ADM, group: true, admin: true, usage: '<teks>', desc: 'atur aturan grup',
    run(c) {
      if (!c.argRaw) return c.reply(`Contoh: ${PREFIX}setrules 1. Sopan\n2. Dilarang spam`)
      c.gd.rules = c.argRaw.slice(0, 1500); save()
      return c.reply('✅ Aturan grup disimpan.')
    },
  },
  {
    name: 'linkgc', aliases: ['linkgrup'], category: ADM, group: true, admin: true, botAdmin: true, desc: 'link undangan grup',
    async run(c) {
      const code = await c.sock.groupInviteCode(c.from)
      return c.reply(`🔗 https://chat.whatsapp.com/${code}`)
    },
  },
  {
    name: 'welcome', category: ADM, group: true, admin: true, usage: 'on|off', desc: 'sapaan member masuk/keluar',
    run(c) {
      if (!['on', 'off'].includes(c.arg)) return c.reply(`Welcome sekarang: *${c.gd.welcome ? 'on' : 'off'}*\nPakai: ${PREFIX}welcome on | off`)
      c.gd.welcome = c.arg === 'on'; save()
      return c.reply(`Welcome ${c.gd.welcome ? 'aktif' : 'mati'}.`)
    },
  },
]
