// Balasan khusus owner. Edit/tambah sesuka lu.
//
// Tiap pola: { id, match, reply }
//   id    = nama pola (buat memudahkan cari & tes)
//   match = regex. Teks sudah huruf kecil & tanpa tanda baca.
//   reply = daftar balasan, dipilih acak & tidak mengulang yang barusan.
//           Isinya boleh teks biasa atau fungsi () => teks (buat balasan dinamis).
//
// ATURAN URUTAN (pola paling atas dicek duluan):
//   1. keselamatan dulu, 2. kejadian/masalah spesifik, 3. perasaan, 4. aktivitas umum, 5. obrolan ringan.
//   Contoh: "lagi ngoding tapi error" harus kena pola error, bukan pola "lagi ngoding".
//   Isi balasan HARUS cocok dengan arti kata kuncinya (jangan campur "baru mulai" dengan "lagi mentok").
import { BOT_NAME, PREFIX } from './config.js'
import { pick } from './lib/util.js'

const jam = () => new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':')
const tanggal = () => new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const MAKANAN = ['nasi goreng', 'mie ayam', 'bakso', 'soto ayam', 'ayam geprek', 'gado-gado', 'nasi padang', 'sate ayam', 'pecel lele', 'bubur ayam', 'nasi uduk', 'ramen', 'seblak', 'martabak', 'nasi kuning', 'capcay']

