import { PREFIX, BOT_NAME, DAILY_LIMIT, USER_COOLDOWN } from '../config.js'
import { jidNum } from '../lib/util.js'

const ORDER = ['Umum', 'Stiker & Gambar', 'Audio & Video', 'Utilitas', 'Grup', 'Admin Grup', 'Owner']
const ICON = {
  'Umum': '📌', 'Stiker & Gambar': '🎨', 'Audio & Video': '🎧', 'Utilitas': '🧰',
  'Grup': '👥', 'Admin Grup': '🛡️', 'Owner': '👑',
}

export default [
  {
    name: 'help', aliases: ['menu'], category: 'Umum', usage: '[command]', desc: 'daftar command (atau detail satu command)',
    run(c) {
      if (c.argRaw) {
        const d = c.registry.get(c.arg.replace(/^\//, ''))
        if (!d) return c.reply(`Command "${c.arg}" tidak ditemukan. Ketik ${PREFIX}help buat daftar lengkap.`)
        return c.reply(
`*${PREFIX}${d.name}* ${d.usage || ''}
${d.desc}
${d.aliases?.length ? `Alias: ${d.aliases.map(a => PREFIX + a).join(', ')}\n` : ''}${d.cost ? `Limit: ${d.cost} per pemakaian\n` : ''}${d.admin ? 'Khusus admin grup\n' : ''}${d.owner ? 'Khusus owner\n' : ''}`.trim())
      }
      const visible = c.commands.filter(d => !d.hidden && (!d.owner || c.isOwner))
      const cats = [...new Set([...ORDER, ...visible.map(d => d.category)])]
      const blocks = []
      for (const cat of cats) {
        const list = visible.filter(d => d.category === cat)
        if (!list.length) continue
        blocks.push(`${ICON[cat] || '•'} *${cat}*\n` +
          list.map(d => `${PREFIX}${d.name}${d.usage ? ' ' + d.usage : ''} — ${d.desc}${d.cost ? ' 🔸' : ''}`).join('\n'))
      }
      return c.reply(
`*MENU ${BOT_NAME.toUpperCase()}*

${blocks.join('\n\n')}

🔸 = makan limit (jatah ${DAILY_LIMIT}x per hari, owner unlimited)
_Jeda ${USER_COOLDOWN / 1000} detik per orang. DM ke bot akan diblok. Detail: ${PREFIX}help <command>_`)
    },
  },
  {
    name: 'info', category: 'Umum', desc: 'info akunmu & sisa limit',
    run(c) {
      const phoneJid = [c.isGroup ? c.msg.key.participantAlt : c.msg.key.remoteJidAlt, c.sender]
        .find(j => j?.endsWith('@s.whatsapp.net'))
      const status = c.isOwner ? '👑 Suami' : c.isAdmin ? '🛡️ Admin grup' : '👤 Member'
      const user = c.user
      const limitLine = c.isOwner
        ? '♾️ Unlimited'
        : `${Math.max(0, DAILY_LIMIT - user.used)}/${DAILY_LIMIT} (reset tiap tengah malam)`
      return c.reply(
`👤 *INFO USER*
Nama    : ${c.msg.pushName || '-'}
Nomor   : ${phoneJid ? '+' + jidNum(phoneJid) : '-'}
Status  : ${status}
Limit   : ${limitLine}
Command : ${user.total}x dipakai${c.isGroup ? `\nGrup    : ${c.groupName}` : ''}`)
    },
  },
]
