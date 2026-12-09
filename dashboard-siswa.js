(function () {
'use strict';

const session = requireAuth('siswa');
if (!session) return;

// Pastikan NISN di URL sama dengan NISN siswa yang sedang login.
// Jika tidak sama (mis. siswa mengubah ?nisn= secara manual), kembalikan ke miliknya sendiri.
const ownNisn = String(session.nisn || session.username || '');
const requestedNisn = new URLSearchParams(window.location.search).get('nisn');
if (requestedNisn !== null && requestedNisn !== ownNisn) {
  const url = new URL(window.location.href);
  url.searchParams.set('nisn', ownNisn);
  window.location.replace(url.toString());
  return;
}

// Pastikan akun siswa masih ada di data dan berstatus aktif.
const ownStudent = (typeof getPortalData === 'function')
  ? getPortalData().siswas.find(item => String(item.nisn) === ownNisn && item.status !== 'Nonaktif')
  : null;
if (!ownStudent) {
  if (typeof clearCurrentSession === 'function') clearCurrentSession();
  window.location.replace('login.html');
  return;
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

const pageSections = document.querySelectorAll('.page-section');
const navLinks = document.querySelectorAll('.sidebar-nav .nav-link');

navLinks.forEach(link => {
  const href = link.getAttribute('href') || '';
  if (/^dashboard-siswa(?:-[a-z]+)?\.html$/i.test(href)) {
    link.setAttribute('href', `${href}?nisn=${encodeURIComponent(ownNisn)}`);
  }
});

function getPageKeyFromUrl() {
  const fileName = window.location.pathname.split('/').pop() || 'dashboard-siswa.html';
  if (fileName === 'dashboard-siswa-profil.html') return 'profil-saya';
  if (fileName === 'dashboard-siswa-rapor.html') return 'rapor';

  const rawHash = (window.location.hash || '').replace(/^#/, '').trim();
  if (rawHash && Array.from(pageSections).some(section => section.id === rawHash)) {
    return rawHash;
  }
  return 'presensi-saya';
}

function showPage(targetId) {
  const sectionToShow = Array.from(pageSections).some(section => section.id === targetId)
    ? targetId
    : (pageSections.length ? pageSections[0].id : '');

  if (!sectionToShow) return;

  pageSections.forEach(section => {
    const isVisible = section.id === sectionToShow;
    section.classList.toggle('is-hidden', !isVisible);
  });

  navLinks.forEach(link => {
    const linkPage = link.dataset.page || link.getAttribute('href')?.replace(/^#/, '') || '';
    const active = linkPage === sectionToShow;
    link.classList.toggle('active', active);
  });
}

async function loadPresensiSection() {
  const presensiSection = document.getElementById('presensi-saya');
  if (!presensiSection) return;

  // Jika markup presensi sudah tersedia di halaman (dashboard-siswa.html),
  // langsung render tanpa menimpa ulang agar tetap berjalan juga di protokol file://
  if (presensiSection.querySelector('#siswaHadirTotal')) {
    renderAttendanceSummary();
    return;
  }

  try {
    const response = await fetch('presensi-siswa.html');
    if (!response.ok) throw new Error('Gagal memuat file presensi');

    const html = await response.text();
    presensiSection.innerHTML = html;
    renderAttendanceSummary();
  } catch (error) {
    presensiSection.innerHTML = '<div class="alert alert-warning mb-0">Data presensi tidak dapat dimuat.</div>';
  }
}

navLinks.forEach(link => {
  link.addEventListener('click', function (event) {
    const targetId = this.getAttribute('href');
    if (!targetId || !targetId.startsWith('#')) return;

    const sectionId = targetId.substring(1);
    if (!document.getElementById(sectionId)) return;

    event.preventDefault();
    showPage(sectionId);
    window.location.hash = targetId;

    const offcanvasEl = document.getElementById('sidebarOffcanvas');
    if (window.innerWidth < 992 && offcanvasEl && window.bootstrap && bootstrap.Offcanvas.getInstance(offcanvasEl)) {
      bootstrap.Offcanvas.getInstance(offcanvasEl).hide();
    }
  });
});

window.addEventListener('hashchange', function () {
  showPage(getPageKeyFromUrl());
});

function renderAttendanceSummary() {
  const dateLabel = document.getElementById('dashboardDateLabel');
  if (dateLabel) {
    dateLabel.textContent = new Date().toLocaleDateString('id-ID', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    });
  }
  if (typeof getPortalData !== 'function') return;
  const data = getPortalData();
  const allAttendance = data.absensi || {};
  const hasAttendanceRecord = Object.prototype.hasOwnProperty.call(allAttendance, ownNisn);
  const attendance = hasAttendanceRecord ? (allAttendance[ownNisn] || {}) : {};
  const fields = [
    ['siswaHadirTotal', 'hadir'], ['siswaSakitTotal', 'sakit'],
    ['siswaIzinTotal', 'izin'], ['siswaAlpaTotal', 'alpa']
  ];
  fields.forEach(([id, key]) => {
    const element = document.getElementById(id);
    if (!element) return;
    const value = attendance[key];
    element.textContent = !hasAttendanceRecord || value === undefined || value === null || value === ''
      ? '—' : String(value);
  });
}

function gradeValue(value) {
  if (value === '' || value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 && number <= 100 ? number : null;
}

function gradeDetails(grade) {
  const item = grade || {};
  const tugas = gradeValue(item.tugas);
  const uts = gradeValue(item.uts);
  const uas = gradeValue(item.uas);
  const complete = tugas !== null && uts !== null && uas !== null;
  const akhir = complete ? Number((tugas * 0.3 + uts * 0.3 + uas * 0.4).toFixed(1)) : null;
  let predikat = '';
  let badgeClass = 'bg-secondary';
  if (complete) {
    if (akhir >= 90) { predikat = 'Sangat Baik'; badgeClass = 'bg-success'; }
    else if (akhir >= 80) { predikat = 'Baik'; badgeClass = 'bg-primary'; }
    else if (akhir >= 70) { predikat = 'Cukup'; badgeClass = 'bg-warning text-dark'; }
    else { predikat = 'Perlu Bimbingan'; badgeClass = 'bg-danger'; }
  }
  return { tugas, uts, uas, akhir, complete, predikat, badgeClass };
}

function displayGrade(value) {
  return value === null || value === undefined ? '—' : String(value);
}

function renderSiswaRaporData() {
  if (typeof getPortalData !== 'function') return;

  const data = getPortalData();
  const nisn = ownNisn;
  const siswa = data.siswas.find(item => String(item.nisn) === nisn);
  if (!siswa) return;
  const nilaiMapelObj = data.nilaiPelajaran[nisn] || {};
  const rekap = data.rekapWali[nisn] || {};
  const ekstras = Array.isArray(data.ekstrakurikuler?.[nisn]) ? data.ekstrakurikuler[nisn] : [];
  const karakter = data.karakter?.[nisn] || {};

  const namaEl = document.getElementById('sidebarUserName');
  if (namaEl) namaEl.textContent = siswa.nama;
  const topbarUser = document.getElementById('topbarUserName');
  if (topbarUser) topbarUser.textContent = siswa.nama;
  const profileName = document.getElementById('profileNamaSiswa');
  if (profileName) profileName.textContent = siswa.nama;
  const profileNisn = document.getElementById('profileNisnSiswa');
  if (profileNisn) profileNisn.textContent = 'NISN ' + siswa.nisn;

  const profileFields = {
    profileKelas: siswa.kelas || 'Belum diisi',
    profileGender: siswa.gender || 'Belum diisi',
    profileTempatTanggalLahir: siswa.tempatTanggalLahir || siswa.tanggalLahir || 'Belum diisi',
    profileAgama: siswa.agama || 'Belum diisi',
    profileAlamat: siswa.alamat || 'Belum diisi',
    profileWali: siswa.wali || 'Belum diisi',
    profilePhone: siswa.noHpWali || siswa.teleponWali || 'Belum diisi'
  };
  Object.entries(profileFields).forEach(([id, value]) => {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  });

  const badgeStatus = document.getElementById('siswaRaporStatusBadge');
  if (badgeStatus) {
    if (rekap.isLocked) {
      badgeStatus.className = 'badge bg-success';
      badgeStatus.innerHTML = '<i class="bi bi-lock-fill me-1"></i>Terkunci';
    } else {
      badgeStatus.className = 'badge bg-warning text-dark';
      badgeStatus.innerHTML = '<i class="bi bi-unlock-fill me-1"></i>Draf (Belum Dikunci)';
    }
  }

  const tbody = document.getElementById('tabelSiswaRaporBody');
  if (tbody) {
    let totalAkhir = 0;
    let count = 0;
    tbody.innerHTML = data.mapels.map((mapel, index) => {
      const detail = gradeDetails(nilaiMapelObj[mapel.kode]);
      if (detail.complete) {
        totalAkhir += detail.akhir;
        count++;
      }
      const predikat = detail.complete ? detail.predikat : 'Belum ada nilai lengkap';
      return `
        <tr>
          <td>${index + 1}</td>
          <td class="fw-semibold">${escapeHtml(mapel.nama)}</td>
          <td class="text-center">${escapeHtml(displayGrade(detail.tugas))}</td>
          <td class="text-center">${escapeHtml(displayGrade(detail.uts))}</td>
          <td class="text-center">${escapeHtml(displayGrade(detail.uas))}</td>
          <td class="text-center fw-bold text-navy">${escapeHtml(displayGrade(detail.akhir))}</td>
          <td class="text-center"><span class="badge ${detail.badgeClass}">${escapeHtml(predikat)}</span></td>
        </tr>`;
    }).join('');

    const average = document.getElementById('siswaRataRataNilai');
    if (average) average.textContent = count ? (totalAkhir / count).toFixed(1) : '—';
  }

  const tbodyEkstra = document.getElementById('tabelSiswaEkstraBody');
  if (tbodyEkstra) {
    tbodyEkstra.replaceChildren();
    if (!ekstras.length) {
      const row = document.createElement('tr');
      const cell = document.createElement('td');
      cell.colSpan = 3;
      cell.className = 'text-secondary small';
      cell.textContent = 'Belum ada catatan kegiatan ekstrakurikuler.';
      row.appendChild(cell);
      tbodyEkstra.appendChild(row);
    } else {
      ekstras.forEach(item => {
        const row = document.createElement('tr');
        [item.kegiatan, item.nilai, item.keterangan].forEach((val, idx) => {
          const cell = document.createElement('td');
          if (idx === 1) cell.className = 'text-center fw-bold text-navy';
          cell.textContent = val === null || val === undefined || val === '' ? '—' : String(val);
          row.appendChild(cell);
        });
        tbodyEkstra.appendChild(row);
      });
    }
  }

  const karakterEl = document.getElementById('siswaKarakterRingkas');
  if (karakterEl) {
    karakterEl.replaceChildren();
    const entries = [
      ['Kedisiplinan', karakter.kedisiplinan],
      ['Tanggung Jawab', karakter.tanggungJawab],
      ['Kesopanan', karakter.kesopanan]
    ].filter(([, val]) => val && String(val).trim() !== '');
    entries.forEach(([label, val]) => {
      const div = document.createElement('div');
      const strong = document.createElement('strong');
      strong.className = 'text-navy';
      strong.textContent = label + ': ';
      div.append(strong, document.createTextNode(String(val)));
      karakterEl.appendChild(div);
    });
  }

  const catatanWaliEl = document.getElementById('siswaCatatanWali');
  if (catatanWaliEl) {
    catatanWaliEl.textContent = rekap.catatanPerkembangan || 'Belum ada catatan perkembangan dari wali kelas.';
  }

  renderAttendanceSummary();
}

window.addEventListener('storage', function () {
  renderSiswaRaporData();
});

window.addEventListener('portal-data-updated', function () {
  renderSiswaRaporData();
});

loadPresensiSection();
showPage(getPageKeyFromUrl());
renderSiswaRaporData();

})();
