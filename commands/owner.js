import { db, save } from '../lib/db.js'

export default [
  {
    name: 'allow', category: 'Owner', owner: true, group: true, desc: 'izinkan bot aktif di grup ini',
    run(c) {
      if (db.allowed.includes(c.from)) return c.reply('Grup ini sudah diizinkan ✅')
      db.allowed.push(c.from); save()
      return c.reply('✅ Grup ini diizinkan.')
    },
  },
  {
    name: 'leave', category: 'Owner', owner: true, group: true, desc: 'bot keluar dari grup ini',
    async run(c) {
      db.allowed = db.allowed.filter(x => x !== c.from); save()
      await c.send({ text: 'Dadah semua 👋' })
      return c.sock.groupLeave(c.from)
    },
  },
]
