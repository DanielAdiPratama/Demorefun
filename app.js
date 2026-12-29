import {
  ADMIN_CREDENTIAL,
  HARGA_TIKET_DOFUN,
  IMAGE_MAP,
  WAHANA_DESC,
  beliTiket,
  buatLaporan,
  buatReservasi,
  cariAkun,
  cariTiketByKode,
  formatRupiah,
  getFavoritList,
  getLaporanList,
  getReservasiList,
  getRestoranList,
  getSession,
  getTiketList,
  getWahanaList,
  hitungMejaTerpakai,
  hitungPendapatanTanggal,
  inisialisasiData,
  isFavorit,
  muatDataDemo,
  perbaruiDataWahana,
  registrasiPengunjung,
  resetOperasionalHarian,
  setSession,
  tambahRestoran,
  tambahWahanaBaru,
  tanggalHariIni,
  toggleFavorit,
  ubahRestoran,
  updateStatusLaporan,
  updateStatusReservasi,
  updateStatusTiket,
  urutkanWahanaFavorit,
} from './store.js';

/* ---------- INITIALIZE ---------- */
inisialisasiData();

const state = {
  session: getSession(), // { role: 'visitor'|'admin', username, namaLengkap }
  wahanaFilter: 'Semua',
  wahanaSearch: '',
  ticketMode: 'dofun', // 'dofun' | 'timed'
  selectedResto: '',
  visitorTab: 'tiket',
  adminTab: 'pendapatan',
  adminRevenueDate: tanggalHariIni(),
  adminLaporanFilter: 'Semua',
  lastValidatedKode: '',
  visitorLoginAttemptsLeft: 3,
  adminLoginAttemptsLeft: 3,
  activeAuthMode: 'login', // 'login' | 'register' | 'admin'
  confirmCallback: null,
  currentTicketCode: '',
};

/* ---------- HELPERS ---------- */
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function showToast(message, type = 'info') {
  const container = $('#toastContainer');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span class="toast-dot"></span><span>${escapeHtml(message)}</span>`;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateX(16px)';
    el.style.transition = 'all 0.2s ease';
    setTimeout(() => el.remove(), 220);
  }, 3400);
}

function openConfirm(title, message, onConfirm, confirmText = 'Ya, Lanjutkan') {
  $('#confirmTitle').textContent = title;
  $('#confirmMessage').textContent = message;
  $('#btnConfirmOk').textContent = confirmText;
  state.confirmCallback = onConfirm;
  $('#confirmModal').classList.remove('hidden');
}

function closeConfirm() {
  $('#confirmModal').classList.add('hidden');
  state.confirmCallback = null;
}

function renderQrPattern(seedStr) {
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  let html = '';
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      const isCorner = (r < 2 && c < 2) || (r < 2 && c > 4) || (r > 4 && c < 2);
      const bit = ((hash >> ((r * 7 + c) % 30)) & 1) === 1;
      const on = isCorner || ((r + c + hash) % 3 === 0) || bit;
      html += `<span class="qr-cell ${on ? 'on' : ''}"></span>`;
    }
  }
  return html;
}

function statusTagClass(status) {
  const s = (status || '').toLowerCase();
  if (s === 'aktif' || s === 'buka' || s === 'selesai' || s === 'dikonfirmasi') return 'tag-green';
  if (s === 'diproses' || s === 'maintenance' || s === 'menunggu') return 'tag-amber';
  if (s === 'belum ditangani' || s === 'dibatalkan' || s === 'nonaktif') return 'tag-red';
  if (s === 'terpakai') return 'tag-blue';
  return 'tag-dark';
}

/* ---------- AUTH MODAL ---------- */
function openAuthModal(mode = 'login') {
  state.activeAuthMode = mode;
  $('#authError').classList.add('hidden');
  $('#authHint').classList.add('hidden');

  const isAdmin = mode === 'admin';
  $('#authTabs').classList.toggle('hidden', isAdmin);
  $('#formLoginVisitor').classList.toggle('hidden', mode !== 'login');
  $('#formRegisterVisitor').classList.toggle('hidden', mode !== 'register');
  $('#formLoginAdmin').classList.toggle('hidden', mode !== 'admin');

  $$('#authTabs .mode-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.authmode === mode);
  });

  if (mode === 'login') {
    $('#authModalEyebrow').textContent = 'Pengunjung Domorefun';
    $('#authModalTitle').textContent = 'Login Pengunjung';
  } else if (mode === 'register') {
    $('#authModalEyebrow').textContent = 'Akun Baru';
    $('#authModalTitle').textContent = 'Registrasi Pengunjung';
  } else {
    $('#authModalEyebrow').textContent = 'Portal Operasional';
    $('#authModalTitle').textContent = 'Login Admin';
    $('#authHint').innerHTML = 'Kredensial admin sesuai kode C: username <strong>admin</strong> · password <strong>admin123</strong>';
    $('#authHint').classList.remove('hidden');
  }

  $('#authModal').classList.remove('hidden');
}

function closeAuthModal() {
  $('#authModal').classList.add('hidden');
}

function showAuthError(msg) {
  const el = $('#authError');
  el.textContent = msg;
  el.classList.remove('hidden');
}

function requireVisitor(actionName = 'menggunakan fitur ini') {
  if (state.session && state.session.role === 'visitor') return true;
  showToast(`Silakan login pengunjung terlebih dahulu untuk ${actionName}.`, 'info');
  openAuthModal('login');
  return false;
}

/* ---------- TICKET MODAL ---------- */
function openTicketModal(tiket) {
  state.currentTicketCode = tiket.kode;
  $('#printTicketArea').innerHTML = `
    <div class="eticket-pass" style="margin-top:8px;">
      <div>
        <div class="eticket-top">
          <span style="font-weight:800;font-size:1rem;">DOMOREFUN PASS</span>
          <span class="eticket-chip">${escapeHtml(tiket.jenis === 'TimedEntry' ? 'Timed Entry' : 'Dofun Gate')}</span>
        </div>
        <div style="font-size:0.72rem;color:rgba(255,255,255,0.66);text-transform:uppercase;letter-spacing:0.08em;">Kode Tiket</div>
        <div class="eticket-code-box">${escapeHtml(tiket.kode)}</div>
        <div style="font-size:0.88rem;color:rgba(255,255,255,0.88);">${escapeHtml(tiket.wahana)}</div>
      </div>
      <div class="eticket-divider"></div>
      <div class="eticket-meta">
        <div><span>Pemilik</span><strong>${escapeHtml(tiket.pemilik)}</strong></div>
        <div><span>Status</span><strong>${escapeHtml(tiket.status)}</strong></div>
        <div><span>Tanggal</span><strong>${escapeHtml(tiket.tanggal)}</strong></div>
        <div><span>Jam Masuk</span><strong>${escapeHtml(tiket.jamMasuk || '-')}</strong></div>
        <div><span>Jumlah</span><strong>${tiket.jumlah} Tiket</strong></div>
        <div><span>Total Bayar</span><strong>${formatRupiah(tiket.totalBayar)}</strong></div>
      </div>
      <div class="eticket-qr-row">
        <div class="qr-grid">${renderQrPattern(tiket.kode)}</div>
        <div style="font-size:0.76rem;line-height:1.45;color:rgba(255,255,255,0.84);">
          <strong style="color:#fff;display:block;">Validasi di Loket / Gate</strong>
          Tunjukkan kode ini kepada admin Domorefun untuk pemeriksaan status tiket.
        </div>
      </div>
    </div>
  `;
  $('#ticketModal').classList.remove('hidden');
}

/* ---------- RENDER VIEW SWITCH ---------- */
function syncViews() {
  const isAdmin = state.session?.role === 'admin';
  $('#publicView').classList.toggle('hidden', isAdmin);
  $('#adminView').classList.toggle('hidden', !isAdmin);

  if (isAdmin) {
    renderAdminPanel();
  } else {
    renderNavbarAuth();
    renderStatsAndHero();
    renderWahanaGrid();
    renderTicketFormOptions();
    renderTicketPreview();
    renderRestoranList();
    updateReservationAvailability();
    renderVisitorTab();
  }
}

/* ---------- NAVBAR AUTH ---------- */
function renderNavbarAuth() {
  const area = $('#navAuthArea');
  if (state.session && state.session.role === 'visitor') {
    const initials = (state.session.namaLengkap || state.session.username)
      .split(' ')
      .map((s) => s[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
    area.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;">
        <a href="#riwayat" class="nav-user-pill" title="Lihat akun & riwayat">
          <span class="nav-user-avatar">${escapeHtml(initials)}</span>
          <span>${escapeHtml(state.session.namaLengkap.split(' ')[0])}</span>
        </a>
        <button type="button" class="btn btn-glass-light btn-sm" id="btnVisitorLogout">Logout</button>
      </div>
    `;
    $('#btnVisitorLogout').addEventListener('click', () => {
      state.session = null;
      setSession(null);
      showToast('Logout pengunjung berhasil.', 'info');
      syncViews();
    });
  } else {
    area.innerHTML = `<button type="button" class="btn btn-lime btn-sm" id="btnOpenLogin">Masuk</button>`;
    $('#btnOpenLogin').addEventListener('click', () => openAuthModal('login'));
  }
}