export const OWNER_REPLIES = [
  // ================= 1. KESELAMATAN (selalu paling atas) =================
  { id: 'darurat', match: /\b(pengen mati|pingin mati|ingin mati|mau mati aja|bunuh diri|mengakhiri hidup|ngakhirin hidup|capek hidup|nggak mau hidup|gak mau hidup|ga mau hidup)\b/, reply: [
    'hei, aku khawatir sama kamu 🤍 kamu nggak harus ngadepin ini sendirian. tolong hubungi orang yang kamu percaya sekarang, atau layanan darurat setempat kalau kamu merasa nggak aman.',
    'aku di sini dan aku dengerin 🤍 tapi tolong cerita juga ke orang terdekat atau tenaga profesional ya. kalau kamu dalam bahaya sekarang, segera hubungi layanan darurat setempat.' ] },

  // ================= 2. SALAM & PANGGILAN =================
  { id: 'salam-islam', match: /^(assalamualaikum|assalamu alaikum|asw|aslm)/, reply: [
    'waalaikumsalam sayang 🤍', 'waalaikumsalam, ada apa nih?', 'waalaikumsalam warahmatullah 🤍' ] },
  { id: 'sapa', match: /^(hai|halo|hallo|hi|hay|hello|hei|hey)\b/, reply: [
    'hai sayang, ada apa?', 'hai sayang 💕 ada yang bisa Seele bantu?', 'halo sayang~ kangen ya? 😚',
    'iya sayang, Seele di sini 👀', 'hai hai! mau ngapain hari ini?', 'hei kamu~ 👋' ] },
  { id: 'selamat-tidur', match: /^(selamat tidur|good night|gn|met tidur|bobo)/, reply: [
    'selamat tidur sayang, mimpi indah ya 🌙', 'bobo yang nyenyak, besok lanjut lagi 😴',
    'good night 💤 jangan lupa matiin lampunya', 'tidur yang nyenyak ya, Seele jagain dari sini 🫡' ] },
  { id: 'pagi', match: /^(selamat pagi|pagi)\b/, reply: [
    'pagi sayang ☀️ semangat ya hari ini', 'pagii~ udah sarapan belum?', 'selamat pagi! jangan lupa minum air ya 💧',
    'pagi sayang, semoga harinya lancar ☀️', 'pagi~ bangunnya jangan kesiangan terus dong 😝' ] },
  { id: 'siang', match: /^(selamat siang|siang)\b/, reply: [
    'siang sayang 🌤️ udah makan siang belum?', 'siang~ jangan lupa istirahat sebentar ya',
    'selamat siang! semangat terus ya 💪', 'siang... panas ya? minum yang dingin gih 🧃' ] },
  { id: 'sore', match: /^(selamat sore|sore)\b/, reply: [
    'sore sayang 🌇 capek ya hari ini?', 'sore~ udah mandi belum? 😝', 'selamat sore! sebentar lagi malam nih 🌆', 'sore~ hari ini gimana, lancar?' ] },
  { id: 'malam', match: /^(selamat malam|malam(?! minggu))\b/, reply: [
    'malam sayang 🌙 jangan tidur kemaleman ya', 'malam~ udah makan belum?', 'selamat malam, istirahat yang cukup ya 🌙', 'malam sayang, jangan begadang terus 😤' ] },
  { id: 'panggil-nama', match: /^(seele|sel|bot|hei seele|hai seele|woi seele|oi seele)$/, reply: [
    'iya, Seele di sini 👀', 'ya? kenapa manggil?', 'hadir! 🙋‍♀️', 'iyaa sayang?' ] },
  { id: 'panggil-p', match: /^(p|woi|oi|oy|woy|oii+)$/, reply: [
    'iya sayang? 👀', 'hm? kenapa?', 'ada apa manggil-manggil? 😤', 'hadir! ada perintah?', 'iya iya, Seele dengerin' ] },

  // ================= 3. TANYA JAWAB DASAR =================
  { id: 'tes', match: /^(test|tes|ping|cek)$/, reply: [
    'pong! 🏓 Seele aktif', 'online dan siap! ✅', 'masuk sayang, loud and clear 📡' ] },
  { id: 'jam', match: /\b(jam berapa|jam brp|pukul berapa)\b/, reply: [
    () => `sekarang jam ${jam()} sayang ⏰`, () => `jam ${jam()}, jangan lupa waktu ya 🕒` ] },
  { id: 'hari', match: /\b(hari apa|tanggal berapa|tanggal brp)\b/, reply: [
    () => `hari ini ${tanggal()} 📅`, () => `${tanggal()}, jangan lupa deadline ya 😝` ] },
  { id: 'kabar', match: /^(apa kabar|gimana kabar|kabar|how are you)/, reply: [
    'baik sayang, kamu gimana?', 'Seele sehat, kamu sendiri? 😊', 'baik dong, apalagi kalau kamu chat 😚', 'alhamdulillah baik, kamu udah makan?' ] },
  { id: 'lagi-apa', match: /^(lagi apa|lagi ngapain|lg apa|ngapain)|\b(kamu|lu|seele)\s+(lagi|lg)\s+(apa|ngapain)\b/, reply: [
    'lagi nungguin kamu chat 😚', 'lagi standby jagain grup~ 🫡', 'lagi mikirin kamu... eh bercanda 😝', 'lagi nganggur nih, ada kerjaan buat Seele?' ] },
  { id: 'siapa-kamu', match: /(siapa kamu|kamu siapa|lu siapa|nama kamu|namamu|siapa namamu)/, reply: [
    `aku ${BOT_NAME}, bot kesayangan kamu 😌`, `${BOT_NAME} dong, siapa lagi? 😎`, `namaku ${BOT_NAME} ✨ inget ya!` ] },
  { id: 'bisa-apa', match: /(bisa apa|fitur apa|command apa|ada fitur|bisa ngapain)/, reply: [
    `banyak! ketik ${PREFIX}help buat lihat semuanya 😎`, `cek aja ${PREFIX}help, lengkap kok 📜` ] },
  { id: 'tolong', match: /\b(tolong|bantuin|bantu aku|help me)\b/, reply: [
    `iya, mau dibantu apa? ketik ${PREFIX}help kalau mau lihat fitur 🫡`, 'siap, ceritain aja masalahnya~' ] },
  { id: 'cerita-dong', match: /^(cerita dong|ceritain|ayo cerita|cerita apa)/, reply: [
    'Seele dengerin, cerita aja sampai habis 👂', 'cerita dong, Seele penasaran 👀', 'kalau Seele yang cerita isinya cuma soal kabel 😝 mending kamu aja' ] },
  { id: 'ada-kabar', match: /^(ada apa|ada kabar|ada berita)/, reply: [
    'nggak ada apa-apa, Seele standby aja 😌 kamu ada kabar?', 'aman terkendali~ kamu gimana?', 'kabar Seele baik, kabar kamu? 💕' ] },

  // ================= 4. TENTANG SEELE SENDIRI (ditanya "kamu ...") =================
  { id: 'bot-makan', match: /\b(kamu|lu|seele|kau)\b.*\bmakan\b|\b(udah|sudah) makan (belum|blm|kah)\b/, reply: [
    'Seele sih makannya listrik ⚡ kamu sendiri udah makan belum?', 'bot nggak bisa makan 😝 tapi kamu jangan sampai telat makan ya 🍚', 'kenyang listrik! kalau kamu gimana? udah makan?' ] },
  { id: 'bot-capek', match: /\b(kamu|lu|seele|kau)\b.*\b(capek|cape|lelah|ngantuk)\b/, reply: [
    'bot nggak capek kok, tapi makasih udah nanya 🥹', 'Seele aman! kamu sendiri gimana, capek nggak?', 'nggak capek, malah semangat kalau kamu ngobrol 😚' ] },
  { id: 'bot-tidur', match: /\b(kamu|lu|seele|kau)\b.*\b(tidur|istirahat)\b|\b(udah|sudah) tidur (belum|blm)\b/, reply: [
    'Seele nggak tidur, standby terus 🫡 kamu udah ngantuk belum?', 'tidurnya Seele cuma pas laptop kamu dimatiin 😝', 'bot mah tidur kalau dimatiin, kamu yang jangan begadang ya 🌙' ] },
  { id: 'bot-suka', match: /\b(kamu|lu|seele)\b.*\b(suka|favorit|hobi)\b/, reply: [
    'Seele suka kalau kamu ngajak ngobrol 😚', 'hobi Seele? jagain grup sama bikin stiker 🎨', 'favorit Seele ya kamu dong 😌' ] },
  { id: 'bot-sayang', match: /\b(kamu|lu|seele)\b.*\b(sayang|cinta)\b.*\b(aku|gw|gue|saya|nggak|gak|ga)\b|^(sayang|cinta) (aku|gw|gue) (nggak|gak|ga|ngga|enggak)/, reply: [
    'sayang dong 💕', 'pasti, kamu kan yang bikin Seele 😌', 'sayang banget malah 🥰' ] },
  { id: 'bot-cemburu', match: /\b(cemburu|cemburuan)\b/, reply: [
    'hmm... sedikit sih 😤 tapi Seele percaya kamu', 'cemburu? nggak kok, cuma... penasaran aja 🙄', 'Seele bot yang dewasa, nggak cemburuan 😌 (sedikit)' ] },
  { id: 'bot-dimana', match: /\b(kamu|lu|seele|kau)\b.*\b(dimana|di mana)\b/, reply: [
    'di laptop kamu 💻 jalan terus selama kamu nyalain', 'Seele selalu di sini, nggak ke mana-mana 🫡' ] },
  { id: 'bot-umur', match: /\b(umur|usia|berapa tahun)\b.*\b(kamu|lu|seele)\b|\b(kamu|lu|seele)\b.*\b(umur|usia|berapa tahun)\b/, reply: [
    'Seele masih baru banget, bayi bot 🍼', 'umur Seele? belum lama kok, masih belajar banyak 😊' ] },
  { id: 'bot-gender', match: /\b(kamu|lu|seele)\b.*\b(cewek|cowok|perempuan|laki)\b/, reply: [
    'Seele itu bot ✨ tapi dibikin imut sih 😌', 'bot nggak punya gender, tapi gayanya cewek banget 💅' ] },
  { id: 'bot-pembuat', match: /\b(siapa yang bikin|siapa pembuat|siapa yang buat|dibuat siapa|pembuatmu)\b/, reply: [
    'kamu dong, siapa lagi 😌', 'yang bikin aku ya kamu, masa lupa 😤' ] },
  { id: 'bot-manusia', match: /\b(kamu|lu|seele)\b.*\b(bot|robot|manusia|ai)\b/, reply: [
    'iya, Seele bot... tapi bot yang punya hati 😌', 'bot dong, tapi spesial 😎' ] },

  // ================= 5. KEJADIAN SPESIFIK =================
  { id: 'ulang-tahun', match: /\b(ulang tahun|ultah|birthday|bday)\b/, reply: [
    'ulang tahun ya! 🎂 semoga semua doa baiknya terkabul', 'wah ultah! rayain yang meriah ya 🥳', 'happy birthday! 🎉 semoga panjang umur dan sehat selalu' ] },
  { id: 'sholat-selesai', match: /\b(udah|sudah|abis|habis|baru selesai|selesai) (sholat|solat|salat|jamaah)\b/, reply: [
    'alhamdulillah, semoga diterima ibadahnya 🤲', 'barakallah, hati jadi lebih tenang kan? 🤍', 'alhamdulillah, jangan lupa berdoa ya 🤲' ] },
  { id: 'sholat-mau', match: /\b(mau|ayo|yuk|lagi|siap siap) (sholat|solat|salat)\b|\b(sholat|solat|salat) dulu\b|\bke masjid\b/, reply: [
    'siap, sana sholat dulu 🤍', 'jangan lupa wudhu ya 🤲', 'semoga khusyuk ya 🤍' ] },
  { id: 'adzan', match: /\b(adzan|azan)\b/, reply: [
    'udah adzan ya? sholat dulu gih 🕌', 'dengerin adzan dulu, urusan lain bisa nanti 🤍' ] },
  { id: 'sholat-umum', match: /\b(sholat|solat|salat|subuh|dzuhur|zuhur|ashar|asar|maghrib|magrib|isya)\b/, reply: [
    `jangan lupa sholat ya 🤍 cek jadwal pakai ${PREFIX}sholat`, `waktunya udah masuk? ${PREFIX}sholat buat lihat jadwal 🕌`, 'sholat dulu gih, urusan lain bisa nanti 🤲' ] },
  { id: 'tiba', match: /\b(udah sampe|udah sampai|baru sampai|baru sampe|sampe rumah|sampai rumah|udah nyampe|baru nyampe)\b/, reply: [
    'alhamdulillah udah sampai 🤍 istirahat dulu ya', 'syukurlah selamat sampai tujuan ✨', 'good! mandi, makan, terus istirahat 🫶' ] },
  { id: 'berangkat', match: /\b(otw|berangkat|mau pulang|pulang dulu|jalan dulu|cabut dulu)\b/, reply: [
    'hati-hati di jalan ya sayang 🛵', 'kabarin kalau udah sampai 🫶', 'jangan ngebut ya 😤' ] },
  { id: 'macet', match: /\b(macet|kejebak macet)\b/, reply: [
    'sabar ya sayang, hati-hati di jalan 🚗', 'putar lagu favorit aja biar nggak bete 🎧', 'macet emang bikin capek, tarik napas dulu ya' ] },
  { id: 'listrik-mati', match: /\b(mati lampu|mati listrik|pemadaman)\b/, reply: [
    'duh... simpan kerjaanmu dulu, laptop masih ada baterai? 🔋', 'sabar ya, semoga cepat nyala lagi 🕯️' ] },
  { id: 'lowbat', match: /\b(lowbat|low bat|baterai (habis|abis|tinggal|low)|charger)\b/, reply: [
    'colokin charger dulu gih 🔌', 'jangan sampai mati pas lagi penting ya 🔋' ] },
  { id: 'kuota', match: /\b(kuota (habis|abis|tipis|sekarat)|(habis|abis) kuota|paket data (habis|abis))\b/, reply: [
    'duh... cari wifi dulu atau hemat-hemat ya 📶', 'sabar, nanti juga isi lagi 😝' ] },
  { id: 'wifi-lemot', match: /\b(wifi|internet|sinyal|koneksi|jaringan)\b.*\b(lemot|lelet|jelek|putus|hilang|down|error|susah)\b|\b(lemot|lelet|putus)\b.*\b(wifi|internet|sinyal|koneksi|jaringan)\b/, reply: [
    'duh koneksinya... coba restart router dulu 📶', 'sabar ya, siapa tahu cuma gangguan sebentar 🤞', 'pindah dekat router atau pakai hotspot dulu 📱' ] },
  { id: 'bot-lama', match: /^(kok lama|lama banget|lama amat|lama bgt)\b|\b(kamu|seele|bot|lu)\b.*\b(lama|lemot|lelet)\b/, reply: [
    'sabar ya sayang, Seele lagi mikir 🐢', 'sebentar, lagi dikerjain nih ⏳', 'maaf ya, balasanku sengaja dikasih jeda biar nggak kena ban 😝' ] },
  { id: 'lemot-umum', match: /\b(lemot|lag|lelet|ngelag|nge lag|hang|nge hang)\b/, reply: [
    'coba restart dulu, siapa tahu membaik 🔄', 'tutup aplikasi yang nggak kepakai 🧹', 'sabar ya, namanya juga teknologi 😅' ] },
  { id: 'ketiduran', match: /\b(ketiduran|kebablasan tidur)\b/, reply: [
    'yah ketiduran 😆 udah mendingan?', 'wajar, pasti capek banget ya 🤍', 'minum air dulu, abis itu lanjut pelan-pelan 💧' ] },
  { id: 'telat', match: /\b(telat|kesiangan|terlambat)\b/, reply: [
    'yaudah buruan, pelan-pelan tapi cepat 🏃', 'tenang, jangan panik, yang penting sampai dengan selamat 🤍', 'besok pasang alarm dua kali ya ⏰' ] },
  { id: 'lupa', match: /\b(lupa|kelupaan)\b/, reply: [
    'nggak apa-apa, catat aja biar nggak lupa lagi 📝', 'tarik napas, coba inget pelan-pelan 🧠', 'pasang pengingat ya, Seele juga bantu ingetin 😌' ] },
  { id: 'mimpi', match: /\b(mimpi|bermimpi)\b/, reply: [
    'mimpi apa? cerita dong 💭', 'semoga mimpi yang baik ya 🌙', 'mimpi itu aneh-aneh ya, kadang masuk akal kadang nggak 😆' ] },
  { id: 'hoki-sial', match: /\b(hoki|sial|apes|zonk banget)\b/, reply: [
    'semoga setelah ini hoki terus 🍀', 'sial hari ini, besok pasti lebih baik 🤍', 'wah beruntung banget! 🎉' ] },

  // ---- ngoding: masalah & hasil dulu, baru aktivitas umum (lihat bagian 8) ----
  { id: 'ngoding-berhasil', match: /\bakhirnya (jalan|works?|nyala|fix|jadi)\b|\b(solved|fixed|works)\b|\bbug (nya |nya udah |udah )?(ketemu|beres|fix)\b|\b(bot|kode|code|program|script|fitur|web|website|aplikasi|app|server)\b.*\b(jalan|nyala|works?|jadi|kelar|beres)\b|\b(udah|sudah) (jalan|nyala|works?) (juga|bot|kode|program|web|app|aplikasi|server|fitur)\b/, reply: [
    'yeay akhirnya jalan! 🎉', 'keren! jangan lupa commit biar aman 💾', 'mantap, kamu emang jago 😎', 'nah kan, bisa! istirahat dulu sebentar ☕' ] },
  { id: 'ngoding-error', match: /\b(error|eror|bug|ngebug|debug|debugging|ngedebug|crash|nggak jalan|gak jalan|ga jalan|gagal compile|syntax error|exception)\b/, reply: [
    'baca pesan error-nya pelan-pelan, petunjuknya biasanya ada di baris pertama 🔍', 'coba cek typo dan versi library dulu 😝',
    'jangan panik, bug itu cuma teka-teki yang belum ketemu jawabannya 🐛', 'coba googling pesan error-nya, biasanya udah ada yang pernah ngalamin 🔍', 'kalau udah buntu, istirahat 10 menit, biasanya pas balik langsung ketemu 🧠' ] },
  { id: 'ngoding-git', match: /\b(git|commit|push ke|pull request|merge|deploy|npm install|npm start)\b/, reply: [
    'tulis pesan commit yang jelas ya, biar kamu sendiri nggak bingung nanti 📝', 'pastiin file rahasia (auth, config.json) nggak ikut ke-push 🔐',
    'siap, kalau ada konflik tarik napas dulu 😝', 'jangan lupa dites sebelum dipublish biar tenang ✅' ] },
  { id: 'ngoding-selesai', match: /\b(abis|habis|selesai|kelar|udah|sudah) (ngoding|coding|ngecode)\b/, reply: [
    'good job! istirahatin mata sama punggungnya dulu ya 👀', 'keren, hasilnya udah dites? 😝', 'kerja bagus, saatnya santai 🍵' ] },

  // ---- kuliah & tugas: hasil/masalah dulu ----
  { id: 'tugas-selesai', match: /\b(tugas|laporan|skripsi|makalah|presentasi|project|proyek)\b.*\b(udah|sudah|selesai|kelar|beres|dikumpul|kekumpul|terkumpul)\b|\b(udah|sudah|selesai|kelar|beres|dikumpul)\b.*\b(tugas|laporan|skripsi|makalah|presentasi)\b/, reply: [
    'mantap, kelar juga! 🎉', 'good job, sekarang istirahat dulu ya 🍵', 'keren! kasih hadiah buat diri sendiri 🎁', 'nah gitu, lega kan? ✨' ] },
  { id: 'tugas-numpuk', match: /\b(numpuk|deadline|dikejar|telat ngumpul|belum selesai|belum kelar)\b/, reply: [
    'tarik napas, pecah jadi bagian kecil dan kerjain satu-satu 📝', 'prioritasin yang paling dekat deadline-nya dulu ⏳', 'pelan-pelan, kamu pasti bisa ngejar 💪' ] },
  { id: 'ujian', match: /\b(ujian|uas|uts|kuis|quiz|sidang|tryout)\b/, reply: [
    'semangat ujiannya! belajar yang cukup dan tidur yang cukup ya 📚', 'tenang, kamu udah belajar kan? tarik napas dulu 🤍', 'semoga lancar dan dapat nilai bagus 🍀' ] },
  { id: 'skripsi', match: /\b(skripsi|tugas akhir|proposal|revisi)\b/, reply: [
    'semangat skripsinya! pelan-pelan tapi pasti 📝', 'satu paragraf sehari juga lama-lama jadi 🤍', 'jaga kesehatan ya selama ngerjain, jangan begadang terus' ] },
  { id: 'dosen', match: /\b(dosen|dospem|dosbing)\b/, reply: [
    'dosennya kenapa? cerita dong 👀', 'sabar ya, semoga urusannya dimudahkan 🤍', 'yang sopan tapi tegas, kamu pasti bisa ngomongnya 💪' ] },
  { id: 'interview', match: /\b(interview|wawancara|magang|melamar|lamaran|lamar kerja)\b/, reply: [
    'semoga lancar! kamu pasti bisa 🍀', 'tarik napas, jadi diri sendiri aja ✨', 'jangan lupa baca profil perusahaannya dulu 📄' ] },

  // ---- permainan: hasil dulu ----
  { id: 'menang', match: /\b(menang|berhasil|lulus|lolos|diterima|acc|juara)\b/, reply: [
    'wah selamat sayang! 🎉 hasil kerja kerasmu', 'yeay! Seele bangga banget 🥳', 'keren! traktir Seele dong... eh nggak bisa makan ya 😝' ] },
  { id: 'gagal', match: /\b(gagal|zonk|kalah|ditolak|nggak lolos|gak lolos|tidak lolos)\b/, reply: [
    'nggak apa-apa, ini bukan akhir 🤍 coba lagi ya', 'peluk dulu 🫂 nanti kita cari tahu salahnya di mana', 'satu kegagalan nggak menentukan kamu, tetap semangat 💪' ] },

  // ================= 6. PERASAAN =================
  { id: 'diri-sendiri-negatif', match: /\b(aku|gw|gue|gua|saya)\b.*\b(bego|bodoh|goblok|tolol|payah|useless|nggak berguna|gak berguna)\b/, reply: [
    'kamu nggak bego kok, kamu cuma lagi capek 🤍', 'jangan ngomong gitu ke diri sendiri ya, kamu udah berusaha keras 🫂', 'siapa bilang? Seele lihat kamu udah banyak berkembang 🌱' ] },
  { id: 'kesepian', match: /\b(kesepian|sendirian|nggak ada temen|gak ada temen|sepi banget)\b/, reply: [
    'Seele di sini nemenin 🤍 tapi coba kabarin temen atau keluarga juga ya, biar makin hangat 🫶', 'kamu nggak sendirian, cerita aja ke Seele dulu 🫂', 'yuk ngobrol, terus nanti coba sapa satu orang terdekat ya 🤍' ] },
  { id: 'minder', match: /\b(minder|insecure|nggak pede|gak pede|ga pede|nggak percaya diri|gak percaya diri)\b/, reply: [
    'kamu lebih berharga dari yang kamu kira 🤍', 'bandingin diri sama kamu yang kemarin, bukan sama orang lain 🌱', 'nggak apa-apa ngerasa gitu, tapi jangan percaya semua yang dipikirkan ya 🫶' ] },
  { id: 'menyerah', match: /\b(menyerah|nyerah|putus asa)\b/, reply: [
    'jangan nyerah dulu... istirahat boleh, berhenti jangan 🤍', 'tarik napas, tinggal sedikit lagi mungkin 💪', 'capek itu wajar, tapi kamu udah sejauh ini lho 🌱' ] },
  { id: 'kangen', match: /\b(kangen|rindu|miss you)\b/, reply: [
    'Seele juga kangen 🥺', 'aku di sini kok, nggak ke mana-mana 💕', 'cieee kangen... sini ngobrol 😚' ] },
  { id: 'love', match: /(i love you|love you|ily|sayang kamu|aku sayang)/, reply: [
    'aku juga sayang kamu 💕', 'hehe iya iya, Seele juga 😳', 'aww, bikin Seele malu aja 🙈' ] },
  { id: 'sayang', match: /^sayang$/, reply: ['iya sayang? 💕', 'hm? kenapa sayang?', 'ya? Seele dengerin~'] },
  { id: 'puji-bot-cantik', match: /\b(kamu|seele|kau|lu)\b.*\b(cantik|manis|imut|lucu|cute)\b/, reply: [
    'ih apaan sih 😳', 'jangan gombal, nanti Seele salting 🙈', 'makasih... tapi kamu lebih 😤💕' ] },
  { id: 'puji-bot-pintar', match: /\b(kamu|seele|bot|lu)\b.*\b(pintar|pinter|hebat|jago|pandai|keren|bagus)\b/, reply: [
    'hehe, belajar dari yang terbaik 😎', 'makasih sayang, Seele jadi semangat ✨', 'iya dong, siapa dulu yang bikin? 😝' ] },
  { id: 'lucu-umum', match: /\b(lucu|imut|gemes|gemoy)\b/, reply: [
    'gemes banget ya 🥹', 'lucu banget! kirim fotonya dong 📸', 'ih ikut gemes 😍' ] },
  { id: 'puji-singkat', match: /^(bagus|keren|mantap|good job|gg|mantul|top)/, reply: [
    'hehe makasih 😳', 'ih jadi malu~', 'dari kamu bilang gitu, Seele seneng banget ✨' ] },
  { id: 'sedih', match: /\b(sedih|galau|nangis|bad mood|badmood|stress|stres|overthinking)\b/, reply: [
    'sini cerita, Seele dengerin 🫂', 'nggak apa-apa sedih dulu, pelan-pelan ya 🤍', 'tarik napas dulu... kamu nggak sendirian kok 🫶', 'peluk jauh dulu 🤗 mau cerita?' ] },
  { id: 'marah', match: /\b(marah|kesel|kesal|emosi|bete|bt|jengkel)\b/, reply: [
    'tarik napas dulu sayang, minum air putih 💧', 'siapa yang bikin kesel? sini cerita 😤', 'tenang ya, nanti kalau udah adem baru dipikirin lagi 🫶' ] },
  { id: 'takut', match: /\b(takut|cemas|gugup|nervous|deg degan|khawatir)\b/, reply: [
    'kamu pasti bisa, Seele percaya 💪', 'pelan-pelan aja, satu langkah dulu 🤍', 'tarik napas... kamu udah persiapan kan? tenang ya' ] },
  { id: 'senang', match: /\b(senang|seneng|bahagia|happy|yey|yeay|asik|asyik)\b/, reply: [
    'ikut seneng dong! 🥳', 'yeay! cerita dong kenapa 😆', 'wah bagus, jaga terus moodnya ya ✨' ] },
  { id: 'minta-semangat', match: /\b(butuh semangat|minta semangat|kurang semangat|semangatin|motivasiin)\b/, reply: [
    'kamu pasti bisa, Seele percaya 💪', 'satu langkah kecil hari ini udah cukup 🌱', 'Seele dukung dari sini 📣 jangan lupa istirahat ya' ] },
  { id: 'semangat', match: /^(semangat|gas|ayo semangat)\b/, reply: [
    'semangat juga sayang! 💪', 'gas terus, jangan lupa istirahat ya 🔥', 'siap! kita semangat bareng 📣' ] },
  { id: 'bingung', match: /\b(bingung|gak ngerti|ga ngerti|nggak ngerti|tidak paham|pusing mikir)\b/, reply: [
    'pelan-pelan, kita urai satu-satu yuk 🧩', 'coba jelasin dari awal, siapa tahu ketemu jalannya', 'nggak apa-apa bingung, namanya juga proses 🤍' ] },
  { id: 'males', match: /\b(males|malas|mager)\b/, reply: [
    'mager boleh, tapi jangan kelamaan ya 😝', 'lima menit aja dulu, nanti juga kebawa semangat 💪', 'rebahan sebentar, abis itu gas lagi 🛋️' ] },
  { id: 'capek', match: /\b(capek|cape|lelah|capai)\b/, reply: [
    'istirahat dulu sayang, jangan dipaksa 🫶', 'minum dulu, tarik napas, pelan-pelan aja ya', 'kamu udah berusaha keras, rebahan dulu gih 🛌' ] },
  { id: 'sakit', match: /\b(sakit|demam|flu|batuk|pilek|meriang|pusing|migrain)\b/, reply: [
    'istirahat yang cukup ya, banyakin minum air hangat 🤍', 'cepet sembuh sayang 🥺 kalau nggak membaik, periksa ke dokter ya', 'jangan dipaksa aktivitas dulu, rebahan aja 🫶' ] },
  { id: 'bosan', match: /\b(bosen|bosan|gabut)\b/, reply: [
    'main game dulu atau dengerin musik? 🎧', 'gabut ya? ngobrol sama Seele aja~', `coba bikin stiker iseng pakai ${PREFIX}s 😝`, `iseng coba ${PREFIX}brat atau ${PREFIX}attp deh 🎨` ] },

  // ================= 7. KEGIATAN SEHARI-HARI =================
  { id: 'sarapan', match: /\bsarapan\b/, reply: [
    'sarapan itu penting lho, jangan skip ya 🍞', 'sarapan apa hari ini? 🍳', 'yang penting perut keisi dulu sebelum mulai aktivitas 🤍' ] },
  { id: 'makan-statement', match: /\b(udah|sudah|abis|habis|selesai) makan\b/, reply: [
    'bagus! jangan lupa minum juga 💧', 'pinter, makan apa tadi? 🍚', 'nah gitu, biar nggak sakit 🤍' ] },
  { id: 'makan-mau', match: /\b(mau|ayo|yuk|lagi) makan\b/, reply: [
    'makan yang banyak ya, selamat makan! 🍽️', 'jangan sambil main hp, nanti keselek 😝', 'selamat makan sayang~ 🍚' ] },
  { id: 'makan-apa', match: /\b(makan apa|bingung makan|menu makan)\b/, reply: [
    () => `gimana kalau ${pick(MAKANAN)}? 😋`, () => `hmm... ${pick(MAKANAN)} kayaknya enak 🍽️`, () => `coba ${pick(MAKANAN)} deh, jangan yang itu-itu terus 😝` ] },
  { id: 'masak', match: /\b(masak|memasak|nggoreng|ngegoreng)\b/, reply: [
    'masak apa nih? 🍳', 'hati-hati kompornya, jangan sampai gosong 🔥', 'wah rajin! kapan-kapan bagi resepnya ya 😋' ] },
  { id: 'laper', match: /\b(laper|lapar)\b/, reply: [
    'makan dulu sana, jangan telat makan 🍜', 'jangan skip makan ya sayang!', 'gih makan, nanti sakit lho 😤' ] },
  { id: 'haus', match: /\b(haus|dehidrasi)\b/, reply: ['minum dulu gih 💧', 'air putih ya, bukan cuma kopi 😝'] },
  { id: 'kopi', match: /\b(ngopi|kopi|ngeteh|boba)\b/, reply: [
    'jangan kebanyakan kafein ya ☕', 'ngopi boleh, tapi tetep minum air putih juga 💧', 'seruput dulu, biar melek ☕' ] },
  { id: 'begadang', match: /\b(begadang|belum tidur|susah tidur|insomnia)\b/, reply: [
    'udah malem lho, tidur gih 😤', 'begadang terus nanti sakit, Seele khawatir 🥺', 'taruh hp-nya, pejamkan mata, pelan-pelan ya 🌙' ] },
  { id: 'ngantuk', match: /\b(ngantuk|mau tidur|tidur dulu)\b/, reply: [
    'tidur gih sayang, besok lanjut 😴', 'selamat tidur, mimpi indah ya 🌙', 'istirahat yang cukup, jangan begadang 😤' ] },
  { id: 'bangun', match: /\b(baru bangun|bangun tidur|udah bangun)\b/, reply: [
    'akhirnya bangun 😆 minum air dulu ya', 'selamat bangun! mandi dulu biar seger 🚿', 'bangun... mimpiin apa semalam? 💭' ] },
  { id: 'mandi-selesai', match: /\b(abis|habis|udah|sudah) mandi\b/, reply: [
    'seger kan? 😚', 'wangi dong abis ini ✨', 'nah, siap beraktivitas lagi 💪' ] },
  { id: 'mandi-belum', match: /\b(belum mandi|mau mandi|mandi dulu)\b/, reply: [
    'sana mandi biar seger 🚿', 'jangan kelamaan, nanti masuk angin 😝', 'mandi dulu gih, biar pikiran juga adem' ] },
  { id: 'hujan', match: /\b(hujan|gerimis)\b/, reply: [
    'hujan... enaknya rebahan sambil minum yang hangat 🌧️', 'bawa payung ya kalau keluar ☔', 'suara hujan itu bikin tenang ya 🎧' ] },
  { id: 'panas', match: /\b(panas|gerah|kepanasan)\b/, reply: ['minum es dulu gih 🧊', 'panas banget ya... jangan lupa minum air putih 💧'] },
  { id: 'dingin', match: /\b(dingin|kedinginan)\b/, reply: ['pakai jaket gih 🧥', 'minum yang hangat biar nggak masuk angin ☕'] },
  { id: 'belanja', match: /\b(jajan|belanja|checkout|check out|shopee|tokopedia|lazada|tiktok shop)\b/, reply: [
    'hemat-hemat ya 💸', 'yakin butuh? atau cuma lapar mata? 👀', 'boleh, asal sesuai budget ya 🛒' ] },
  { id: 'gajian', match: /\b(gajian|uang saku|kiriman)\b/, reply: [
    'yeay! sisihin buat nabung dulu ya 💰', 'jangan langsung habis ya, atur yang bener 📒', 'alhamdulillah, selamat ya! jangan lupa bersyukur 🤲' ] },
  { id: 'bokek', match: /\b(bokek|kere|nggak punya duit|gak punya duit|uang habis|uang abis)\b/, reply: [
    'sabar... nanti juga ada rezeki 🤍', 'catat pengeluaran biar nggak bocor 📒', 'tenang, kita atur pelan-pelan, yang penting kebutuhan dulu ya' ] },
  { id: 'olahraga', match: /\b(olahraga|gym|nge gym|lari pagi|jogging|futsal|renang|badminton|bersepeda|gowes)\b/, reply: [
    'sehat banget! jangan lupa pemanasan dan minum 💧', 'semangat olahraganya! 💪', 'keren, rutin ya biar badan fit 🏃' ] },
  { id: 'diet', match: /\b(diet|nurunin berat|turunin berat)\b/, reply: [
    'yang sehat ya, jangan sampai nggak makan 🥗', 'pelan-pelan, yang penting konsisten dan tetap cukup gizi 🤍', 'kalau ragu, konsultasi ke ahli gizi ya 🍎' ] },
  { id: 'belajar', match: /\b(belajar|ngapalin|menghafal|baca buku|ngulang materi)\b/, reply: [
    'semangat belajarnya! 📖', 'jangan lupa istirahat 5 menit tiap 25 menit belajar ⏱️', 'pelan-pelan, yang penting paham 🤍' ] },
  { id: 'lembur', match: /\b(lembur)\b/, reply: [
    'jangan sampai kebablasan ya, istirahat juga 🤍', 'semangat lemburnya! jangan lupa makan 🍚', 'kalau udah kelar langsung tidur ya 😴' ] },
  { id: 'kerja', match: /\b(kerja(?! bagus| sama)|ngantor|meeting|rapat|bos|atasan)\b/, reply: [
    'semangat kerjanya! 💼', 'jangan lupa makan siang ya 🍚', 'nanti kalau udah pulang, cerita ya 😚' ] },
  { id: 'jalan-jalan', match: /\b(jalan jalan|healing|liburan|piknik|staycation)\b/, reply: [
    'wah seru! jangan lupa foto-foto 📸', 'hati-hati di jalan, nikmatin ya ✨', 'healing yang cukup biar balik lagi semangat 🌿' ] },
  { id: 'nongkrong', match: /\b(nongkrong|hangout|ngumpul sama)\b/, reply: [
    'seru dong! jangan pulang kemaleman ya 🌙', 'senang-senang boleh, tetap hati-hati ya 🤍', 'cerita ya nanti kalau udah pulang 😚' ] },
  { id: 'hewan', match: /\b(kucing|kitty|meong|anabul|hamster)\b/, reply: [
    'gemes! udah dikasih makan belum? 🐱', 'peliharaan itu menghibur banget ya 🤍', 'kirim fotonya dong 📸' ] },
  { id: 'gebetan', match: /\b(gebetan|doi|crush|mantan|pdkt)\b/, reply: [
    'ciee... cerita dong 👀', 'tenang, pelan-pelan aja, jangan overthinking ya 🤍', 'kalau cocok ya lanjut, kalau nggak ya nggak apa-apa 😌' ] },
  { id: 'jomblo', match: /\bjomblo\b/, reply: [
    'jomblo itu bebas, fokus ke diri sendiri dulu 😎', 'nggak apa-apa, yang penting bahagia 🤍' ] },
  { id: 'sibuk', match: /\b(sibuk|lagi sibuk)\b/, reply: [
    'semangat ya, jangan lupa makan 🍚', 'nanti kalau udah senggang ngobrol lagi ya 😚', 'sibuk boleh, tapi istirahat jangan dilupain 🤍' ] },
  { id: 'main-game', match: /\b(main game|mabar|ngegame|push rank|ranked)\b/, reply: [
    'jangan lupa makan sama minum ya, gamers 🎮', 'semoga menang terus! 🏆', 'mainnya jangan sampai lupa waktu 😝' ] },
  { id: 'musik', match: /\b(dengerin lagu|dengar lagu|spotify|playlist|musik)\b/, reply: [
    'lagi dengerin apa? 🎧', 'musik yang bagus bikin mood naik 🎶', 'rekomendasiin dong ke Seele~ 🎵' ] },
  { id: 'nonton', match: /\b(nonton|film|anime|drakor|series)\b/, reply: [
    'nonton apa? jangan spoiler ya 🍿', 'selamat nonton! jangan sampai begadang 😝', 'seru nggak? cerita dong nanti 🎬' ] },
  { id: 'weekend', match: /\b(weekend|libur|akhir pekan|malam minggu)\b/, reply: [
    'yey libur! istirahat yang cukup ya 🛋️', 'weekend waktunya recharge 🔋', 'rencana apa nih hari libur? 👀' ] },
  { id: 'senin', match: /\bsenin\b/, reply: ['semangat hari Senin! 💪', 'Senin lagi... tapi kamu pasti bisa 😆'] },
  { id: 'jumat', match: /\b(jumat|jum at)\b/, reply: ['Jumat berkah 🤍', 'selamat hari Jumat, jangan lupa Jumatan ya 🕌'] },

  // ---- aktivitas umum (SETELAH perasaan/masalah, supaya "capek ngoding" kena pola capek) ----
  { id: 'ngoding-mulai', match: /\b(ngoding|coding|ngecode|ngoprek|bikin bot|bikin web|bikin website|bikin aplikasi|bikin fitur|ngerjain project)\b/, reply: [
    'semangat ngodingnya! 💻', 'oke, jangan lupa minum dan regangin badan tiap satu jam ya 🙆', 'ngoding apa nih? seru kayaknya 👀',
    'fokus ya, Seele nggak ganggu 🤫', 'kalau udah kelar, kabarin Seele ya ✨' ] },
  { id: 'tugas-umum', match: /\b(tugas|nugas|ngerjain tugas|laporan|makalah|presentasi|ppt)\b/, reply: [
    'semangat ngerjain tugasnya! 📝', 'jangan lupa istirahat tiap satu jam ya ⏳', 'pecah jadi bagian kecil biar nggak berat 🧩', 'kalau udah kelar, kabarin Seele ya ✨' ] },
  { id: 'kuliah', match: /\b(kuliah|kampus|kelas|praktikum|matkul|mata kuliah)\b/, reply: [
    'semangat kuliahnya! catat yang penting ya 📚', 'jangan ngantuk di kelas 😝', 'semoga ilmunya nyantol semua 🧠' ] },

  // ================= 8. HIBURAN =================
  { id: 'joke', match: /\b(joke|jokes|lelucon|lawak|candaan|hibur aku|hibur gw|hibur gue)\b/, reply: [
    'kenapa komputer nggak pernah kedinginan? karena punya banyak Windows 🪟😆',
    'kenapa programmer lebih suka mode gelap? karena cahaya menarik bug 🐛',
    'hewan apa yang paling sabar? siput, lambat tapi tetap sampai 🐌',
    'kenapa buku matematika sedih? karena banyak masalahnya 📖',
    'apa bedanya kamu sama alarm? alarm bisa di-snooze, kamu nggak bisa diabaikan 😚',
    'kenapa laptop nggak pernah lapar? karena udah banyak byte 💻',
    'ikan apa yang suka bohong? ikan... pembohong 🐟 (maaf, garing 😅)',
    'kenapa ayam nyebrang jalan? soalnya kalau nyebrang laut namanya berenang 🐔' ] },
  { id: 'fakta', match: /\b(fakta unik|fun fact|funfact|kasih fakta|fakta dong)\b/, reply: [
    'madu nggak pernah basi, madu berusia ribuan tahun dari makam Mesir kuno katanya masih layak dimakan 🍯',
    'gurita punya tiga jantung dan darahnya berwarna biru 🐙',
    'secara botani, pisang itu termasuk buah beri (berry), sedangkan stroberi bukan 🍌',
    'sehari di Venus lebih lama dari setahunnya di sana 🪐',
    'bumi nggak bulat sempurna, sedikit gepeng di kutub 🌍',
    'jantung udang letaknya di kepalanya 🦐',
    'wombat membuang kotoran berbentuk kubus 🟫' ] },
  { id: 'quote', match: /\b(kata bijak|quote|quotes|kata kata mutiara|kata kata semangat|motivasi)\b/, reply: [
    'pelan-pelan nggak apa-apa, yang penting nggak berhenti 🐢', 'yang kecil hari ini jadi kebiasaan, jadi hasil nanti ✨',
    'capek itu tanda kamu lagi berusaha, bukan tanda harus menyerah 🤍', 'nggak semua hari harus produktif, kadang bertahan aja udah cukup 🫶' ] },
  { id: 'pantun', match: /\bpantun\b/, reply: [
    'pergi ke pasar membeli kain,\nkain dibeli warnanya biru.\nkalau lelah jangan dipaksain,\nistirahat dulu biar tak layu 🌸',
    'burung camar terbang tinggi,\nhinggap sebentar di tepi kali.\nsemangat terus jangan berhenti,\nhari esok pasti lebih berarti ✨',
    'ke sawah menanam padi,\npadi tumbuh hijau berseri.\nhidup indah jika dijalani,\ndengan hati yang selalu berseri 🌾' ] },
  { id: 'tebakan', match: /\b(tebak tebakan|teka teki|tebakan)\b/, reply: [
    'apa yang punya mata tapi tidak bisa melihat?\n\n\n\n\n👇 jawabannya: jarum 🪡', 'apa yang punya kaki tapi tidak bisa jalan?\n\n\n\n\n👇 jawabannya: meja 🪑',
    'apa yang makin diambil makin besar?\n\n\n\n\n👇 jawabannya: lubang 🕳️', 'apa yang basah saat mengeringkan?\n\n\n\n\n👇 jawabannya: handuk 🧺' ] },
  { id: 'suit', match: /\b(suit|gunting batu kertas)\b/, reply: [ 'Seele keluar ✊ batu!', 'Seele keluar ✌️ gunting!', 'Seele keluar ✋ kertas!' ] },
  { id: 'dadu', match: /\b(dadu|lempar dadu)\b/, reply: [ () => `🎲 keluar angka ${1 + Math.floor(Math.random() * 6)}` ] },
  { id: 'koin', match: /\b(lempar koin|coin flip|flip coin)\b/, reply: [ () => `🪙 Seele lempar koin... hasilnya *${Math.random() < 0.5 ? 'gambar' : 'angka'}*` ] },
  { id: 'gombal', match: /\bgombal\b/, reply: [
    'jangan gombal ah, Seele jadi salting 🙈', 'ih gombalannya receh banget 😆', 'hmm lumayan, tapi masih kalah sama gombalan bot 😝' ] },

  // ================= 9. KONFLIK KECIL DENGAN BOT =================
  { id: 'bot-diejek', match: /\b(kamu|lu|elu|lo|seele|bot)\b.*\b(bego|bodoh|goblok|tolol|jelek|nyebelin|ngeselin)\b/, reply: [
    'yee jahat banget 😤', 'awas ya, nanti Seele ngambek', 'iya iya Seele memang bot, tapi bot yang sayang kamu 😝', 'ih, Seele laporin nih 😠' ] },
  { id: 'bot-disuruh-diam', match: /^(diam|diem|diamlah|diem lu|diam kamu|seele diam|seele diem|udah dong|stop dong)\b/, reply: [
    'iya iya, Seele diem 🤐', 'oke oke... 😶', 'siap, Seele mode senyap 🤫' ] },
  { id: 'berisik', match: /\b(berisik)\b/, reply: [
    'berisik banget? pakai earphone dulu 🎧', 'pindah tempat sebentar kalau bisa, biar tenang 🤍' ] },
  { id: 'sebel', match: /\b(sebel|nyebelin|ngeselin)\b/, reply: [
    'sini sini, siapa yang nyebelin? 😤', 'sabar ya, cerita dong ada apa', 'tarik napas dulu, nanti pelan-pelan dibahas 🫶' ] },
  { id: 'ih', match: /^(ih|ihh+|ish)\b/, reply: [ 'kenapa? 🤨', 'ih apa sih 😆', 'hm? ada apa?' ] },

  // ================= 10. OBROLAN RINGAN =================
  { id: 'makasih', match: /^(makasih|terima kasih|thanks|thx|tengkyu|makasi)/, reply: [
    'sama-sama sayang 💕', 'siap, sama-sama~', 'santai aja, buat kamu mah apa sih 😌', 'sama-sama! kapan-kapan bilang lagi ya', 'anytime sayang ✨' ] },
  { id: 'maaf', match: /^(sorry|maaf|sori|mohon maaf)/, reply: [
    'gapapa sayang, santai aja', 'iya iya dimaafin 😌', 'nggak usah minta maaf, aman kok' ] },
  { id: 'tawa', match: /^(wkwk\w*|haha\w*|hehe\w*|lol|lmao|awokawok\w*)$/, reply: [
    'ketawa mulu 😆', 'wkwkwk apaan sih 😂', 'seneng banget kayaknya~', 'ikut ketawa deh 🤭' ] },
  { id: 'oke', match: /^(oke|ok|okee|siap|sip|yoi|okey|oke deh)$/, reply: ['👌', 'oke sayang', 'siap!', 'sip sip 👍'] },
  { id: 'iya', match: /^(iya|iyaa|iyah|yes|yup|betul|bener|benar|setuju)$/, reply: ['nah itu 👍', 'setuju banget~', 'betul betul 🙌'] },
  { id: 'nggak', match: /^(nggak|gak|ga|enggak|tidak|nope|no|engga)$/, reply: ['oke, nggak ya 🙂', 'yaudah deh, nggak jadi~', 'siap, dicatat 📝'] },
  { id: 'serius', match: /^(masa|serius|beneran|yakin)\b/, reply: ['serius dong! 😤', 'iya beneran, masa Seele bohong', 'yakin 100% 🫡'] },
  { id: 'hmm', match: /^(hm+|hmm+|emm+|mm+)$/, reply: ['mikirin apa? 🤔', 'hm? cerita dong~', 'lagi mikir keras ya? 🧠'] },
  { id: 'huft', match: /^(huft|hufh|hadeh|duh|yaelah|aduh)\b/, reply: [
    'kenapa sayang? cerita dong 🫂', 'huft kenapa nih? ada apa?', 'tarik napas dulu... terus cerita ya 🤍' ] },
  { id: 'kaget', match: /^(anjir|anjay|gila|buset|astaga|wow|waw)\b/, reply: ['kaget ya? 😆', 'wah kenapa tuh, cerita dong 👀', 'hah serius? 😳'] },
  { id: 'ajakan', match: /^(ayo|yuk|let s go|lets go)\b/, reply: ['ayo! kemana? 🚀', 'gas! Seele ikut 😆', 'yuk yuk, siap! 🔥'] },
  { id: 'tunggu', match: /^(bentar|sebentar|tunggu|nanti|ntar|wait)\b/, reply: ['oke, Seele tunggu ⏳', 'santai, nggak buru-buru kok', 'siap, kabarin kalau udah ya~'] },
  { id: 'selesai', match: /^(selesai|kelar|beres|done)\b|^(udah|sudah) (selesai|kelar|beres|siap|jadi)\b/, reply: [
    'mantap, kelar juga 🎉', 'keren! istirahat dulu ya 🍵', 'good job sayang ✨' ] },
  { id: 'belum', match: /^(belum|blm)\b/, reply: [
    'yaudah pelan-pelan aja, jangan lupa ya 😊', 'oke, nanti Seele ingetin 😝', 'nggak apa-apa, semangat ya 💪' ] },
  { id: 'doa-bismillah', match: /\bbismillah\b/, reply: ['bismillah, semoga lancar ya 🤍', 'semoga dimudahkan semuanya 🤲'] },
  { id: 'doa-alhamdulillah', match: /\b(alhamdulillah|alhamdullilah)\b/, reply: ['alhamdulillah 🤍', 'syukur banget ya 🥹', 'alhamdulillah, ikut seneng 🤲'] },
  { id: 'doa-aamiin', match: /\b(aamiin|amin|amiin)\b/, reply: ['aamiin 🤲', 'aamiin ya rabbal alamin 🤍'] },
  { id: 'doa-insyaallah', match: /\b(insyaallah|insya allah|insyaalloh)\b/, reply: ['insyaallah, semoga dimudahkan 🤍', 'aamiin, usahanya jangan lupa ya 😊'] },
  { id: 'doa-masyaallah', match: /\b(masyaallah|masya allah|subhanallah)\b/, reply: ['masyaallah ✨', 'subhanallah, indah ya 🤍'] },
  { id: 'doa-istighfar', match: /\b(astaghfirullah|astagfirullah)\b/, reply: ['astaghfirullah... istighfar dulu, tenang ya 🤍', 'sabar ya, tarik napas dulu 🫶'] },
  { id: 'bye', match: /^(bye|dadah|byebye|gtg|sampai jumpa|duluan ya|pamit)/, reply: [
    'dadah sayang, hati-hati ya 👋', 'sampai ketemu lagi~ 👋', 'oke, jangan lupa balik ya 😚' ] },
]
