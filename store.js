/* =========================================================
   DOMOREFUN DATA STORE
   Direct port of TE5006_Kelompok1_Domorefun.c persistence layer
   (akun.txt, wahana.txt, restoran.txt, tiket.txt,
    laporan.txt, reservasi.txt, favorit.txt) -> localStorage
   ========================================================= */

export const STORAGE_KEYS = {
  akun: 'domorefun_akun_v1',
  wahana: 'domorefun_wahana_v1',
  restoran: 'domorefun_restoran_v1',
  tiket: 'domorefun_tiket_v1',
  laporan: 'domorefun_laporan_v1',
  reservasi: 'domorefun_reservasi_v1',
  favorit: 'domorefun_favorit_v1',
  session: 'domorefun_session_v1',
  counter: 'domorefun_counter_v1',
};

export const HARGA_TIKET_DOFUN = 50000;
export const ADMIN_CREDENTIAL = { username: 'admin', password: 'admin123' };

export const IMAGE_MAP = {
  'Ombak Banyu': 'assets/ombak-banyu.jpg',
  'Kora Kora': 'assets/kora-kora.svg',
  'Rumah Hantu': 'assets/rumah-hantu.svg',
  'Roller Coaster': 'assets/roller-coaster.jpg',
};

export const WAHANA_DESC = {
  'Ombak Banyu': 'Wahana air seru dengan percikan ombak segar untuk keluarga dan sahabat.',
  'Kora Kora': 'Kapal bajak laut ayun ikonik yang menguji adrenalin hingga puncak langit.',
  'Rumah Hantu': 'Petualangan misteri seru bertema rumah tua dengan efek cahaya dramatis.',
  'Roller Coaster': 'Lintasan cepat berkecepatan tinggi dengan tikungan tajam dan panorama langit.',
};

// Exact seed data from inisialisasiData() in TE5006_Kelompok1_Domorefun.c
export const DEFAULT_WAHANA = [
  { nama: 'Ombak Banyu', status: 'Buka', antrean: 10, estimasiMenit: 20, hargaTiket: 10000, jumlahFavorit: 0 },
  { nama: 'Kora Kora', status: 'Buka', antrean: 8, estimasiMenit: 15, hargaTiket: 10000, jumlahFavorit: 0 },
  { nama: 'Rumah Hantu', status: 'Buka', antrean: 5, estimasiMenit: 10, hargaTiket: 10000, jumlahFavorit: 0 },
  { nama: 'Roller Coaster', status: 'Buka', antrean: 12, estimasiMenit: 25, hargaTiket: 10000, jumlahFavorit: 0 },
];

export const DEFAULT_RESTORAN = [
  { nama: 'Dofun Resto', jadwal: '10:00-20:00', jumlahMeja: 20 },
  { nama: 'Snack Corner', jadwal: '09:00-18:00', jumlahMeja: 12 },
];

export function tanggalHariIni() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatRupiah(nominal) {
  const num = Number(nominal) || 0;
  return 'Rp ' + num.toLocaleString('id-ID');
}

export function formatRupiahPendek(nominal) {
  const num = Number(nominal) || 0;
  if (num >= 1000000) {
    const val = (num / 1000000).toFixed(num % 1000000 === 0 ? 0 : 1).replace('.', ',');
    return `Rp ${val}jt`;
  }
  if (num >= 1000) {
    return `Rp ${Math.round(num / 1000)}rb`;
  }
  return formatRupiah(num);
}

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return structuredClone(fallback);
    const parsed = JSON.parse(raw);
    return parsed ?? structuredClone(fallback);
  } catch {
    return structuredClone(fallback);
  }
}

function writeJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function inisialisasiData() {
  if (!localStorage.getItem(STORAGE_KEYS.akun)) writeJSON(STORAGE_KEYS.akun, []);
  if (!localStorage.getItem(STORAGE_KEYS.wahana)) writeJSON(STORAGE_KEYS.wahana, DEFAULT_WAHANA);
  if (!localStorage.getItem(STORAGE_KEYS.restoran)) writeJSON(STORAGE_KEYS.restoran, DEFAULT_RESTORAN);
  if (!localStorage.getItem(STORAGE_KEYS.tiket)) writeJSON(STORAGE_KEYS.tiket, []);
  if (!localStorage.getItem(STORAGE_KEYS.laporan)) writeJSON(STORAGE_KEYS.laporan, []);
  if (!localStorage.getItem(STORAGE_KEYS.reservasi)) writeJSON(STORAGE_KEYS.reservasi, []);
  if (!localStorage.getItem(STORAGE_KEYS.favorit)) writeJSON(STORAGE_KEYS.favorit, []);
  if (!localStorage.getItem(STORAGE_KEYS.counter)) writeJSON(STORAGE_KEYS.counter, { tiketSeq: 0 });
}

