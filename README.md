# Seele — WhatsApp bot (Node.js + Baileys)

## Pasang
1. Node.js 20+ (disarankan LTS) dan **ffmpeg** (harus ada di PATH: `ffmpeg -version`).
2. `npm install`
3. Salin `config.example.json` jadi `config.json`, isi nomor owner (format 62, tanpa +):
   ```json
   { "ownerNumbers": ["62812xxxxxxxx"], "defaultCity": "Surakarta" }
   ```
4. `npm start`, scan QR (WhatsApp > Perangkat tertaut). Folder `auth/` jangan dihapus/dibagikan.
5. Di grup: jadikan bot admin, lalu owner ketik `/allow`.

## Struktur
- `index.js` — koneksi, antrean kirim, anti-spam, routing command
- `config.js` — semua pengaturan (cooldown, limit, batas media, dll)
- `persona.js` — balasan khusus owner
- `commands/` — satu file per kelompok command (tambah command = tambah objek di array)
- `lib/` — helper (database JSON, render gambar, ffmpeg, stiker)

## Menambah command
Di salah satu file `commands/*.js`, tambahkan objek:
```js
{ name: 'ping', category: 'Umum', desc: 'tes bot', cost: 0, run: (c) => c.reply('pong') }
```
Properti: `aliases`, `usage`, `cost` (limit), `group`, `admin`, `botAdmin`, `owner`, `hidden`.
Objek `c` berisi `reply`, `send`, `args`, `argRaw`, `media`, `isAdmin`, `isOwner`, `gd` (data grup), dll.

## Catatan
- `db.json`, `auth/`, `config.json` tidak ikut git.
- `/tourl` mengunggah ke catbox.moe (link publik), `/tts` memakai endpoint tidak resmi Google Translate,
  `/sholat` memakai API Aladhan. Ketiganya bisa berubah/rusak sewaktu-waktu.