/* ---------- HERO & BENTO STATS ---------- */
function renderStatsAndHero() {
  const wahana = getWahanaList();
  const resto = getRestoranList();
  const totalMeja = resto.reduce((sum, r) => sum + (Number(r.jumlahMeja) || 0), 0);
  const openRides = wahana.filter((w) => w.status === 'Buka');
  const avgQueue = openRides.length
    ? Math.round(openRides.reduce((sum, w) => sum + (Number(w.estimasiMenit) || 0), 0) / openRides.length)
    : 0;

  $('#arcQueueAvg').textContent = `${avgQueue} mnt`;
  $('#arcMejaTotal').textContent = `${totalMeja}+`;
  $('#bentoWahanaCount').textContent = `${wahana.length}+`;
  $('#bentoMejaCount').textContent = `${totalMeja}+`;
  $('#bentoRestoCount').textContent = `${resto.length} restoran aktif`;
  $('#wahanaSummaryCount').textContent = `${wahana.length} wahana terdaftar · ${openRides.length} buka`;
}

/* ---------- WAHANA GRID ---------- */
function renderWahanaGrid() {
  const grid = $('#wahanaGrid');
  const query = state.wahanaSearch.trim().toLowerCase();
  const visitorUser = state.session?.role === 'visitor' ? state.session.username : '';

  const list = getWahanaList().filter((w) => {
    const matchStatus = state.wahanaFilter === 'Semua' || w.status === state.wahanaFilter;
    const matchQuery = !query || w.nama.toLowerCase().includes(query);
    return matchStatus && matchQuery;
  });

  if (list.length === 0) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1 / -1;">
        <strong>Wahana tidak ditemukan.</strong>
        Coba gunakan kata kunci lain atau ubah filter status di atas.
      </div>
    `;
    return;
  }

  grid.innerHTML = list
    .map((w) => {
      const img = IMAGE_MAP[w.nama] || 'assets/roller-coaster.jpg';
      const desc = WAHANA_DESC[w.nama] || 'Wahana pilihan di kawasan taman hiburan Domorefun.';
      const faved = isFavorit(visitorUser, w.nama);
      const isOpen = w.status === 'Buka';
      return `
        <article class="wahana-card">
          <div class="wahana-media">
            <img src="${img}" alt="${escapeHtml(w.nama)}" onerror="this.style.display='none'" />
            <span class="wahana-status-badge ${isOpen ? 'badge-buka' : 'badge-maintenance'}">${escapeHtml(w.status)}</span>
            <button type="button" class="fav-float-btn ${faved ? 'active' : ''}" data-fav="${escapeHtml(w.nama)}" title="${faved ? 'Hapus dari favorit' : 'Tambah ke favorit'}" aria-label="Favorit ${escapeHtml(w.nama)}">
              ${faved ? '♥' : '♡'}
            </button>
          </div>

          <div class="wahana-body">
            <div>
              <div class="wahana-head">
                <h3 class="wahana-name">${escapeHtml(w.nama)}</h3>
                <span class="wahana-price">${formatRupiah(w.hargaTiket)}</span>
              </div>
              <p class="wahana-desc">${escapeHtml(desc)}</p>
            </div>

            <div class="wahana-metrics">
              <div class="metric-chip">
                <span>Antrean</span>
                <strong>${w.antrean} org</strong>
              </div>
              <div class="metric-chip">
                <span>Estimasi</span>
                <strong>${w.estimasiMenit} mnt</strong>
              </div>
              <div class="metric-chip">
                <span>Favorit</span>
                <strong>${w.jumlahFavorit} ★</strong>
              </div>
            </div>

            <div class="wahana-actions">
              <button type="button" class="btn ${isOpen ? 'btn-dark' : 'btn-outline'} btn-sm" style="flex:1;" data-timed="${escapeHtml(w.nama)}" ${isOpen ? '' : 'disabled'}>
                ${isOpen ? 'Pesan Timed Entry' : 'Sedang Maintenance'}
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  $$('[data-fav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!requireVisitor('menyimpan wahana favorit')) return;
      const res = toggleFavorit(state.session.username, btn.dataset.fav);
      if (res.ok) {
        showToast(
          res.added
            ? `${res.wahana.nama} ditambahkan ke favorit!`
            : `${res.wahana.nama} dihapus dari favorit.`,
          'success'
        );
        renderWahanaGrid();
        renderVisitorTab();
      }
    });
  });

  $$('[data-timed]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setTicketMode('timed');
      $('#ticketWahana').value = btn.dataset.timed;
      renderTicketPreview();
      document.querySelector('#tiket').scrollIntoView({ behavior: 'smooth' });
    });
  });
}

/* ---------- TICKET BOOKING ---------- */
function setTicketMode(mode) {
  state.ticketMode = mode;
  $('#modeDofun').classList.toggle('active', mode === 'dofun');
  $('#modeTimed').classList.toggle('active', mode === 'timed');
  $('#timedWahanaGroup').classList.toggle('hidden', mode !== 'timed');
  $('#timedJamGroup').classList.toggle('hidden', mode !== 'timed');
  renderTicketFormOptions();
  renderTicketPreview();
}

function renderTicketFormOptions() {
  const select = $('#ticketWahana');
  const prev = select.value;
  const openRides = getWahanaList().filter((w) => w.status === 'Buka');
  if (openRides.length === 0) {
    select.innerHTML = `<option value="">Tidak ada wahana yang sedang buka</option>`;
  } else {
    select.innerHTML = openRides
      .map((w) => `<option value="${escapeHtml(w.nama)}">${escapeHtml(w.nama)} — ${formatRupiah(w.hargaTiket)}</option>`)
      .join('');
    if (prev && openRides.some((w) => w.nama === prev)) select.value = prev;
  }
}

function getTicketFormSnapshot() {
  const isTimed = state.ticketMode === 'timed';
  const qty = Math.max(1, Math.floor(Number($('#ticketJumlah').value) || 1));
  const tgl = $('#ticketTanggal').value || tanggalHariIni();
  const jam = isTimed ? ($('#ticketJam').value || '11:00') : '-';
  const wahanaName = isTimed ? $('#ticketWahana').value : 'Dofun Gate';
  let hargaSatuan = HARGA_TIKET_DOFUN;
  if (isTimed && wahanaName) {
    const found = getWahanaList().find((w) => w.nama === wahanaName);
    hargaSatuan = found ? found.hargaTiket : 10000;
  }
  return { isTimed, qty, tgl, jam, wahanaName, hargaSatuan, total: qty * hargaSatuan };
}