export function getAkunList() {
  return readJSON(STORAGE_KEYS.akun, []);
}

export function getWahanaList() {
  return readJSON(STORAGE_KEYS.wahana, DEFAULT_WAHANA);
}

export function saveWahanaList(list) {
  writeJSON(STORAGE_KEYS.wahana, list);
}

export function getRestoranList() {
  return readJSON(STORAGE_KEYS.restoran, DEFAULT_RESTORAN);
}

export function saveRestoranList(list) {
  writeJSON(STORAGE_KEYS.restoran, list);
}

export function getTiketList() {
  return readJSON(STORAGE_KEYS.tiket, []);
}

export function saveTiketList(list) {
  writeJSON(STORAGE_KEYS.tiket, list);
}

export function getLaporanList() {
  return readJSON(STORAGE_KEYS.laporan, []);
}

export function saveLaporanList(list) {
  writeJSON(STORAGE_KEYS.laporan, list);
}

export function getReservasiList() {
  return readJSON(STORAGE_KEYS.reservasi, []);
}

export function saveReservasiList(list) {
  writeJSON(STORAGE_KEYS.reservasi, list);
}

export function getFavoritList() {
  return readJSON(STORAGE_KEYS.favorit, []);
}

export function saveFavoritList(list) {
  writeJSON(STORAGE_KEYS.favorit, list);
}

export function getSession() {
  return readJSON(STORAGE_KEYS.session, null);
}

export function setSession(session) {
  if (!session) {
    localStorage.removeItem(STORAGE_KEYS.session);
  } else {
    writeJSON(STORAGE_KEYS.session, session);
  }
}

/* ---------- Auth ---------- */
export function cariAkun(username) {
  const target = (username || '').trim().toLowerCase();
  return getAkunList().find((a) => a.username.toLowerCase() === target) || null;
}

export function registrasiPengunjung({ namaLengkap, username, password }) {
  const nama = (namaLengkap || '').trim();
  const user = (username || '').trim();
  const pass = password || '';

  if (!nama || !user || !pass) {
    return { ok: false, message: 'Data registrasi belum lengkap.' };
  }
  if (user.toLowerCase() === ADMIN_CREDENTIAL.username) {
    return { ok: false, message: 'Username sudah digunakan.' };
  }
  if (cariAkun(user)) {
    return { ok: false, message: 'Username sudah digunakan.' };
  }
  const list = getAkunList();
  const akun = { namaLengkap: nama, username: user, password: pass };
  list.push(akun);
  writeJSON(STORAGE_KEYS.akun, list);
  return { ok: true, akun, message: 'Registrasi berhasil.' };
}

/* ---------- Wahana ---------- */
export function cariWahanaByNama(nama) {
  const target = (nama || '').trim().toLowerCase();
  return getWahanaList().find((w) => w.nama.toLowerCase() === target) || null;
}

export function urutkanWahanaFavorit(list = getWahanaList()) {
  return [...list].sort((a, b) => {
    if (b.jumlahFavorit !== a.jumlahFavorit) return b.jumlahFavorit - a.jumlahFavorit;
    return a.nama.localeCompare(b.nama);
  });
}

export function perbaruiDataWahana(nama, updates) {
  const list = getWahanaList();
  const idx = list.findIndex((w) => w.nama.toLowerCase() === nama.toLowerCase());
  if (idx === -1) return { ok: false, message: 'Wahana tidak ditemukan.' };
  list[idx] = { ...list[idx], ...updates };
  saveWahanaList(list);
  return { ok: true, wahana: list[idx] };
}

export function tambahWahanaBaru(data) {
  const nama = (data.nama || '').trim();
  if (!nama) return { ok: false, message: 'Nama wahana tidak boleh kosong.' };
  if (cariWahanaByNama(nama)) return { ok: false, message: 'Wahana dengan nama tersebut sudah ada.' };
  const list = getWahanaList();
  const item = {
    nama,
    status: data.status === 'Maintenance' ? 'Maintenance' : 'Buka',
    antrean: Math.max(0, Number(data.antrean) || 0),
    estimasiMenit: Math.max(0, Number(data.estimasiMenit) || 0),
    hargaTiket: Math.max(0, Number(data.hargaTiket) || 10000),
    jumlahFavorit: 0,
  };
  list.push(item);
  saveWahanaList(list);
  return { ok: true, wahana: item };
}

