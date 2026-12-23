// Balasan khusus owner. Edit/tambah sesuka lu.
// match = regex (teks sudah huruf kecil tanpa tanda baca). reply = dipilih acak, tidak mengulang yang barusan.
// Urutan penting: pola paling atas dicek duluan.
import { BOT_NAME } from './config.js'

export const OWNER_REPLIES = [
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