function renderTicketPreview() {
  const snap = getTicketFormSnapshot();
  const year = new Date().getFullYear();
  $('#summaryLabel').textContent = `Total pembelian (${snap.qty} × ${formatRupiah(snap.hargaSatuan)})`;
  $('#summaryTotal').textContent = formatRupiah(snap.total);
  $('#previewJenis').textContent = snap.isTimed ? 'Timed Entry' : 'Dofun Gate';
  $('#previewKode').textContent = `${snap.isTimed ? 'TE' : 'DF'}${year}XXX`;
  $('#previewWahana').textContent = snap.isTimed
    ? (snap.wahanaName || 'Pilih wahana buka')
    : 'Tiket Masuk Utama Domorefun';
  $('#previewPemilik').textContent = state.session?.role === 'visitor'
    ? state.session.namaLengkap
    : 'Tamu (Login dulu)';
  $('#previewTanggal').textContent = snap.tgl;
  $('#previewJam').textContent = snap.jam;
  $('#previewTotal').textContent = `${snap.qty} Tiket · ${formatRupiah(snap.total)}`;
  $('#previewQr').innerHTML = renderQrPattern(`${snap.isTimed ? 'TE' : 'DF'}-${snap.wahanaName}-${snap.tgl}-${snap.qty}`);
}

/* ---------- RESTORAN & RESERVASI ---------- */
function renderRestoranList() {
  const list = getRestoranList();
  const tgl = $('#resTanggal').value || tanggalHariIni();
  const jam = $('#resJam').value || '12:30';

  if (!state.selectedResto && list.length > 0) {
    state.selectedResto = list[0].nama;
  } else if (list.length > 0 && !list.some((r) => r.nama === state.selectedResto)) {
    state.selectedResto = list[0].nama;
  }

  $('#resRestoName').value = state.selectedResto;
  $('#selectedRestoLabel').textContent = state.selectedResto || '-';

  $('#restoList').innerHTML = list
    .map((r) => {
      const used = hitungMejaTerpakai(r.nama, tgl, jam);
      const sisa = Math.max(0, r.jumlahMeja - used);
      const selected = r.nama === state.selectedResto;
      return `
        <div class="resto-item ${selected ? 'selected' : ''}" data-resto="${escapeHtml(r.nama)}" role="button" tabindex="0">
          <div>
            <div class="resto-name">${escapeHtml(r.nama)}</div>
            <div class="resto-meta">Jadwal: ${escapeHtml(r.jadwal)} · Kapasitas ${r.jumlahMeja} meja</div>
          </div>
          <span class="table-pill ${sisa === 0 ? 'full' : ''}">${sisa > 0 ? `${sisa} meja tersedia` : 'Penuh'}</span>
        </div>
      `;
    })
    .join('');

  $$('[data-resto]').forEach((el) => {
    const pick = () => {
      state.selectedResto = el.dataset.resto;
      renderRestoranList();
      updateReservationAvailability();
    };
    el.addEventListener('click', pick);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        pick();
      }
    });
  });
}

function updateReservationAvailability() {
  const name = $('#resRestoName').value;
  const resto = getRestoranList().find((r) => r.nama === name);
  const hint = $('#resAvailabilityHint');
  if (!resto) {
    hint.textContent = 'Belum ada restoran tersedia.';
    return;
  }
  const tgl = $('#resTanggal').value || tanggalHariIni();
  const jam = $('#resJam').value || '12:30';
  const used = hitungMejaTerpakai(resto.nama, tgl, jam);
  const sisa = Math.max(0, resto.jumlahMeja - used);
  if (sisa > 0) {
    hint.style.background = 'var(--sky-soft)';
    hint.style.color = '#07477a';
    hint.innerHTML = `<strong>${escapeHtml(resto.nama)}</strong> tersedia <strong>${sisa}</strong> dari ${resto.jumlahMeja} meja pada ${escapeHtml(tgl)} jam ${escapeHtml(jam)}. Nomor meja Anda berikutnya: <strong>Meja ${used + 1}</strong>.`;
  } else {
    hint.style.background = 'var(--danger-soft)';
    hint.style.color = 'var(--danger)';
    hint.textContent = 'Meja tidak tersedia. Silakan pilih jadwal lain.';
  }
}