export function resetOperasionalHarian() {
  const list = getWahanaList().map((w) => ({ ...w, antrean: 0, estimasiMenit: 0 }));
  saveWahanaList(list);
  return list;
}

/* ---------- Tiket ---------- */
function generateKodeTiket(prefix) {
  const counter = readJSON(STORAGE_KEYS.counter, { tiketSeq: 0 });
  const existing = getTiketList();
  const nextSeq = Math.max(counter.tiketSeq, existing.length) + 1;
  counter.tiketSeq = nextSeq;
  writeJSON(STORAGE_KEYS.counter, counter);
  const year = new Date().getFullYear();
  return `${prefix}${year}${String(nextSeq).padStart(3, '0')}`;
}

export function beliTiket({ pemilik, modeTimedEntry, namaWahana, tanggal, jamMasuk, jumlah }) {
  const qty = Math.floor(Number(jumlah));
  if (!qty || qty <= 0) {
    return { ok: false, message: 'Jumlah tiket tidak valid.' };
  }

  let jenis = 'Dofun';
  let wahana = 'Dofun Gate';
  let tgl = (tanggal || '').trim() || tanggalHariIni();
  let jam = '-';
  let hargaSatuan = HARGA_TIKET_DOFUN;
  let prefix = 'DF';

  if (modeTimedEntry) {
    const found = cariWahanaByNama(namaWahana);
    if (!found || found.status !== 'Buka') {
      return { ok: false, message: 'Wahana tidak tersedia untuk timed entry.' };
    }
    jenis = 'TimedEntry';
    wahana = found.nama;
    jam = (jamMasuk || '').trim() || '10:00';
    hargaSatuan = found.hargaTiket;
    prefix = 'TE';
  }

  const tiket = {
    kode: generateKodeTiket(prefix),
    pemilik,
    jenis,
    wahana,
    tanggal: tgl,
    jamMasuk: jam,
    jumlah: qty,
    totalBayar: qty * hargaSatuan,
    status: 'Aktif',
    createdAt: new Date().toISOString(),
  };

  const list = getTiketList();
  list.unshift(tiket);
  saveTiketList(list);

  // When buying Timed Entry, gently increment queue for realism? Keep faithful: only admin updates queue.
  return { ok: true, tiket };
}

export function cariTiketByKode(kode) {
  const target = (kode || '').trim().toUpperCase();
  return getTiketList().find((t) => t.kode.toUpperCase() === target) || null;
}

export function updateStatusTiket(kode, statusBaru) {
  const list = getTiketList();
  const idx = list.findIndex((t) => t.kode.toUpperCase() === kode.trim().toUpperCase());
  if (idx === -1) return { ok: false, message: 'Kode tiket tidak valid.' };
  list[idx].status = statusBaru;
  saveTiketList(list);
  return { ok: true, tiket: list[idx] };
}

/* ---------- Laporan Komplain / Darurat ---------- */
export function buatIdBerikutnya(list) {
  return list.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
}

export function buatLaporan({ pelapor, jenis, lokasi, isi }) {
  const loc = (lokasi || '').trim();
  const content = (isi || '').trim();
  if (jenis !== 'Komplain' && jenis !== 'Darurat') {
    return { ok: false, message: 'Pilihan jenis tidak valid.' };
  }
  if (!loc || !content) {
    return { ok: false, message: 'Data laporan belum lengkap.' };
  }
  const list = getLaporanList();
  const laporan = {
    id: buatIdBerikutnya(list),
    pelapor,
    jenis,
    lokasi: loc,
    isi: content,
    status: 'Belum ditangani',
    createdAt: new Date().toISOString(),
  };
  list.unshift(laporan);
  saveLaporanList(list);
  return { ok: true, laporan };
}

export function updateStatusLaporan(id, statusBaru) {
  const list = getLaporanList();
  const idx = list.findIndex((l) => Number(l.id) === Number(id));
  if (idx === -1) return { ok: false, message: 'Laporan tidak ditemukan.' };
  list[idx].status = statusBaru;
  saveLaporanList(list);
  return { ok: true, laporan: list[idx] };
}

/* ---------- Restoran & Reservasi ---------- */
export function hitungMejaTerpakai(namaRestoran, tanggal, jamMakan) {
  const list = getReservasiList();
  return list.filter((r) => {
    if (r.status === 'Dibatalkan' || r.status === 'Selesai') return false;
    if (r.namaRestoran.toLowerCase() !== namaRestoran.toLowerCase()) return false;
    if (tanggal && r.tanggal !== tanggal) return false;
    if (jamMakan && r.jamMakan !== jamMakan) return false;
    return true;
  }).length;
}

