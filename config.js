import fs from 'node:fs'

// Pengaturan pribadi dibaca dari config.json (di-gitignore), contoh: lihat config.example.json
let cfg = {}
try { cfg = JSON.parse(fs.readFileSync('./config.json', 'utf8')) } catch { /* belum ada */ }

export const BOT_NAME = 'Seele'
export const PREFIX = '/'
export const DEBUG = true                // true = tampilkan log tiap pesan masuk di terminal (matikan kalau sudah stabil)

// Nomor owner (format 62, tanpa + dan tanpa spasi). Boleh lebih dari satu, termasuk ID @lid (lihat log DEBUG).
export const OWNER_NUMBERS = (cfg.ownerNumbers ?? ['628xxxxxxxxxx']).map(String)
export const OWNER_READY = OWNER_NUMBERS.length > 0 && !OWNER_NUMBERS.some(n => /x/i.test(n))

export const DEFAULT_CITY = cfg.defaultCity ?? 'Jakarta'   // kota default buat /sholat

// ----- anti-spam & anti-ban -----
export const USER_COOLDOWN = 10_000        // 1 orang cuma bisa dilayani 1x per 10 detik
export const OWNER_EXEMPT_COOLDOWN = true  // owner bebas dari cooldown 10 detik
export const SEND_GAP = 5_000              // jeda minimal antar pesan keluar bot (5 detik)
export const MAX_MSG_AGE = 60              // pesan yang lebih tua dari ini (detik) diabaikan
export const MAX_QUEUE = 8                 // antrean balasan > ini => balasan baru dibuang

export const BLOCK_DM = true               // auto-block orang yang DM bot (selain owner)
export const DM_STRIKES = 1                // berapa kali DM sebelum diblok (1 = langsung blok)

// ----- grup -----
export const ALLOWED_GROUPS_ONLY = true    // bot cuma aktif di grup yang diizinkan owner (/allow)
export const JOIN_GRACE = 45_000           // waktu tunggu (ms) sebelum bot keluar dari grup yang belum di-allow
export const LOCK_GROUP_ADD = true         // privasi "siapa yang bisa menambahkan ke grup" => kontak saja

export const WARN_LIMIT = 3                // jumlah peringatan sebelum di-kick
export const WARN_ON_ANTILINK = true       // kirim link terlarang = pesan dihapus + 1 peringatan
export const WARN_ON_BADWORD = false       // kata terlarang = pesan dihapus + 1 peringatan
export const AFK_NOTICE_GAP = 60_000       // jeda minimal pemberitahuan "sedang AFK" per orang per grup

// ----- limit harian (owner = unlimited). Harga tiap command diatur di properti `cost` di file commands/ -----
export const DAILY_LIMIT = 30

// ----- batas media (jaga laptop & anti-ban) -----
export const MAX_MEDIA_MB = 15
export const MAX_STICKER_SECONDS = 10
export const MAX_AUDIO_SECONDS = 180
export const STICKER_PACK = BOT_NAME
export const STICKER_AUTHOR = 'Bot'

// ----- balasan khusus owner -----
export const OWNER_PERSONA = true          // aktifkan balasan khusus buat owner
export const OWNER_PERSONA_IN_GROUP = true // kalau false, balasan khusus cuma di chat pribadi
export const PERSONA_MAX_WORDS = 8         // cuma pesan pendek (maks sekian kata) yang dibalas