/* ---------- VISITOR TABS (RIWAYAT / FAVORIT / LAPORAN) ---------- */
function renderVisitorTab() {
  $$('[data-vtab]').forEach((b) => {
    b.classList.toggle('active', b.dataset.vtab === state.visitorTab);
  });

  const panel = $('#vtabPanel');
  const banner = $('#visitorBannerCta');
  const isVisitor = state.session?.role === 'visitor';
  const user = isVisitor ? state.session.username : '';

  if (!isVisitor) {
    banner.innerHTML = `<button type="button" class="btn btn-dark btn-sm" id="btnLoginFromHistory">Login untuk Lihat Data</button>`;
    $('#btnLoginFromHistory').addEventListener('click', () => openAuthModal('login'));
  } else {
    banner.innerHTML = `<span class="status-tag tag-blue">Masuk sebagai ${escapeHtml(state.session.namaLengkap)}</span>`;
  }

  if (!isVisitor && state.visitorTab !== 'laporan') {
    panel.innerHTML = `
      <div class="empty-state">
        <strong>Anda belum login sebagai pengunjung.</strong>
        Login atau registrasi akun untuk melihat riwayat tiket, reservasi restoran, dan wahana favorit Anda.
      </div>
    `;
    return;
  }

  if (state.visitorTab === 'tiket') {
    const items = getTiketList().filter((t) => t.pemilik.toLowerCase() === user.toLowerCase());
    if (items.length === 0) {
      panel.innerHTML = `
        <div class="empty-state">
          <strong>Belum ada riwayat tiket.</strong>
          Pesan Tiket Masuk Dofun atau Timed Entry wahana di bagian Tiket di atas.
        </div>
      `;
      return;
    }
    panel.innerHTML = `
      <div class="data-table-wrap">
        <table>
          <thead>
            <tr>
              <th>Kode</th>
              <th>Jenis</th>
              <th>Wahana</th>
              <th>Tanggal</th>
              <th>Jam</th>
              <th>Qty</th>
              <th>Total</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${items
              .map(
                (t) => `
              <tr>
                <td><code><strong>${escapeHtml(t.kode)}</strong></code></td>
                <td>${escapeHtml(t.jenis)}</td>
                <td>${escapeHtml(t.wahana)}</td>
                <td>${escapeHtml(t.tanggal)}</td>
                <td>${escapeHtml(t.jamMasuk || '-')}</td>
                <td>${t.jumlah}</td>
                <td>${formatRupiah(t.totalBayar)}</td>
                <td><span class="status-tag ${statusTagClass(t.status)}">${escapeHtml(t.status)}</span></td>
                <td><button type="button" class="btn btn-outline btn-sm" data-view-ticket="${escapeHtml(t.kode)}">E-Ticket</button></td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;
    $$('[data-view-ticket]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = cariTiketByKode(btn.dataset.viewTicket);
        if (t) openTicketModal(t);
      });
    });
  } else if (state.visitorTab === 'reservasi') {
    const items = getReservasiList().filter((r) => r.pemilik.toLowerCase() === user.toLowerCase());
    if (items.length === 0) {
      panel.innerHTML = `
        <div class="empty-state">
          <strong>Belum ada riwayat reservasi.</strong>
          Pesan meja di Dofun Resto atau Snack Corner melalui bagian Makan.
        </div>
      `;
      return;
    }
    panel.innerHTML = `
      <div class="data-table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Restoran</th>
              <th>Tanggal</th>
              <th>Jam Makan</th>
              <th>Orang</th>
              <th>Meja</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${items
              .map(
                (r) => `
              <tr>
                <td><strong>#${r.id}</strong></td>
                <td>${escapeHtml(r.namaRestoran)}</td>
                <td>${escapeHtml(r.tanggal)}</td>
                <td>${escapeHtml(r.jamMakan)}</td>
                <td>${r.jumlahOrang}</td>
                <td>Meja ${r.nomorMeja}</td>
                <td><span class="status-tag ${statusTagClass(r.status)}">${escapeHtml(r.status)}</span></td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  } else if (state.visitorTab === 'favorit') {
    const favNames = getFavoritList()
      .filter((f) => f.pemilik.toLowerCase() === user.toLowerCase())
      .map((f) => f.namaWahana);
    const wahanaAll = getWahanaList();
    if (favNames.length === 0) {
      panel.innerHTML = `
        <div class="empty-state">
          <strong>Belum ada wahana favorit.</strong>
          Klik ikon hati (♡) pada kartu wahana untuk menambahkannya ke daftar favoritmu.
        </div>
      `;
      return;
    }
    panel.innerHTML = `
      <div class="fav-grid">
        ${favNames
          .map((name) => {
            const w = wahanaAll.find((x) => x.nama.toLowerCase() === name.toLowerCase());
            const img = IMAGE_MAP[name] || 'assets/roller-coaster.jpg';
            return `
              <div class="fav-item">
                <img src="${img}" alt="${escapeHtml(name)}" class="fav-thumb" onerror="this.style.display='none'" />
                <div style="flex:1;min-width:0;">
                  <strong style="display:block;font-size:0.95rem;">${escapeHtml(name)}</strong>
                  <span style="font-size:0.78rem;color:var(--muted);">${w ? `${w.status} · ${w.estimasiMenit} mnt` : 'Wahana'}</span>
                </div>
                <button type="button" class="btn btn-danger btn-sm" data-unfav="${escapeHtml(name)}">Hapus</button>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
    $$('[data-unfav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        toggleFavorit(user, btn.dataset.unfav);
        showToast(`${btn.dataset.unfav} dihapus dari favorit.`, 'info');
        renderWahanaGrid();
        renderVisitorTab();
      });
    });
  } else if (state.visitorTab === 'laporan') {
    const myReports = isVisitor
      ? getLaporanList().filter((l) => l.pelapor.toLowerCase() === user.toLowerCase())
      : [];
    panel.innerHTML = `
      <div class="laporan-split">
        <div class="card">
          <h3 style="font-size:1.15rem;font-weight:700;margin-bottom:6px;">Kirim Laporan Komplain / Darurat</h3>
          <p style="font-size:0.84rem;color:var(--muted);margin-bottom:18px;">Sampaikan kendala fasilitas atau keadaan darurat agar tim admin segera menindaklanjuti.</p>
          <form id="laporanForm" class="form-grid" novalidate>
            <div class="form-group full">
              <label class="form-label" for="lapJenis">Jenis Laporan</label>
              <select id="lapJenis" class="form-control">
                <option value="Komplain">Komplain</option>
                <option value="Darurat">Darurat</option>
              </select>
            </div>
            <div class="form-group full">
              <label class="form-label" for="lapLokasi">Lokasi Kejadian</label>
              <input type="text" id="lapLokasi" class="form-control" placeholder="Mis. Antrean Roller Coaster, Dekat Dofun Resto" required />
            </div>
            <div class="form-group full">
              <label class="form-label" for="lapIsi">Isi Laporan</label>
              <textarea id="lapIsi" class="form-control" placeholder="Jelaskan kronologi atau kendala yang Anda alami..." required></textarea>
            </div>
            <div class="form-group full">
              <button type="submit" class="btn btn-dark" style="width:100%;">Kirim Laporan</button>
            </div>
          </form>
        </div>

        <div>
          <h3 style="font-size:1.05rem;font-weight:700;margin-bottom:12px;">Status Laporan Anda</h3>
          ${
            !isVisitor
              ? `<div class="empty-state"><strong>Login untuk melihat riwayat laporanmu.</strong>Setelah login, semua status tindak lanjut admin tampil di sini.</div>`
              : myReports.length === 0
              ? `<div class="empty-state"><strong>Belum ada laporan terkirim.</strong>Semoga liburanmu berjalan lancar di Domorefun!</div>`
              : myReports
                  .map(
                    (l) => `
                  <div class="laporan-card-item">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
                      <div style="display:flex;align-items:center;gap:8px;">
                        <strong>#${l.id}</strong>
                        <span class="status-tag ${l.jenis === 'Darurat' ? 'tag-red' : 'tag-blue'}">${escapeHtml(l.jenis)}</span>
                      </div>
                      <span class="status-tag ${statusTagClass(l.status)}">${escapeHtml(l.status)}</span>
                    </div>
                    <div style="font-size:0.84rem;font-weight:600;margin-bottom:4px;">📍 ${escapeHtml(l.lokasi)}</div>
                    <p style="font-size:0.84rem;color:var(--muted);">${escapeHtml(l.isi)}</p>
                  </div>`
                  )
                  .join('')
          }
        </div>
      </div>
    `;

    $('#laporanForm').addEventListener('submit', (e) => {
      e.preventDefault();
      if (!requireVisitor('mengirim laporan')) return;
      const res = buatLaporan({
        pelapor: state.session.username,
        jenis: $('#lapJenis').value,
        lokasi: $('#lapLokasi').value,
        isi: $('#lapIsi').value,
      });
      if (!res.ok) {
        showToast(res.message, 'error');
        return;
      }
      showToast(`Laporan berhasil disimpan dengan nomor #${res.laporan.id}.`, 'success');
      renderVisitorTab();
    });
  }
}

/* =========================================================
   ADMIN PORTAL (ALL 9 FEATURES FROM TE5006_Kelompok1_Domorefun.c)
   ========================================================= */