export function buatReservasi({ pemilik, namaRestoran, tanggal, jamMakan, jumlahOrang }) {
  const resto = getRestoranList().find((r) => r.nama.toLowerCase() === (namaRestoran || '').toLowerCase());
  if (!resto) return { ok: false, message: 'Restoran tidak ditemukan.' };

  const qty = Math.floor(Number(jumlahOrang));
  if (!qty || qty <= 0) return { ok: false, message: 'Jumlah orang tidak valid.' };

  const tgl = (tanggal || '').trim() || tanggalHariIni();
  const jam = (jamMakan || '').trim() || '12:00';
  const terpakai = hitungMejaTerpakai(resto.nama, tgl, jam);
  const sisa = resto.jumlahMeja - terpakai;
  if (sisa <= 0) {
    return { ok: false, message: 'Meja tidak tersedia. Silakan pilih jadwal lain.' };
  }

  const list = getReservasiList();
  const reservasi = {
    id: buatIdBerikutnya(list),
    pemilik,
    namaRestoran: resto.nama,
    tanggal: tgl,
    jamMakan: jam,
    jumlahOrang: qty,
    nomorMeja: terpakai + 1,
    status: 'Dikonfirmasi',
    createdAt: new Date().toISOString(),
  };
  list.unshift(reservasi);
  saveReservasiList(list);
  return { ok: true, reservasi };
}

export function tambahRestoran({ nama, jadwal, jumlahMeja }) {
  const n = (nama || '').trim();
  const j = (jadwal || '').trim();
  const m = Math.floor(Number(jumlahMeja));
  if (!n || !j || !m || m <= 0) {
    return { ok: false, message: 'Data tempat makan belum lengkap.' };
  }
  const list = getRestoranList();
  if (list.some((r) => r.nama.toLowerCase() === n.toLowerCase())) {
    return { ok: false, message: 'Restoran dengan nama tersebut sudah ada.' };
  }
  const item = { nama: n, jadwal: j, jumlahMeja: m };
  list.push(item);
  saveRestoranList(list);
  return { ok: true, restoran: item };
}

export function ubahRestoran(namaLama, { jadwal, jumlahMeja }) {
  const list = getRestoranList();
  const idx = list.findIndex((r) => r.nama.toLowerCase() === namaLama.toLowerCase());
  if (idx === -1) return { ok: false, message: 'Restoran tidak ditemukan.' };
  const m = Math.floor(Number(jumlahMeja));
  if (!jadwal.trim() || !m || m <= 0) {
    return { ok: false, message: 'Jadwal dan jumlah meja harus valid.' };
  }
  list[idx] = { ...list[idx], jadwal: jadwal.trim(), jumlahMeja: m };
  saveRestoranList(list);
  return { ok: true, restoran: list[idx] };
}

export function updateStatusReservasi(id, statusBaru) {
  const list = getReservasiList();
  const idx = list.findIndex((r) => Number(r.id) === Number(id));
  if (idx === -1) return { ok: false, message: 'ID reservasi tidak ditemukan.' };
  list[idx].status = statusBaru;
  saveReservasiList(list);
  return { ok: true, reservasi: list[idx] };
}

/* ---------- Favorit ---------- */
export function isFavorit(pemilik, namaWahana) {
  if (!pemilik) return false;
  return getFavoritList().some(
    (f) => f.pemilik.toLowerCase() === pemilik.toLowerCase() && f.namaWahana.toLowerCase() === namaWahana.toLowerCase()
  );
}

export function toggleFavorit(pemilik, namaWahana) {
  const wahanaList = getWahanaList();
  const wIdx = wahanaList.findIndex((w) => w.nama.toLowerCase() === namaWahana.toLowerCase());
  if (wIdx === -1) return { ok: false, message: 'Wahana tidak ditemukan.' };

  const favList = getFavoritList();
  const fIdx = favList.findIndex(
    (f) => f.pemilik.toLowerCase() === pemilik.toLowerCase() && f.namaWahana.toLowerCase() === namaWahana.toLowerCase()
  );

  let added = false;
  if (fIdx !== -1) {
    favList.splice(fIdx, 1);
    wahanaList[wIdx].jumlahFavorit = Math.max(0, (wahanaList[wIdx].jumlahFavorit || 0) - 1);
    added = false;
  } else {
    favList.push({ pemilik, namaWahana: wahanaList[wIdx].nama });
    wahanaList[wIdx].jumlahFavorit = (wahanaList[wIdx].jumlahFavorit || 0) + 1;
    added = true;
  }

  saveFavoritList(favList);
  saveWahanaList(wahanaList);
  return { ok: true, added, wahana: wahanaList[wIdx] };
}

