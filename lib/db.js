import fs from 'node:fs'

const DB_FILE = './db.json'
let loaded = { groups: {} }
try {
  if (fs.existsSync(DB_FILE)) loaded = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'))
} catch (e) {
  console.error('⚠️ db.json rusak, dibackup ke db.json.bak dan mulai dari kosong:', e.message)
  try { fs.copyFileSync(DB_FILE, DB_FILE + '.bak') } catch { /* abaikan */ }
}

export const db = loaded
db.groups ??= {}
db.allowed ??= []
db.users ??= {}
db.afk ??= {}

export const save = () => fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2))

// data per grup (nilai default ditambahkan otomatis)
export const g = (jid) => {
  const x = (db.groups[jid] ??= {})
  x.badwords ??= []
  x.welcome ??= true
  x.antilink ??= 'off'      // off | wa | all
  x.warns ??= {}
  x.rules ??= ''
  return x
}

// data per user: pemakaian limit hari ini & total command
const today = () => new Date().toLocaleDateString('en-CA')   // YYYY-MM-DD (jam laptop)
export const getUser = (jid) => {
  const u = (db.users[jid] ??= { used: 0, day: today(), total: 0 })
  if (u.day !== today()) { u.day = today(); u.used = 0 }       // reset tiap ganti hari
  return u
}