function renderAdminPanel() {
  $$('[data-atab]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.atab === state.adminTab);
  });

  const main = $('#adminMain');

  if (state.adminTab === 'pendapatan') {
    const report = hitungPendapatanTanggal(state.adminRevenueDate);
    const allTickets = getTiketList();
    const totalAll = allTickets.reduce((s, t) => s + (Number(t.totalBayar) || 0), 0);
    const openLaporan = getLaporanList().filter((l) => l.status !== 'Selesai').length;
    const pctDofun = report.total > 0 ? Math.round((report.totalDofun / report.total) * 100) : 0;
    const pctTimed = report.total > 0 ? 100 - pctDofun : 0;

    main.innerHTML = `
      <div class="section-header" style="margin-bottom:4px;">
        <div>
          <h2 class="section-title">Laporan Pendapatan Harian</h2>
          <p class="section-desc">Pantau pemasukan dari Tiket Dofun dan Timed Entry berdasarkan tanggal.</p>
        </div>
        <div style="display:flex;align-items:center;gap:10px;">
          <label for="adminRevDate" class="form-label" style="white-space:nowrap;">Tanggal:</label>
          <input type="date" id="adminRevDate" class="form-control" value="${escapeHtml(state.adminRevenueDate)}" style="width:auto;" />
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card lime">
          <div class="kpi-label">Pendapatan (${escapeHtml(report.tanggal)})</div>
          <div class="kpi-value">${formatRupiah(report.total)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Transaksi Tanggal Ini</div>
          <div class="kpi-value">${report.transaksi}</div>
        </div>
        <div class="kpi-card dark">
          <div class="kpi-label">Total Akumulasi</div>
          <div class="kpi-value">${formatRupiah(totalAll)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Laporan Aktif</div>
          <div class="kpi-value">${openLaporan}</div>
        </div>
      </div>

      <div class="card">
        <h3 style="font-size:1.05rem;font-weight:700;margin-bottom:14px;">Komposisi Pendapatan (${escapeHtml(report.tanggal)})</h3>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-bottom:14px;">
          <div>
            <div style="display:flex;justify-content:space-between;font-size:0.84rem;margin-bottom:6px;">
              <span>Tiket Masuk Dofun</span><strong>${formatRupiah(report.totalDofun)} (${pctDofun}%)</strong>
            </div>
            <div class="rank-track"><div class="rank-fill" style="width:${pctDofun}%;"></div></div>
          </div>
          <div>
            <div style="display:flex;justify-content:space-between;font-size:0.84rem;margin-bottom:6px;">
              <span>Timed Entry Wahana</span><strong>${formatRupiah(report.totalTimed)} (${pctTimed}%)</strong>
            </div>
            <div class="rank-track"><div class="rank-fill" style="width:${pctTimed}%;background:var(--ink);"></div></div>
          </div>
        </div>
        <p style="font-size:0.85rem;color:var(--muted);">
          Pendapatan tanggal <strong>${escapeHtml(report.tanggal)}</strong>: <strong>${formatRupiah(report.total)}</strong> dari <strong>${report.transaksi}</strong> transaksi.
        </p>
      </div>

      <div class="card">
        <h3 style="font-size:1.05rem;font-weight:700;margin-bottom:14px;">Daftar Transaksi Tanggal Ini</h3>
        ${
          report.items.length === 0
            ? `<div class="empty-state"><strong>Belum ada transaksi pada tanggal ${escapeHtml(report.tanggal)}.</strong>Klik "Muat Data Demo" di kanan atas atau beli tiket dari website pengunjung.</div>`
            : `
            <div class="data-table-wrap">
              <table>
                <thead>
                  <tr><th>Kode</th><th>Pemilik</th><th>Jenis</th><th>Wahana</th><th>Qty</th><th>Total</th><th>Status</th></tr>
                </thead>
                <tbody>
                  ${report.items
                    .map(
                      (t) => `
                    <tr>
                      <td><code><strong>${escapeHtml(t.kode)}</strong></code></td>
                      <td>${escapeHtml(t.pemilik)}</td>
                      <td>${escapeHtml(t.jenis)}</td>
                      <td>${escapeHtml(t.wahana)}</td>
                      <td>${t.jumlah}</td>
                      <td>${formatRupiah(t.totalBayar)}</td>
                      <td><span class="status-tag ${statusTagClass(t.status)}">${escapeHtml(t.status)}</span></td>
                    </tr>`
                    )
                    .join('')}
                </tbody>
              </table>
            </div>`
        }
      </div>
    `;

    $('#adminRevDate').addEventListener('change', (e) => {
      state.adminRevenueDate = e.target.value || tanggalHariIni();
      renderAdminPanel();
    });
  } else if (state.adminTab === 'wahana') {
    const list = getWahanaList();
    main.innerHTML = `
      <div class="section-header" style="margin-bottom:4px;">
        <div>
          <h2 class="section-title">Kelola Operasional Wahana</h2>
          <p class="section-desc">Ubah status Buka/Maintenance, antrean, estimasi menit, harga tiket, atau reset data harian.</p>
        </div>
        <button type="button" class="btn btn-danger btn-sm" id="btnResetOperasional">Reset Antrean & Waktu Harian</button>
      </div>

      <div class="card">
        <div class="data-table-wrap">
          <table>
            <thead>
              <tr><th>Wahana</th><th>Status</th><th>Antrean</th><th>Est. (mnt)</th><th>Harga (Rp)</th><th>Fav</th><th>Aksi</th></tr>
            </thead>
            <tbody>
              ${list
                .map(
                  (w, i) => `
                <tr>
                  <td><strong>${escapeHtml(w.nama)}</strong></td>
                  <td>
                    <select class="form-control" id="wStatus_${i}" style="padding:6px 8px;min-width:116px;">
                      <option value="Buka" ${w.status === 'Buka' ? 'selected' : ''}>Buka</option>
                      <option value="Maintenance" ${w.status === 'Maintenance' ? 'selected' : ''}>Maintenance</option>
                    </select>
                  </td>
                  <td><input type="number" min="0" class="form-control" id="wAntrean_${i}" value="${w.antrean}" style="padding:6px 8px;width:66px;" /></td>
                  <td><input type="number" min="0" class="form-control" id="wEstimasi_${i}" value="${w.estimasiMenit}" style="padding:6px 8px;width:66px;" /></td>
                  <td><input type="number" min="0" step="1000" class="form-control" id="wHarga_${i}" value="${w.hargaTiket}" style="padding:6px 8px;width:96px;" /></td>
                  <td>${w.jumlahFavorit}</td>
                  <td><button type="button" class="btn btn-dark btn-sm" data-save-wahana="${escapeHtml(w.nama)}" data-idx="${i}">Simpan</button></td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <h3 style="font-size:1.05rem;font-weight:700;margin-bottom:14px;">Tambah Wahana Baru</h3>
        <form id="addWahanaForm" class="form-grid" novalidate>
          <div class="form-group">
            <label class="form-label" for="newWahanaNama">Nama Wahana</label>
            <input type="text" id="newWahanaNama" class="form-control" placeholder="Mis. Bianglala" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="newWahanaStatus">Status</label>
            <select id="newWahanaStatus" class="form-control">
              <option value="Buka">Buka</option>
              <option value="Maintenance">Maintenance</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="newWahanaHarga">Harga Tiket (Rp)</label>
            <input type="number" id="newWahanaHarga" class="form-control" value="15000" min="0" />
          </div>
          <div class="form-group">
            <label class="form-label" for="newWahanaEst">Estimasi Awal (menit)</label>
            <input type="number" id="newWahanaEst" class="form-control" value="10" min="0" />
          </div>
          <div class="form-group full">
            <button type="submit" class="btn btn-lime btn-sm">Tambah Wahana</button>
          </div>
        </form>
      </div>
    `;

    $('#btnResetOperasional').addEventListener('click', () => {
      openConfirm(
        'Reset Data Operasional Harian',
        'Reset antrean dan waktu tunggu (estimasi menit) seluruh wahana menjadi 0?',
        () => {
          resetOperasionalHarian();
          showToast('Data operasional harian berhasil di-reset.', 'success');
          renderAdminPanel();
        },
        'Ya, Reset'
      );
    });

    $$('[data-save-wahana]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = btn.dataset.idx;
        const nama = btn.dataset.saveWahana;
        const updates = {
          status: $(`#wStatus_${i}`).value,
          antrean: Math.max(0, Number($(`#wAntrean_${i}`).value) || 0),
          estimasiMenit: Math.max(0, Number($(`#wEstimasi_${i}`).value) || 0),
          hargaTiket: Math.max(0, Number($(`#wHarga_${i}`).value) || 0),
        };
        openConfirm(
          'Update Data Wahana',
          `Simpan perubahan operasional untuk ${nama}?`,
          () => {
            perbaruiDataWahana(nama, updates);
            showToast('Update data berhasil.', 'success');
            renderAdminPanel();
          },
          'Simpan'
        );
      });
    });

    $('#addWahanaForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const res = tambahWahanaBaru({
        nama: $('#newWahanaNama').value,
        status: $('#newWahanaStatus').value,
        hargaTiket: $('#newWahanaHarga').value,
        estimasiMenit: $('#newWahanaEst').value,
        antrean: 0,
      });
      if (!res.ok) {
        showToast(res.message, 'error');
        return;
      }
      showToast(`Wahana ${res.wahana.nama} berhasil ditambahkan.`, 'success');
      renderAdminPanel();
    });
  } else if (state.adminTab === 'validasi') {
    const all = getTiketList();
    const found = state.lastValidatedKode ? cariTiketByKode(state.lastValidatedKode) : null;

    main.innerHTML = `
      <div>
        <h2 class="section-title">Validasi Tiket Pengunjung</h2>
        <p class="section-desc">Masukkan kode tiket (contoh: DF2026001 atau TE2026002) untuk memeriksa keaslian dan status tiket.</p>
      </div>

      <div class="card">
        <form id="validateTicketForm" style="display:flex;gap:12px;flex-wrap:wrap;">
          <input type="text" id="validateKodeInput" class="form-control" placeholder="Masukkan kode tiket..." value="${escapeHtml(state.lastValidatedKode)}" style="flex:1;min-width:220px;text-transform:uppercase;font-family:monospace;font-weight:700;" />
          <button type="submit" class="btn btn-dark">Periksa Tiket</button>
        </form>

        <div id="validateResult" style="margin-top:18px;">
          ${
            !state.lastValidatedKode
              ? ''
              : !found
              ? `<div class="alert-inline error">Kode tiket tidak valid.</div>`
              : `
                <div class="alert-inline ${found.status === 'Aktif' ? 'success' : 'error'}">
                  ${found.status === 'Aktif' ? 'Tiket valid dan masih aktif.' : `Tiket tidak aktif (status saat ini: ${escapeHtml(found.status)}).`}
                </div>
                <div style="border:1px solid var(--border);border-radius:16px;padding:18px;display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;">
                  <div>
                    <div style="font-size:1.15rem;font-weight:800;font-family:monospace;">${escapeHtml(found.kode)}</div>
                    <div style="font-size:0.86rem;color:var(--muted);margin-top:4px;">
                      Pemilik: <strong>${escapeHtml(found.pemilik)}</strong> · Jenis: <strong>${escapeHtml(found.jenis)}</strong> · Wahana: <strong>${escapeHtml(found.wahana)}</strong> · Tanggal: <strong>${escapeHtml(found.tanggal)}</strong> · Qty: <strong>${found.jumlah}</strong>
                    </div>
                  </div>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <button type="button" class="btn btn-sky btn-sm" data-set-tstatus="Terpakai">Tandai Terpakai</button>
                    <button type="button" class="btn btn-outline btn-sm" data-set-tstatus="Aktif">Aktifkan</button>
                    <button type="button" class="btn btn-danger btn-sm" data-set-tstatus="Nonaktif">Nonaktifkan</button>
                  </div>
                </div>`
          }
        </div>
      </div>

      <div class="card">
        <h3 style="font-size:1.05rem;font-weight:700;margin-bottom:14px;">Semua Tiket Terbit (${all.length})</h3>
        ${
          all.length === 0
            ? `<div class="empty-state"><strong>Belum ada tiket terbit.</strong></div>`
            : `
            <div class="data-table-wrap">
              <table>
                <thead><tr><th>Kode</th><th>Pemilik</th><th>Jenis</th><th>Wahana</th><th>Tanggal</th><th>Status</th><th>Cek</th></tr></thead>
                <tbody>
                  ${all
                    .map(
                      (t) => `
                    <tr>
                      <td><code><strong>${escapeHtml(t.kode)}</strong></code></td>
                      <td>${escapeHtml(t.pemilik)}</td>
                      <td>${escapeHtml(t.jenis)}</td>
                      <td>${escapeHtml(t.wahana)}</td>
                      <td>${escapeHtml(t.tanggal)}</td>
                      <td><span class="status-tag ${statusTagClass(t.status)}">${escapeHtml(t.status)}</span></td>
                      <td><button type="button" class="btn btn-outline btn-sm" data-pick-kode="${escapeHtml(t.kode)}">Pilih</button></td>
                    </tr>`
                    )
                    .join('')}
                </tbody>
              </table>
            </div>`
        }
      </div>
    `;

    $('#validateTicketForm').addEventListener('submit', (e) => {
      e.preventDefault();
      state.lastValidatedKode = $('#validateKodeInput').value.trim().toUpperCase();
      renderAdminPanel();
    });

    $$('[data-pick-kode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.lastValidatedKode = btn.dataset.pickKode;
        renderAdminPanel();
      });
    });

    $$('[data-set-tstatus]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = updateStatusTiket(state.lastValidatedKode, btn.dataset.setTstatus);
        if (res.ok) {
          showToast(`Status tiket ${res.tiket.kode} diubah ke ${res.tiket.status}.`, 'success');
          renderAdminPanel();
        }
      });
    });
  } else if (state.adminTab === 'laporan') {
    const all = getLaporanList().filter((l) => state.adminLaporanFilter === 'Semua' || l.jenis === state.adminLaporanFilter);
    main.innerHTML = `
      <div class="section-header" style="margin-bottom:4px;">
        <div>
          <h2 class="section-title">Kelola Laporan Komplain / Darurat</h2>
          <p class="section-desc">Perbarui status penanganan laporan pengunjung (Belum ditangani, Diproses, atau Selesai).</p>
        </div>
        <div class="filter-pills">
          ${['Semua', 'Komplain', 'Darurat']
            .map(
              (f) => `<button type="button" class="filter-pill ${state.adminLaporanFilter === f ? 'active' : ''}" data-lap-filter="${f}">${f}</button>`
            )
            .join('')}
        </div>
      </div>

      <div class="card">
        ${
          all.length === 0
            ? `<div class="empty-state"><strong>Belum ada laporan.</strong></div>`
            : all
                .map(
                  (l) => `
                <div class="laporan-card-item">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap;">
                    <div style="flex:1;min-width:220px;">
                      <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
                        <strong>Laporan #${l.id}</strong>
                        <span class="status-tag ${l.jenis === 'Darurat' ? 'tag-red' : 'tag-blue'}">${escapeHtml(l.jenis)}</span>
                        <span class="status-tag ${statusTagClass(l.status)}">${escapeHtml(l.status)}</span>
                      </div>
                      <div style="font-size:0.86rem;font-weight:600;margin-bottom:4px;">📍 ${escapeHtml(l.lokasi)} · Pelapor: ${escapeHtml(l.pelapor)}</div>
                      <p style="font-size:0.86rem;color:var(--muted);">${escapeHtml(l.isi)}</p>
                    </div>
                    <div style="display:flex;align-items:center;gap:8px;">
                      <select class="form-control" id="lapStatus_${l.id}" style="padding:8px 12px;width:auto;">
                        <option value="Belum ditangani" ${l.status === 'Belum ditangani' ? 'selected' : ''}>Belum ditangani</option>
                        <option value="Diproses" ${l.status === 'Diproses' ? 'selected' : ''}>Diproses</option>
                        <option value="Selesai" ${l.status === 'Selesai' ? 'selected' : ''}>Selesai</option>
                      </select>
                      <button type="button" class="btn btn-dark btn-sm" data-save-lap="${l.id}">Simpan</button>
                    </div>
                  </div>
                </div>`
                )
                .join('')
        }
      </div>
    `;

    $$('[data-lap-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.adminLaporanFilter = btn.dataset.lapFilter;
        renderAdminPanel();
      });
    });

    $$('[data-save-lap]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.saveLap;
        const st = $(`#lapStatus_${id}`).value;
        const res = updateStatusLaporan(id, st);
        if (res.ok) {
          showToast('Status laporan berhasil diperbarui.', 'success');
          renderAdminPanel();
        }
      });
    });
  } else if (state.adminTab === 'restoran') {
    const list = getRestoranList();
    main.innerHTML = `
      <div>
        <h2 class="section-title">Kelola Tempat Makan</h2>
        <p class="section-desc">Tambah restoran baru atau perbarui jadwal operasional dan jumlah meja.</p>
      </div>

      <div class="card">
        <div class="data-table-wrap">
          <table>
            <thead><tr><th>Nama Restoran</th><th>Jadwal</th><th>Jumlah Meja</th><th>Simpan</th></tr></thead>
            <tbody>
              ${list
                .map(
                  (r, i) => `
                <tr>
                  <td><strong>${escapeHtml(r.nama)}</strong></td>
                  <td><input type="text" class="form-control" id="rJadwal_${i}" value="${escapeHtml(r.jadwal)}" style="padding:7px 10px;min-width:150px;" /></td>
                  <td><input type="number" min="1" class="form-control" id="rMeja_${i}" value="${r.jumlahMeja}" style="padding:7px 10px;width:90px;" /></td>
                  <td><button type="button" class="btn btn-dark btn-sm" data-save-resto="${escapeHtml(r.nama)}" data-idx="${i}">Simpan</button></td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <h3 style="font-size:1.05rem;font-weight:700;margin-bottom:14px;">Tambah Tempat Makan Baru</h3>
        <form id="addRestoForm" class="form-grid" novalidate>
          <div class="form-group">
            <label class="form-label" for="newRestoNama">Nama Restoran</label>
            <input type="text" id="newRestoNama" class="form-control" placeholder="Mis. Sky Cafe" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="newRestoJadwal">Jadwal</label>
            <input type="text" id="newRestoJadwal" class="form-control" placeholder="09:00-21:00" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="newRestoMeja">Jumlah Meja</label>
            <input type="number" id="newRestoMeja" class="form-control" min="1" value="15" required />
          </div>
          <div class="form-group" style="justify-content:flex-end;">
            <button type="submit" class="btn btn-lime" style="width:100%;">Simpan Tempat Makan</button>
          </div>
        </form>
      </div>
    `;

    $$('[data-save-resto]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = btn.dataset.idx;
        const res = ubahRestoran(btn.dataset.saveResto, {
          jadwal: $(`#rJadwal_${i}`).value,
          jumlahMeja: $(`#rMeja_${i}`).value,
        });
        if (!res.ok) {
          showToast(res.message, 'error');
          return;
        }
        showToast('Data tempat makan berhasil disimpan.', 'success');
        renderAdminPanel();
      });
    });

    $('#addRestoForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const res = tambahRestoran({
        nama: $('#newRestoNama').value,
        jadwal: $('#newRestoJadwal').value,
        jumlahMeja: $('#newRestoMeja').value,
      });
      if (!res.ok) {
        showToast(res.message, 'error');
        return;
      }
      showToast('Data tempat makan berhasil disimpan.', 'success');
      renderAdminPanel();
    });
  } else if (state.adminTab === 'reservasi') {
    const list = getReservasiList();
    main.innerHTML = `
      <div>
        <h2 class="section-title">Kelola Reservasi Tempat Makan</h2>
        <p class="section-desc">Perbarui status reservasi pengunjung di Dofun Resto, Snack Corner, dan lainnya.</p>
      </div>

      <div class="card">
        ${
          list.length === 0
            ? `<div class="empty-state"><strong>Belum ada data reservasi.</strong></div>`
            : `
            <div class="data-table-wrap">
              <table>
                <thead><tr><th>ID</th><th>Pemilik</th><th>Restoran</th><th>Jadwal</th><th>Meja / Org</th><th>Status</th><th>Ubah</th></tr></thead>
                <tbody>
                  ${list
                    .map(
                      (r) => `
                    <tr>
                      <td><strong>#${r.id}</strong></td>
                      <td>${escapeHtml(r.pemilik)}</td>
                      <td>${escapeHtml(r.namaRestoran)}</td>
                      <td>${escapeHtml(r.tanggal)} · ${escapeHtml(r.jamMakan)}</td>
                      <td>Meja ${r.nomorMeja} (${r.jumlahOrang} org)</td>
                      <td>
                        <select class="form-control" id="resStatus_${r.id}" style="padding:6px 10px;">
                          <option value="Dikonfirmasi" ${r.status === 'Dikonfirmasi' ? 'selected' : ''}>Dikonfirmasi</option>
                          <option value="Menunggu" ${r.status === 'Menunggu' ? 'selected' : ''}>Menunggu</option>
                          <option value="Selesai" ${r.status === 'Selesai' ? 'selected' : ''}>Selesai</option>
                          <option value="Dibatalkan" ${r.status === 'Dibatalkan' ? 'selected' : ''}>Dibatalkan</option>
                        </select>
                      </td>
                      <td><button type="button" class="btn btn-dark btn-sm" data-save-res="${r.id}">Simpan</button></td>
                    </tr>`
                    )
                    .join('')}
                </tbody>
              </table>
            </div>`
        }
      </div>
    `;

    $$('[data-save-res]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.saveRes;
        const res = updateStatusReservasi(id, $(`#resStatus_${id}`).value);
        if (res.ok) {
          showToast('Reservasi berhasil diperbarui.', 'success');
          renderAdminPanel();
        }
      });
    });
  } else if (state.adminTab === 'favorit') {
    const ranked = urutkanWahanaFavorit();
    const maxFav = Math.max(1, ...ranked.map((w) => w.jumlahFavorit));
    main.innerHTML = `
      <div>
        <h2 class="section-title">Peringkat Wahana Terfavorit</h2>
        <p class="section-desc">Urutan wahana berdasarkan jumlah tanda favorit dari seluruh pengunjung Domorefun.</p>
      </div>

      <div class="card">
        ${ranked
          .map((w, i) => {
            const pct = Math.round((w.jumlahFavorit / maxFav) * 100);
            const medalClass = i === 0 ? 'top1' : i === 1 ? 'top2' : i === 2 ? 'top3' : '';
            return `
              <div class="rank-bar-row">
                <div class="rank-medal ${medalClass}">${i + 1}</div>
                <div>
                  <strong style="display:block;">${escapeHtml(w.nama)}</strong>
                  <span style="font-size:0.75rem;color:var(--muted);">${escapeHtml(w.status)} · ${formatRupiah(w.hargaTiket)}</span>
                </div>
                <div class="rank-track"><div class="rank-fill" style="width:${w.jumlahFavorit > 0 ? Math.max(pct, 8) : 0}%;"></div></div>
                <strong style="text-align:right;">${w.jumlahFavorit} favorit</strong>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }
}