/* ---------- Pendapatan ---------- */
export function hitungPendapatanTanggal(tanggal) {
  const list = getTiketList().filter((t) => t.tanggal === tanggal);
  const total = list.reduce((sum, t) => sum + (Number(t.totalBayar) || 0), 0);
  const totalDofun = list.filter((t) => t.jenis === 'Dofun').reduce((s, t) => s + (Number(t.totalBayar) || 0), 0);
  const totalTimed = list.filter((t) => t.jenis === 'TimedEntry').reduce((s, t) => s + (Number(t.totalBayar) || 0), 0);
  return {
    tanggal,
    total,
    transaksi: list.length,
    totalDofun,
    totalTimed,
    items: list,
  };
}

/* ---------- Seed Sample Demo Data (Optional 1-click for reviewers) ---------- */
export function muatDataDemo() {
  const today = tanggalHariIni();
  const akun = getAkunList();
  if (!akun.some((a) => a.username === 'budi')) {
    akun.push({ namaLengkap: 'Budi Santoso', username: 'budi', password: '123' });
    writeJSON(STORAGE_KEYS.akun, akun);
  }
  if (!akun.some((a) => a.username === 'sinta')) {
    akun.push({ namaLengkap: 'Sinta Maharani', username: 'sinta', password: '123' });
    writeJSON(STORAGE_KEYS.akun, akun);
  }

  if (getTiketList().length === 0) {
    saveTiketList([
      { kode: 'DF2026001', pemilik: 'budi', jenis: 'Dofun', wahana: 'Dofun Gate', tanggal: today, jamMasuk: '-', jumlah: 2, totalBayar: 100000, status: 'Aktif', createdAt: new Date().toISOString() },
      { kode: 'TE2026002', pemilik: 'budi', jenis: 'TimedEntry', wahana: 'Roller Coaster', tanggal: today, jamMasuk: '14:00', jumlah: 2, totalBayar: 20000, status: 'Aktif', createdAt: new Date().toISOString() },
      { kode: 'DF2026003', pemilik: 'sinta', jenis: 'Dofun', wahana: 'Dofun Gate', tanggal: today, jamMasuk: '-', jumlah: 3, totalBayar: 150000, status: 'Aktif', createdAt: new Date().toISOString() },
      { kode: 'TE2026004', pemilik: 'sinta', jenis: 'TimedEntry', wahana: 'Ombak Banyu', tanggal: today, jamMasuk: '11:30', jumlah: 3, totalBayar: 30000, status: 'Terpakai', createdAt: new Date().toISOString() },
    ]);
    writeJSON(STORAGE_KEYS.counter, { tiketSeq: 4 });
  }

  if (getReservasiList().length === 0) {
    saveReservasiList([
      { id: 1, pemilik: 'budi', namaRestoran: 'Dofun Resto', tanggal: today, jamMakan: '12:30', jumlahOrang: 2, nomorMeja: 1, status: 'Dikonfirmasi', createdAt: new Date().toISOString() },
      { id: 2, pemilik: 'sinta', namaRestoran: 'Snack Corner', tanggal: today, jamMakan: '15:00', jumlahOrang: 3, nomorMeja: 1, status: 'Menunggu', createdAt: new Date().toISOString() },
    ]);
  }

  if (getLaporanList().length === 0) {
    saveLaporanList([
      { id: 1, pelapor: 'budi', jenis: 'Komplain', lokasi: 'Antrean Kora Kora', isi: 'Pendingin udara di jalur tunggu terasa kurang dingin saat siang hari.', status: 'Diproses', createdAt: new Date().toISOString() },
      { id: 2, pelapor: 'sinta', jenis: 'Darurat', lokasi: 'Dekat Ombak Banyu', isi: 'Lantai jalur keluar sedikit licin akibat percikan air wahana.', status: 'Belum ditangani', createdAt: new Date().toISOString() },
    ]);
  }

  if (getFavoritList().length === 0) {
    saveFavoritList([
      { pemilik: 'budi', namaWahana: 'Roller Coaster' },
      { pemilik: 'budi', namaWahana: 'Ombak Banyu' },
      { pemilik: 'sinta', namaWahana: 'Roller Coaster' },
      { pemilik: 'sinta', namaWahana: 'Kora Kora' },
    ]);
    const wList = getWahanaList().map((w) => {
      if (w.nama === 'Roller Coaster') return { ...w, jumlahFavorit: 2 };
      if (w.nama === 'Ombak Banyu') return { ...w, jumlahFavorit: 1 };
      if (w.nama === 'Kora Kora') return { ...w, jumlahFavorit: 1 };
      return w;
    });
    saveWahanaList(wList);
  }
}