/* ---------- WIRE GLOBAL EVENTS ---------- */
function bindEvents() {
  // Default date inputs
  const today = tanggalHariIni();
  $('#ticketTanggal').value = today;
  $('#resTanggal').value = today;

  // Mobile nav
  $('#btnMobileMenu').addEventListener('click', () => {
    $('#navLinks').classList.toggle('open');
  });
  $$('#navLinks a').forEach((a) => {
    a.addEventListener('click', () => $('#navLinks').classList.remove('open'));
  });

  // Hero carousel card click jump
  $$('#heroCarousel .arc-card').forEach((card) => {
    card.addEventListener('click', () => {
      const target = document.querySelector(card.dataset.jump);
      if (target) target.scrollIntoView({ behavior: 'smooth' });
    });
  });

  // Auth modal open/close
  $('#btnOpenAdmin').addEventListener('click', () => openAuthModal('admin'));
  $('#footerOpenAdmin').addEventListener('click', () => openAuthModal('admin'));
  $('#footerOpenLogin').addEventListener('click', () => openAuthModal('login'));
  $('#footerOpenLaporan').addEventListener('click', () => {
    state.visitorTab = 'laporan';
    renderVisitorTab();
    document.querySelector('#riwayat').scrollIntoView({ behavior: 'smooth' });
  });
  $('#footerLoadDemo').addEventListener('click', () => {
    muatDataDemo();
    showToast('Data demo berhasil dimuat! Coba login budi / 123 atau admin / admin123.', 'success');
    syncViews();
  });
  $('#closeAuthModal').addEventListener('click', closeAuthModal);
  $('#authModal').addEventListener('click', (e) => {
    if (e.target === $('#authModal')) closeAuthModal();
  });

  // Switch auth tab (login/register)
  $$('#authTabs .mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => openAuthModal(btn.dataset.authmode));
  });

  // Quick demo visitor login
  $('#btnQuickDemoVisitor').addEventListener('click', () => {
    muatDataDemo();
    const akun = cariAkun('budi');
    state.session = { role: 'visitor', username: akun.username, namaLengkap: akun.namaLengkap };
    setSession(state.session);
    closeAuthModal();
    showToast(`Login berhasil. Selamat datang, ${akun.namaLengkap}!`, 'success');
    syncViews();
  });

  // Submit visitor login
  $('#formLoginVisitor').addEventListener('submit', (e) => {
    e.preventDefault();
    const user = $('#loginUser').value.trim();
    const pass = $('#loginPass').value;
    const akun = cariAkun(user);
    if (!akun) {
      showAuthError('Username belum ditemukan. Silakan registrasi terlebih dahulu.');
      return;
    }
    if (akun.password !== pass) {
      state.visitorLoginAttemptsLeft = Math.max(0, state.visitorLoginAttemptsLeft - 1);
      showAuthError(`Password salah. Sisa kesempatan: ${state.visitorLoginAttemptsLeft}`);
      if (state.visitorLoginAttemptsLeft === 0) state.visitorLoginAttemptsLeft = 3;
      return;
    }
    state.visitorLoginAttemptsLeft = 3;
    state.session = { role: 'visitor', username: akun.username, namaLengkap: akun.namaLengkap };
    setSession(state.session);
    closeAuthModal();
    $('#formLoginVisitor').reset();
    showToast(`Login berhasil. Selamat datang, ${akun.namaLengkap}!`, 'success');
    syncViews();
  });

  // Submit visitor register
  $('#formRegisterVisitor').addEventListener('submit', (e) => {
    e.preventDefault();
    const res = registrasiPengunjung({
      namaLengkap: $('#regNama').value,
      username: $('#regUser').value,
      password: $('#regPass').value,
    });
    if (!res.ok) {
      showAuthError(res.message);
      return;
    }
    state.session = { role: 'visitor', username: res.akun.username, namaLengkap: res.akun.namaLengkap };
    setSession(state.session);
    closeAuthModal();
    $('#formRegisterVisitor').reset();
    showToast(`Registrasi berhasil. Selamat datang, ${res.akun.namaLengkap}!`, 'success');
    syncViews();
  });

  // Submit admin login
  $('#formLoginAdmin').addEventListener('submit', (e) => {
    e.preventDefault();
    const u = $('#adminUser').value.trim();
    const p = $('#adminPass').value;
    if (u === ADMIN_CREDENTIAL.username && p === ADMIN_CREDENTIAL.password) {
      state.adminLoginAttemptsLeft = 3;
      state.session = { role: 'admin', username: u, namaLengkap: 'Administrator' };
      setSession(state.session);
      closeAuthModal();
      $('#formLoginAdmin').reset();
      showToast('Login admin berhasil.', 'success');
      syncViews();
    } else {
      state.adminLoginAttemptsLeft = Math.max(0, state.adminLoginAttemptsLeft - 1);
      showAuthError(`Login gagal. Sisa kesempatan: ${state.adminLoginAttemptsLeft}`);
      if (state.adminLoginAttemptsLeft === 0) state.adminLoginAttemptsLeft = 3;
    }
  });

  // Wahana search & filter
  $('#searchWahana').addEventListener('input', (e) => {
    state.wahanaSearch = e.target.value;
    renderWahanaGrid();
  });
  $$('[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.wahanaFilter = btn.dataset.filter;
      $$('[data-filter]').forEach((b) => b.classList.toggle('active', b === btn));
      renderWahanaGrid();
    });
  });

  // Ticket booking interactions
  $('#modeDofun').addEventListener('click', () => setTicketMode('dofun'));
  $('#modeTimed').addEventListener('click', () => setTicketMode('timed'));
  $('#ticketWahana').addEventListener('change', renderTicketPreview);
  $('#ticketTanggal').addEventListener('change', renderTicketPreview);
  $('#ticketJam').addEventListener('change', renderTicketPreview);
  $('#ticketJumlah').addEventListener('input', renderTicketPreview);
  $('#qtyMinus').addEventListener('click', () => {
    const inp = $('#ticketJumlah');
    inp.value = Math.max(1, (Number(inp.value) || 1) - 1);
    renderTicketPreview();
  });
  $('#qtyPlus').addEventListener('click', () => {
    const inp = $('#ticketJumlah');
    inp.value = Math.min(50, (Number(inp.value) || 1) + 1);
    renderTicketPreview();
  });

  $('#ticketForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!requireVisitor('membeli tiket')) return;
    const snap = getTicketFormSnapshot();
    if (snap.isTimed && !snap.wahanaName) {
      showToast('Wahana tidak tersedia untuk timed entry.', 'error');
      return;
    }
    openConfirm(
      'Konfirmasi Pembelian Tiket',
      `Beli ${snap.qty} tiket ${snap.isTimed ? `Timed Entry ${snap.wahanaName}` : 'Masuk Dofun'} dengan total ${formatRupiah(snap.total)}?`,
      () => {
        const res = beliTiket({
          pemilik: state.session.username,
          modeTimedEntry: snap.isTimed,
          namaWahana: snap.wahanaName,
          tanggal: snap.tgl,
          jamMasuk: snap.jam,
          jumlah: snap.qty,
        });
        if (!res.ok) {
          showToast(res.message, 'error');
          return;
        }
        showToast(`Pembelian berhasil. Kode tiket: ${res.tiket.kode}`, 'success');
        openTicketModal(res.tiket);
        renderVisitorTab();
      },
      'Ya, Beli Sekarang'
    );
  });

  // Reservation availability updates & submit
  $('#resTanggal').addEventListener('change', () => {
    renderRestoranList();
    updateReservationAvailability();
  });
  $('#resJam').addEventListener('change', () => {
    renderRestoranList();
    updateReservationAvailability();
  });

  $('#reservasiForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!requireVisitor('melakukan reservasi tempat makan')) return;
    const namaRestoran = $('#resRestoName').value;
    const tanggal = $('#resTanggal').value || tanggalHariIni();
    const jamMakan = $('#resJam').value || '12:30';
    const jumlahOrang = Number($('#resOrang').value) || 0;

    openConfirm(
      'Konfirmasi Reservasi Meja',
      `Reservasi di ${namaRestoran} pada ${tanggal} jam ${jamMakan} untuk ${jumlahOrang} orang?`,
      () => {
        const res = buatReservasi({
          pemilik: state.session.username,
          namaRestoran,
          tanggal,
          jamMakan,
          jumlahOrang,
        });
        if (!res.ok) {
          showToast(res.message, 'error');
          return;
        }
        showToast(`Reservasi berhasil. ID reservasi: ${res.reservasi.id} (Meja ${res.reservasi.nomorMeja})`, 'success');
        renderRestoranList();
        updateReservationAvailability();
        renderVisitorTab();
      },
      'Ya, Reservasi'
    );
  });

  // Visitor portal tabs
  $$('[data-vtab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.visitorTab = btn.dataset.vtab;
      renderVisitorTab();
    });
  });

  // Admin topbar & nav
  $$('[data-atab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.adminTab = btn.dataset.atab;
      renderAdminPanel();
    });
  });
  $('#btnAdminLoadDemo').addEventListener('click', () => {
    muatDataDemo();
    showToast('Contoh data demo berhasil dimuat.', 'success');
    renderAdminPanel();
  });
  $('#btnBackToSite').addEventListener('click', () => {
    state.session = null;
    setSession(null);
    syncViews();
  });
  $('#btnAdminLogout').addEventListener('click', () => {
    state.session = null;
    setSession(null);
    showToast('Logout admin.', 'info');
    syncViews();
  });

  // Ticket modal actions
  $('#closeTicketModal').addEventListener('click', () => $('#ticketModal').classList.add('hidden'));
  $('#ticketModal').addEventListener('click', (e) => {
    if (e.target === $('#ticketModal')) $('#ticketModal').classList.add('hidden');
  });
  $('#btnCopyTicketCode').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(state.currentTicketCode);
      showToast(`Kode ${state.currentTicketCode} disalin.`, 'success');
    } catch {
      showToast(`Kode tiket: ${state.currentTicketCode}`, 'info');
    }
  });
  $('#btnPrintTicket').addEventListener('click', () => window.print());

  // Confirm modal actions
  $('#closeConfirmModal').addEventListener('click', closeConfirm);
  $('#btnConfirmCancel').addEventListener('click', closeConfirm);
  $('#confirmModal').addEventListener('click', (e) => {
    if (e.target === $('#confirmModal')) closeConfirm();
  });
  $('#btnConfirmOk').addEventListener('click', () => {
    const fn = state.confirmCallback;
    closeConfirm();
    if (fn) fn();
  });
}

bindEvents();
syncViews();
