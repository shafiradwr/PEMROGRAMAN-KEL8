document.addEventListener('DOMContentLoaded', function () {
  const session = requireAuth('guru');
  if (!session) return;

  const appToastEl = document.getElementById('appToast');
  const toastInstance = appToastEl && window.bootstrap && window.bootstrap.Toast
    ? new bootstrap.Toast(appToastEl)
    : null;

  function showToast(message) {
    if (!appToastEl || !toastInstance) return;
    const toastBody = document.getElementById('appToastBody');
    if (toastBody) toastBody.textContent = message;
    toastInstance.show();
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[character]);
  }

  function getActiveGuru() {
    const data = getPortalData();
    return data.gurus.find(g => g.username === session.username) || null;
  }

  function hasRole(guru, role) {
    return !!guru && (Array.isArray(guru.roles) ? guru.roles.includes(role) : guru.role === role);
  }

  function isWaliForStudent(guru, student) {
    return hasRole(guru, 'wali_kelas') && !!guru.waliKelas && !!student && student.kelas === guru.waliKelas;
  }

  function isStudentRaporLocked(data, nisn) {
    return Boolean(nisn && data.rekapWali?.[nisn]?.isLocked);
  }

  function parseGradeValue(value) {
    if (value === '' || value === null || value === undefined) return null;
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 && number <= 100 ? number : null;
  }

  // Nilai akhir selalu dihitung dari komponen yang tersimpan (30% + 30% + 40%).
  function getGradeDetails(grade) {
    const item = grade || {};
    const tugas = parseGradeValue(item.tugas);
    const uts = parseGradeValue(item.uts);
    const uas = parseGradeValue(item.uas);
    const complete = tugas !== null && uts !== null && uas !== null;
    const akhir = complete ? Number((tugas * 0.3 + uts * 0.3 + uas * 0.4).toFixed(1)) : null;
    let predikat = '';
    if (akhir !== null) {
      if (akhir >= 90) predikat = 'Sangat Baik';
      else if (akhir >= 80) predikat = 'Baik';
      else if (akhir >= 70) predikat = 'Cukup';
      else predikat = 'Perlu Bimbingan';
    }
    return { tugas, uts, uas, akhir, complete, predikat };
  }

  function displayGrade(value) {
    return value === null || value === undefined ? '—' : String(value);
  }

  function fillStudentSelect(selectId, students) {
    const select = document.getElementById(selectId);
    if (!select) return;
    const previous = select.value;
    select.replaceChildren();

    if (!students.length) {
      const option = document.createElement('option');
      option.value = '';
      option.textContent = 'Tidak ada siswa yang dapat dikelola';
      option.disabled = true;
      option.selected = true;
      select.appendChild(option);
      return;
    }

    students.forEach(student => {
      const option = document.createElement('option');
      option.value = String(student.nisn);
      option.textContent = `[${student.kelas}] ${student.nama} (NISN: ${student.nisn})`;
      select.appendChild(option);
    });

    if (previous && students.some(student => String(student.nisn) === previous)) {
      select.value = previous;
    } else {
      select.selectedIndex = 0;
    }
  }

  function populateKelasAndMapelDropdowns(data, guru) {
    const kelasSelect = document.getElementById('selectKelasMapel');
    if (kelasSelect) {
      const prevKelas = kelasSelect.value;
      kelasSelect.replaceChildren();
      const allOpt = document.createElement('option');
      allOpt.value = '';
      allOpt.textContent = 'Semua Kelas';
      kelasSelect.appendChild(allOpt);
      (data.kelass || []).forEach(kelas => {
        const opt = document.createElement('option');
        opt.value = kelas.nama;
        opt.textContent = kelas.nama;
        kelasSelect.appendChild(opt);
      });
      if (prevKelas && (data.kelass || []).some(k => k.nama === prevKelas)) {
        kelasSelect.value = prevKelas;
      }
    }

    const mapelSelect = document.getElementById('selectMapelForm');
    if (mapelSelect) {
      const prevMapel = mapelSelect.value;
      mapelSelect.replaceChildren();
      (data.mapels || []).forEach(mapel => {
        const opt = document.createElement('option');
        opt.value = mapel.kode;
        opt.textContent = `${mapel.nama} (${mapel.kode})`;
        mapelSelect.appendChild(opt);
      });
      const canTeach = hasRole(guru, 'guru_mapel') && !!guru.mapelKode && guru.mapelKode !== 'WALI';
      if (canTeach && (data.mapels || []).some(m => m.kode === guru.mapelKode)) {
        mapelSelect.value = guru.mapelKode;
      } else if (prevMapel && (data.mapels || []).some(m => m.kode === prevMapel)) {
        mapelSelect.value = prevMapel;
      }
      mapelSelect.disabled = true;
    }
  }

  function refreshMapelStudentDropdown() {
    const data = getPortalData();
    const selectedKelas = document.getElementById('selectKelasMapel')?.value || '';
    const siswaAktif = (data.siswas || []).filter(student =>
      student.status !== 'Nonaktif' && (!selectedKelas || student.kelas === selectedKelas)
    );
    fillStudentSelect('selectSiswaMapel', siswaAktif);
  }

  function normalizeActivityName(value) {
    return String(value || '')
      .toLocaleLowerCase('id-ID')
      .replace(/\(wajib\)/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  function getAuthorizedActivities(guru) {
    return (guru && Array.isArray(guru.pembina) ? guru.pembina : []).map(name => {
      const cleaned = String(name || '').trim();
      return /^pramuka$/i.test(cleaned) ? 'Pramuka (Wajib)' : cleaned;
    }).filter(Boolean);
  }

  function getActivityMembers(data, activity) {
    if (!activity) return [];
    const membership = data.anggotaEkstrakurikuler && typeof data.anggotaEkstrakurikuler === 'object'
      ? data.anggotaEkstrakurikuler
      : {};
    const entry = Object.entries(membership).find(([name]) =>
      normalizeActivityName(name) === normalizeActivityName(activity)
    );
    const memberNisns = entry && Array.isArray(entry[1]) ? entry[1].map(String) : [];
    return data.siswas.filter(student =>
      student.status !== 'Nonaktif' && memberNisns.includes(String(student.nisn))
    );
  }

  function updateEkstraMembershipNotice(activity) {
    const notice = document.getElementById('noticeEkstraMembership');
    if (!notice) return;
    const members = getActivityMembers(getPortalData(), activity);
    const icon = document.createElement('i');
    icon.className = 'bi bi-info-circle me-1';
    notice.replaceChildren(icon);
    if (activity) {
      const count = document.createElement('strong');
      count.textContent = `${members.length} peserta terdaftar`;
      notice.append(count, document.createTextNode(` pada ${activity}. Daftar ini dikelola admin melalui menu Peserta Ekstrakurikuler.`));
    } else {
      notice.append(document.createTextNode('Pilih kegiatan terlebih dahulu. Daftar siswa hanya menampilkan peserta yang didaftarkan admin.'));
    }
  }

  function refreshEkstraStudentDropdown() {
    const data = getPortalData();
    const activity = document.getElementById('inputEkstraNama')?.value || '';
    fillStudentSelect('selectSiswaEkstra', getActivityMembers(data, activity));
    updateEkstraMembershipNotice(activity);
    hydrateEkstraForm();
  }

  function fillActivitySelect() {
    const select = document.getElementById('inputEkstraNama');
    if (!select) return;
    const previous = select.value;
    const activities = getAuthorizedActivities(getActiveGuru());
    select.replaceChildren();

    if (!activities.length) {
      const option = document.createElement('option');
      option.value = '';
      option.textContent = 'Tidak ada kegiatan yang ditugaskan';
      option.disabled = true;
      option.selected = true;
      select.appendChild(option);
      return;
    }

    activities.forEach(activity => {
      const option = document.createElement('option');
      option.value = activity;
      option.textContent = activity;
      select.appendChild(option);
    });
    select.value = activities.includes(previous) ? previous : activities[0];
  }

  function populateSiswaDropdowns() {
    const data = getPortalData();
    const guru = getActiveGuru();
    const isWali = hasRole(guru, 'wali_kelas');
    const isPembina = getAuthorizedActivities(guru).length > 0;
    const siswaAktif = data.siswas.filter(student => student.status !== 'Nonaktif');
    const siswaWali = isWali ? siswaAktif.filter(student => student.kelas === guru.waliKelas) : [];

    populateKelasAndMapelDropdowns(data, guru);
    refreshMapelStudentDropdown();
    fillStudentSelect('selectSiswaAbsensi', siswaWali);
    fillStudentSelect('selectSiswaKarakter', siswaWali);
    fillStudentSelect('selectSiswaRekap', siswaWali);
    fillStudentSelect('selectSiswaCetakRapor', siswaWali);
    fillActivitySelect();
    const selectedActivity = document.getElementById('inputEkstraNama')?.value || '';
    fillStudentSelect('selectSiswaEkstra', isPembina ? getActivityMembers(data, selectedActivity) : []);
    updateEkstraMembershipNotice(selectedActivity);
  }

  function hydrateAbsensiForm() {
    const nisn = document.getElementById('selectSiswaAbsensi')?.value;
    const data = getPortalData();
    const guru = getActiveGuru();
    const isWali = hasRole(guru, 'wali_kelas');
    const locked = isStudentRaporLocked(data, nisn);
    const attendance = nisn ? (data.absensi?.[nisn] || {}) : {};
    [['inputHadir', 'hadir'], ['inputSakit', 'sakit'], ['inputIzin', 'izin'], ['inputAlpa', 'alpa']]
      .forEach(([id, key]) => {
        const input = document.getElementById(id);
        if (!input) return;
        input.value = attendance[key] === undefined || attendance[key] === null ? '' : attendance[key];
        input.disabled = !isWali || locked;
      });
    const submitBtn = document.querySelector('#formAbsensiWali button[type="submit"]');
    if (submitBtn) submitBtn.disabled = !isWali || !nisn || locked;
  }

  function hydrateKarakterForm() {
    const nisn = document.getElementById('selectSiswaKarakter')?.value;
    const data = getPortalData();
    const guru = getActiveGuru();
    const isWali = hasRole(guru, 'wali_kelas');
    const locked = isStudentRaporLocked(data, nisn);
    const notes = nisn ? (data.karakter?.[nisn] || {}) : {};
    [['inputKarakterDisiplin', 'kedisiplinan'], ['inputKarakterTanggungJawab', 'tanggungJawab'], ['inputKarakterSopan', 'kesopanan']]
      .forEach(([id, key]) => {
        const input = document.getElementById(id);
        if (!input) return;
        input.value = notes[key] || '';
        input.disabled = !isWali || locked;
      });
    const submitBtn = document.querySelector('#formKarakterWali button[type="submit"]');
    if (submitBtn) submitBtn.disabled = !isWali || !nisn || locked;
  }

  function hydrateEkstraForm() {
    const nisn = document.getElementById('selectSiswaEkstra')?.value;
    const activitySelect = document.getElementById('inputEkstraNama');
    const data = getPortalData();
    const guru = getActiveGuru();
    const hasActivities = getAuthorizedActivities(guru).length > 0;
    const locked = isStudentRaporLocked(data, nisn);
    const chosenActivity = activitySelect?.value || '';
    const records = nisn && Array.isArray(data.ekstrakurikuler?.[nisn]) ? data.ekstrakurikuler[nisn] : [];
    const record = records.find(item => normalizeActivityName(item.kegiatan) === normalizeActivityName(chosenActivity));
    const nilai = document.getElementById('inputEkstraNilai');
    const predikat = document.getElementById('inputEkstraPredikat');
    const keterangan = document.getElementById('inputEkstraKet');
    const submitBtn = document.querySelector('#formEkstraPembina button[type="submit"]');

    if (nilai) {
      nilai.value = record?.nilai || '';
      nilai.disabled = !hasActivities || !nisn || locked;
    }
    if (predikat) {
      predikat.value = record?.predikat || (nilai?.value === 'A' ? 'Sangat Baik' : nilai?.value === 'B' ? 'Baik' : nilai?.value === 'C' ? 'Cukup' : '');
    }
    if (keterangan) {
      keterangan.value = record?.keterangan || '';
      keterangan.disabled = !hasActivities || !nisn || locked;
    }
    if (submitBtn) submitBtn.disabled = !hasActivities || !nisn || locked;
  }

  function renderRekapChecklist(nisn) {
    const data = getPortalData();
    const container = document.getElementById('containerChecklist5Mapel');
    if (!container) return;
    const grades = nisn ? (data.nilaiPelajaran[nisn] || {}) : {};
    container.innerHTML = data.mapels.map(mapel => {
      const details = getGradeDetails(grades[mapel.kode]);
      return `
        <div class="col-md-4 col-6">
          <div class="border rounded-3 p-2 bg-white d-flex align-items-center justify-content-between">
            <div>
              <div class="fw-semibold small">${escapeHtml(mapel.nama)}</div>
              <div class="text-secondary opacity-75" style="font-size:0.75rem;">${escapeHtml(mapel.pengampu || 'Belum ditentukan')}</div>
            </div>
            <div>${details.complete
              ? '<span class="badge bg-success"><i class="bi bi-check-circle me-1"></i>Lengkap</span>'
              : '<span class="badge bg-warning text-dark"><i class="bi bi-clock me-1"></i>Belum</span>'}</div>
          </div>
        </div>`;
    }).join('');
  }

  function hydrateRekapForm(syncPrintSelect) {
    const nisn = document.getElementById('selectSiswaRekap')?.value || '';
    if (syncPrintSelect !== false) {
      const cetakSelect = document.getElementById('selectSiswaCetakRapor');
      if (cetakSelect && nisn && Array.from(cetakSelect.options).some(opt => opt.value === nisn)) {
        cetakSelect.value = nisn;
      }
    }

    const data = getPortalData();
    const guru = getActiveGuru();
    const isWali = hasRole(guru, 'wali_kelas');
    const rekap = nisn ? (data.rekapWali?.[nisn] || {}) : {};
    const catatan = document.getElementById('inputCatatanPerkembanganWali');
    const btnSimpanCatatan = document.getElementById('btnSimpanCatatanWali');
    if (catatan) {
      catatan.value = rekap.catatanPerkembangan || '';
      catatan.disabled = !isWali || !nisn || !!rekap.isLocked;
    }
    if (btnSimpanCatatan) {
      btnSimpanCatatan.disabled = !isWali || !nisn || !!rekap.isLocked;
    }

    renderRekapChecklist(nisn);
    const badge = document.getElementById('badgeLockStateWaliView');
    const button = document.getElementById('btnToggleLockRapor');
    if (badge && button) {
      if (rekap.isLocked) {
        badge.className = 'badge bg-danger fs-6 px-3 py-2';
        badge.innerHTML = '<i class="bi bi-lock-fill me-1"></i>TERKUNCI (Data Rapor Read-Only)';
        button.className = 'btn btn-outline-success py-2 px-4 fw-bold';
        button.innerHTML = '<i class="bi bi-unlock-fill me-1"></i>Buka Kunci Data Rapor';
      } else {
        badge.className = 'badge bg-success fs-6 px-3 py-2';
        badge.innerHTML = '<i class="bi bi-unlock-fill me-1"></i>TERBUKA (Guru Mapel Dapat Mengisi)';
        button.className = 'btn btn-danger py-2 px-4 fw-bold';
        button.innerHTML = '<i class="bi bi-lock-fill me-1"></i>Kunci Data Rapor Sekarang';
      }
      button.disabled = !isWali || !nisn;
    }

    if (nisn) {
      renderPrintableRaporData(nisn);
    }
  }

  function updateNilaiSaveStatusBadge(savedObj) {
    const badge = document.getElementById('nilaiSaveStatusBadge');
    if (!badge) return;
    const tugasIn = parseGradeValue(document.getElementById('inputNilaiTugas')?.value ?? '');
    const utsIn = parseGradeValue(document.getElementById('inputNilaiUTS')?.value ?? '');
    const uasIn = parseGradeValue(document.getElementById('inputNilaiUAS')?.value ?? '');
    const savedDetail = getGradeDetails(savedObj);

    if (savedDetail.complete && tugasIn === savedDetail.tugas && utsIn === savedDetail.uts && uasIn === savedDetail.uas) {
      badge.textContent = '• Tersimpan';
      badge.style.background = '#e6f4ea';
      badge.style.color = '#1e6b38';
    } else {
      badge.textContent = '• Belum disimpan';
      badge.style.background = 'rgba(111, 150, 255, 0.14)';
      badge.style.color = '#1f4f9e';
    }
  }

  function updateActiveUserView() {
    const guru = getActiveGuru();
    if (!guru) {
      clearCurrentSession();
      window.location.href = 'login.html';
      return;
    }
    const data = getPortalData();
    const isWali = hasRole(guru, 'wali_kelas');
    const canTeach = hasRole(guru, 'guru_mapel') && !!guru.mapelKode && guru.mapelKode !== 'WALI';

    // Sembunyikan menu dan panel yang tidak sesuai dengan penugasan akun.
    document.querySelectorAll('[data-role-required]').forEach(element => {
      const requiredRole = element.dataset.roleRequired;
      const allowed = requiredRole === 'guru_mapel' ? canTeach : hasRole(guru, requiredRole);
      element.classList.toggle('role-hidden', !allowed);
    });

    // Ringkasan menyesuaikan akun: wali kelas melihat jumlah siswa di kelasnya;
    // guru mapel/pembina melihat jumlah seluruh siswa aktif.
    const statJumlahSiswaKelas = document.getElementById('statJumlahSiswaKelas');
    const statLabelSiswaKelas = document.getElementById('statLabelSiswaKelas');
    if (statJumlahSiswaKelas) {
      const siswaTerhitung = isWali
        ? data.siswas.filter(siswa => siswa.kelas === guru.waliKelas && siswa.status !== 'Nonaktif').length
        : data.siswas.filter(siswa => siswa.status !== 'Nonaktif').length;
      statJumlahSiswaKelas.textContent = siswaTerhitung;
    }
    if (statLabelSiswaKelas) {
      statLabelSiswaKelas.textContent = isWali ? `Siswa Kelas ${guru.waliKelas}` : 'Total Siswa Aktif';
    }

    const rolesLabel = [];
    if (canTeach) rolesLabel.push(`Guru ${guru.mapelKode}`);
    if (isWali) rolesLabel.push(`Wali Kelas ${guru.waliKelas}`);
    (guru.pembina || []).forEach(kegiatan => rolesLabel.push(`Pembina ${kegiatan}`));

    // Update Sidebar & Topbar UI
    document.getElementById('sidebarRoleTitle').textContent = rolesLabel.join(' • ') || 'Guru';
    document.getElementById('sidebarUserName').textContent = guru.nama;

    const noticeHeader = document.getElementById('activeRoleNoticeHeader');
    const noticeSub = document.getElementById('activeRoleNoticeSub');

    noticeHeader.textContent = `Akun Aktif: ${guru.nama} — ${rolesLabel.join(' • ') || 'Guru'}`;
    const descriptions = [];
    if (canTeach) descriptions.push(`menginput nilai ${guru.mapel || guru.mapelKode}`);
    if (isWali) descriptions.push(`mengelola kelas ${guru.waliKelas}, absensi, catatan karakter, rekap, penguncian, dan cetak rapor`);
    if ((guru.pembina || []).length) descriptions.push(`menilai kegiatan ${guru.pembina.join(', ')}`);
    noticeSub.textContent = descriptions.length
      ? `Kewenangan akun ini: ${descriptions.join('; ')}. Kewenangan guru mata pelajaran tetap terbatas pada mata pelajaran yang diampu.`
      : 'Akun ini belum memiliki penugasan yang dapat dikelola di dashboard.';

    const noticeWaliOnlyAbsensi = document.getElementById('noticeWaliOnlyAbsensi');
    if (noticeWaliOnlyAbsensi && isWali) {
      noticeWaliOnlyAbsensi.textContent = `Daftar siswa dibatasi pada kelas ${guru.waliKelas}. Perubahan absensi dan karakter tersimpan untuk siswa yang dipilih.`;
    }

    const selectWaliControls = document.querySelectorAll('#selectSiswaAbsensi, #selectSiswaKarakter, #selectSiswaRekap, #selectSiswaCetakRapor');
    selectWaliControls.forEach(el => {
      el.disabled = !isWali;
      el.style.cursor = isWali ? 'pointer' : 'not-allowed';
    });

    const extraSelectControls = document.querySelectorAll('#inputEkstraNama, #selectSiswaEkstra');
    extraSelectControls.forEach(el => {
      el.disabled = !(guru.pembina && guru.pembina.length);
      el.style.cursor = el.disabled ? 'not-allowed' : 'pointer';
    });

    populateSiswaDropdowns();
    refreshDashboardData();
    hydrateAbsensiForm();
    hydrateKarakterForm();
    hydrateEkstraForm();
    hydrateRekapForm();
  }

  function refreshDashboardData() {
    const data = getPortalData();
    const activeGuru = getActiveGuru();
    if (!activeGuru) return;
    const isWali = hasRole(activeGuru, 'wali_kelas');
    const canTeach = hasRole(activeGuru, 'guru_mapel') && !!activeGuru.mapelKode && activeGuru.mapelKode !== 'WALI';

    const mapelSiswaNisn = document.getElementById('selectSiswaMapel')?.value || '';
    const waliSiswaNisn = document.getElementById('selectSiswaRekap')?.value || '';
    const summaryReferenceNisn = isWali ? (waliSiswaNisn || mapelSiswaNisn) : mapelSiswaNisn;

    const refNilai = summaryReferenceNisn ? (data.nilaiPelajaran[summaryReferenceNisn] || {}) : {};
    const jumlahMapelTerisi = data.mapels.filter(mapel => getGradeDetails(refNilai[mapel.kode]).complete).length;
    const statMapelTerisi = document.getElementById('statMapelTerisi');
    if (statMapelTerisi) statMapelTerisi.textContent = `${jumlahMapelTerisi} / ${data.mapels.length}`;

    const refStudent = summaryReferenceNisn
      ? (data.siswas || []).find(s => String(s.nisn) === String(summaryReferenceNisn))
      : null;
    const refStudentName = refStudent ? refStudent.nama : 'Siswa';
    const summaryLockData = summaryReferenceNisn ? (data.rekapWali[summaryReferenceNisn] || { isLocked: false }) : { isLocked: false };
    const summaryIsLocked = !!summaryLockData.isLocked;

    // Update Lock Badges pada banner atas & ringkasan (menyertakan nama siswa agar tidak ambigu)
    const activeLockStatusBadge = document.getElementById('activeLockStatusBadge');
    if (activeLockStatusBadge) {
      if (summaryIsLocked) {
        activeLockStatusBadge.className = 'badge bg-danger text-white px-3 py-2 fw-semibold';
        activeLockStatusBadge.innerHTML = `<i class="bi bi-lock-fill me-1"></i>Rapor ${escapeHtml(refStudentName)}: Terkunci (Read-Only)`;
      } else {
        activeLockStatusBadge.className = 'badge bg-gold text-navy px-3 py-2 fw-semibold';
        activeLockStatusBadge.innerHTML = `<i class="bi bi-unlock-fill me-1"></i>Rapor ${escapeHtml(refStudentName)}: Terbuka (Dapat Diisi)`;
      }
    }

    const statStatusKunci = document.getElementById('statStatusKunci');
    if (statStatusKunci) {
      if (isWali && activeGuru.waliKelas) {
        const kelasSiswa = (data.siswas || []).filter(s => s.kelas === activeGuru.waliKelas && s.status !== 'Nonaktif');
        const lockedCount = kelasSiswa.filter(s => isStudentRaporLocked(data, s.nisn)).length;
        statStatusKunci.textContent = `${lockedCount} / ${kelasSiswa.length} Terkunci`;
      } else {
        statStatusKunci.textContent = summaryIsLocked ? 'Terkunci 🔒' : 'Terbuka 🔓';
      }
    }

    // Mapel Permission & Lock Check khusus siswa yang dipilih di Form Input Nilai
    const siswaNilai = mapelSiswaNisn ? (data.nilaiPelajaran[mapelSiswaNisn] || {}) : {};
    const mapelLockData = mapelSiswaNisn ? (data.rekapWali[mapelSiswaNisn] || { isLocked: false }) : { isLocked: false };
    const isMapelStudentLocked = !!mapelLockData.isLocked;

    const selectedFormMapelKode = document.getElementById('selectMapelForm')?.value || activeGuru.mapelKode || 'IPA';
    const isAuthorOfSelectedMapel = canTeach && activeGuru.mapelKode === selectedFormMapelKode;

    const mapelPermissionAlert = document.getElementById('mapelPermissionAlert');
    const noticeLockBannerGuru = document.getElementById('noticeLockBannerGuru');
    const btnSimpanNilaiMapel = document.getElementById('btnSimpanNilaiMapel');
    const btnResetNilaiMapel = document.getElementById('btnResetNilaiMapel');
    const inputsNilai = document.querySelectorAll('#formInputNilaiMapel .input-hitung');

    if (noticeLockBannerGuru) {
      noticeLockBannerGuru.classList.toggle('d-none', !isMapelStudentLocked);
    }

    if (!isAuthorOfSelectedMapel) {
      if (mapelPermissionAlert) {
        mapelPermissionAlert.className = 'alert alert-warning py-2 px-3 mb-0 small w-100';
        mapelPermissionAlert.textContent = !canTeach
          ? 'Akun ini tidak memiliki penugasan mata pelajaran untuk menginput nilai.'
          : `Akun Anda hanya dapat mengedit nilai ${activeGuru.mapel || activeGuru.mapelKode}. (Read-only)`;
      }
      inputsNilai.forEach(i => { i.disabled = true; });
      if (btnSimpanNilaiMapel) btnSimpanNilaiMapel.disabled = true;
      if (btnResetNilaiMapel) btnResetNilaiMapel.disabled = true;
    } else if (isMapelStudentLocked || !mapelSiswaNisn) {
      if (mapelPermissionAlert) {
        mapelPermissionAlert.className = 'alert alert-danger py-2 px-3 mb-0 small w-100';
        mapelPermissionAlert.textContent = isMapelStudentLocked
          ? 'Nilai telah dikunci oleh wali kelas yang bertanggung jawab atas siswa ini.'
          : 'Pilih siswa terlebih dahulu.';
      }
      inputsNilai.forEach(i => { i.disabled = true; });
      if (btnSimpanNilaiMapel) btnSimpanNilaiMapel.disabled = true;
      if (btnResetNilaiMapel) btnResetNilaiMapel.disabled = true;
    } else {
      if (mapelPermissionAlert) {
        mapelPermissionAlert.className = 'alert alert-info py-2 px-3 mb-0 small w-100';
        mapelPermissionAlert.textContent = `Akun ${activeGuru.nama} berwenang mengedit nilai ${selectedFormMapelKode}.`;
      }
      inputsNilai.forEach(i => { i.disabled = false; });
      if (btnSimpanNilaiMapel) btnSimpanNilaiMapel.disabled = false;
      if (btnResetNilaiMapel) btnResetNilaiMapel.disabled = false;
    }

    // Populate Grade inputs if exist
    const currentNilaiObj = siswaNilai[selectedFormMapelKode] || {};
    document.getElementById('inputNilaiTugas').value = currentNilaiObj.tugas ?? '';
    document.getElementById('inputNilaiUTS').value = currentNilaiObj.uts ?? '';
    document.getElementById('inputNilaiUAS').value = currentNilaiObj.uas ?? '';
    hitungNilaiAkhir();
    updateNilaiSaveStatusBadge(currentNilaiObj);

    // Render Preview Table Mapel for Siswa
    const tbodyPreviewMapel = document.getElementById('tabelPreviewMapelSiswa');
    if (tbodyPreviewMapel) {
      tbodyPreviewMapel.innerHTML = data.mapels.map(m => {
        const detail = getGradeDetails(siswaNilai[m.kode]);
        const isCurrentActive = m.kode === selectedFormMapelKode;
        return `
          <tr class="${isCurrentActive ? 'table-warning' : ''}">
            <td class="fw-bold">${escapeHtml(m.nama)} (${escapeHtml(m.kode)})</td>
            <td>${escapeHtml(m.pengampu || 'Belum ditentukan')}</td>
            <td class="text-center">${escapeHtml(displayGrade(detail.tugas))}</td>
            <td class="text-center">${escapeHtml(displayGrade(detail.uts))}</td>
            <td class="text-center">${escapeHtml(displayGrade(detail.uas))}</td>
            <td class="text-center fw-bold text-navy">${escapeHtml(displayGrade(detail.akhir))}</td>
            <td class="text-center">
              <span class="badge ${detail.complete ? 'bg-success' : 'bg-secondary'}">
                ${detail.complete ? 'Lengkap' : 'Belum Lengkap'}
              </span>
            </td>
          </tr>
        `;
      }).join('');
    }

    // Checklist & Cetak Rapor mengikuti siswa kelas wali (jika akun adalah wali kelas).
    const cetakNisn = document.getElementById('selectSiswaCetakRapor')?.value || waliSiswaNisn || mapelSiswaNisn;
    renderRekapChecklist(waliSiswaNisn || mapelSiswaNisn);
    renderPrintableRaporData(cetakNisn);
  }

  function hitungNilaiAkhir() {
    const tugasVal = parseGradeValue(document.getElementById('inputNilaiTugas')?.value ?? '');
    const utsVal = parseGradeValue(document.getElementById('inputNilaiUTS')?.value ?? '');
    const uasVal = parseGradeValue(document.getElementById('inputNilaiUAS')?.value ?? '');

    const elemCalc = document.getElementById('inputNilaiAkhirCalc');
    const bdTugas = document.getElementById('summaryBreakdownTugas');
    const bdUts = document.getElementById('summaryBreakdownUTS');
    const bdUas = document.getElementById('summaryBreakdownUAS');
    const hintEl = document.getElementById('summaryStudentHint');

    if (bdTugas) bdTugas.textContent = tugasVal !== null ? (tugasVal * 0.3).toFixed(1) : '—';
    if (bdUts) bdUts.textContent = utsVal !== null ? (utsVal * 0.3).toFixed(1) : '—';
    if (bdUas) bdUas.textContent = uasVal !== null ? (uasVal * 0.4).toFixed(1) : '—';

    const data = getPortalData();
    const nisn = document.getElementById('selectSiswaMapel')?.value || '';
    const mapelKode = document.getElementById('selectMapelForm')?.value || '';
    const student = (data.siswas || []).find(s => String(s.nisn) === String(nisn));
    if (hintEl) {
      hintEl.textContent = student
        ? `Terhubung ke: ${student.nama} (${student.kelas})`
        : 'Pilih siswa untuk melihat rincian perhitungan bobot nilai.';
    }

    updateNilaiSaveStatusBadge(nisn ? data.nilaiPelajaran?.[nisn]?.[mapelKode] : null);

    if (!elemCalc) return;
    if (tugasVal === null || utsVal === null || uasVal === null) {
      elemCalc.value = '—';
      return;
    }
    elemCalc.value = (tugasVal * 0.3 + utsVal * 0.3 + uasVal * 0.4).toFixed(1);
  }

  document.querySelectorAll('.input-hitung').forEach(inp => {
    inp.addEventListener('input', hitungNilaiAkhir);
  });

  const btnResetNilaiMapel = document.getElementById('btnResetNilaiMapel');
  if (btnResetNilaiMapel) {
    btnResetNilaiMapel.addEventListener('click', function () {
      refreshDashboardData();
      showToast('Input nilai dikembalikan ke data tersimpan.');
    });
  }

  const selectKelasMapel = document.getElementById('selectKelasMapel');
  if (selectKelasMapel) {
    selectKelasMapel.addEventListener('change', function () {
      refreshMapelStudentDropdown();
      refreshDashboardData();
    });
  }

  const selectSiswaMapel = document.getElementById('selectSiswaMapel');
  if (selectSiswaMapel) selectSiswaMapel.addEventListener('change', refreshDashboardData);

  const selectMapelForm = document.getElementById('selectMapelForm');
  if (selectMapelForm) selectMapelForm.addEventListener('change', refreshDashboardData);

  const selectSiswaAbsensi = document.getElementById('selectSiswaAbsensi');
  if (selectSiswaAbsensi) selectSiswaAbsensi.addEventListener('change', hydrateAbsensiForm);

  const selectSiswaEkstra = document.getElementById('selectSiswaEkstra');
  if (selectSiswaEkstra) selectSiswaEkstra.addEventListener('change', hydrateEkstraForm);

  const selectEkstraNama = document.getElementById('inputEkstraNama');
  if (selectEkstraNama) selectEkstraNama.addEventListener('change', refreshEkstraStudentDropdown);

  const selectEkstraNilai = document.getElementById('inputEkstraNilai');
  if (selectEkstraNilai) selectEkstraNilai.addEventListener('change', function () {
    const predikat = document.getElementById('inputEkstraPredikat');
    if (predikat) predikat.value = this.value === 'A' ? 'Sangat Baik' : this.value === 'B' ? 'Baik' : this.value === 'C' ? 'Cukup' : '';
  });

  const selectSiswaKarakter = document.getElementById('selectSiswaKarakter');
  if (selectSiswaKarakter) selectSiswaKarakter.addEventListener('change', hydrateKarakterForm);

  const selectSiswaRekap = document.getElementById('selectSiswaRekap');
  if (selectSiswaRekap) {
    selectSiswaRekap.addEventListener('change', function () {
      hydrateRekapForm(true);
      refreshDashboardData();
    });
  }

  const selectSiswaCetakRapor = document.getElementById('selectSiswaCetakRapor');
  if (selectSiswaCetakRapor) {
    selectSiswaCetakRapor.addEventListener('change', function () {
      const nisn = this.value;
      const rekapSelect = document.getElementById('selectSiswaRekap');
      if (rekapSelect && nisn && Array.from(rekapSelect.options).some(opt => opt.value === nisn)) {
        rekapSelect.value = nisn;
        hydrateRekapForm(false);
      }
      renderPrintableRaporData(nisn);
      refreshDashboardData();
    });
  }

  // 2. Submit Nilai Mapel (Guru Mapel)
  const formInputNilaiMapel = document.getElementById('formInputNilaiMapel');
  if (formInputNilaiMapel) {
    formInputNilaiMapel.addEventListener('submit', function (e) {
      e.preventDefault();
      const data = getPortalData();
      const siswaNisn = document.getElementById('selectSiswaMapel').value;
      const mapelKode = document.getElementById('selectMapelForm').value;
      const activeGuru = getActiveGuru();
      if (!siswaNisn) {
        showToast('Pilih siswa terlebih dahulu.');
        return;
      }

      if (!hasRole(activeGuru, 'guru_mapel') || !activeGuru.mapelKode || activeGuru.mapelKode !== mapelKode) {
        showToast('Akun ini tidak memiliki kewenangan untuk menginput nilai mata pelajaran tersebut.');
        refreshDashboardData();
        return;
      }

      if (isStudentRaporLocked(data, siswaNisn)) {
        showToast('Nilai tidak dapat diubah karena rapor siswa sudah dikunci oleh wali kelas.');
        refreshDashboardData();
        return;
      }

      const tugas = parseGradeValue(document.getElementById('inputNilaiTugas').value);
      const uts = parseGradeValue(document.getElementById('inputNilaiUTS').value);
      const uas = parseGradeValue(document.getElementById('inputNilaiUAS').value);
      if ([tugas, uts, uas].some(value => value === null)) {
        showToast('Nilai tugas, UTS, dan UAS wajib diisi dengan angka 0 sampai 100.');
        return;
      }
      const akhir = parseFloat((tugas * 0.3 + uts * 0.3 + uas * 0.4).toFixed(1));

      if (!data.nilaiPelajaran[siswaNisn]) data.nilaiPelajaran[siswaNisn] = {};
      data.nilaiPelajaran[siswaNisn][mapelKode] = { tugas, uts, uas, akhir, status: 'Lengkap' };

      savePortalData(data);
      refreshDashboardData();
      showToast(`Nilai ${mapelKode} berhasil disimpan.`);
    });
  }

  // 3. Submit Absensi, Ekstrakurikuler, Karakter (Wali Kelas & Pembina)
  const formAbsensiWali = document.getElementById('formAbsensiWali');
  if (formAbsensiWali) {
    formAbsensiWali.addEventListener('submit', function (e) {
      e.preventDefault();
      const data = getPortalData();
      const siswaNisn = document.getElementById('selectSiswaAbsensi').value;
      const activeGuru = getActiveGuru();
      const siswaTerpilih = data.siswas.find(siswa => siswa.nisn === siswaNisn);
      if (!isWaliForStudent(activeGuru, siswaTerpilih)) {
        showToast('Akun ini hanya dapat mengelola absensi kelas yang menjadi tanggung jawab wali kelas.');
        return;
      }
      if (isStudentRaporLocked(data, siswaNisn)) {
        showToast('Rapor siswa sedang terkunci. Buka kunci rapor terlebih dahulu di menu Rekap & Kunci Rapor.');
        hydrateAbsensiForm();
        return;
      }

      const rawValues = ['inputHadir', 'inputSakit', 'inputIzin', 'inputAlpa'].map(id => document.getElementById(id).value);
      const values = rawValues.map(value => value.trim() === '' ? NaN : Number(value));
      if (!siswaNisn || values.some(value => !Number.isInteger(value) || value < 0)) {
        showToast('Semua data absensi wajib berupa bilangan bulat 0 atau lebih.');
        return;
      }
      const [hadir, sakit, izin, alpa] = values;
      data.absensi[siswaNisn] = { ...(data.absensi[siswaNisn] || {}), hadir, sakit, izin, alpa };
      savePortalData(data);
      hydrateAbsensiForm();
      refreshDashboardData();
      showToast('Data absensi berhasil disimpan.');
    });
  }

  const formEkstraPembina = document.getElementById('formEkstraPembina');
  if (formEkstraPembina) {
    formEkstraPembina.addEventListener('submit', function (e) {
      e.preventDefault();
      const data = getPortalData();
      const siswaNisn = document.getElementById('selectSiswaEkstra')?.value || '';
      const activeGuru = getActiveGuru();
      const siswaTerpilih = data.siswas.find(siswa => siswa.nisn === siswaNisn);
      const kegiatan = document.getElementById('inputEkstraNama').value;
      const bolehMembina = getAuthorizedActivities(activeGuru).some(nama =>
        normalizeActivityName(nama) === normalizeActivityName(kegiatan)
      );
      const pesertaTerdaftar = getActivityMembers(data, kegiatan).some(student => String(student.nisn) === String(siswaNisn));
      if (!activeGuru || !activeGuru.pembina || !activeGuru.pembina.length || !bolehMembina || !siswaTerpilih || !pesertaTerdaftar) {
        showToast('Pastikan kegiatan adalah tugas Anda dan siswa terdaftar sebagai peserta kegiatan tersebut. Jika belum, minta admin memperbarui daftar peserta.');
        return;
      }
      if (isStudentRaporLocked(data, siswaNisn)) {
        showToast('Nilai ekstrakurikuler tidak dapat diubah karena rapor siswa sudah dikunci oleh wali kelas.');
        hydrateEkstraForm();
        return;
      }

      const nilai = document.getElementById('inputEkstraNilai').value;
      const predikat = document.getElementById('inputEkstraPredikat').value;
      const keterangan = document.getElementById('inputEkstraKet').value.trim();
      if (!siswaNisn || !kegiatan.trim() || !nilai || !predikat || !keterangan) {
        showToast('Pilih siswa, kegiatan, nilai, predikat, dan keterangan ekstrakurikuler.');
        return;
      }

      if (!data.ekstrakurikuler || typeof data.ekstrakurikuler !== 'object') {
        data.ekstrakurikuler = {};
      }

      const daftarEkstra = Array.isArray(data.ekstrakurikuler[siswaNisn])
        ? data.ekstrakurikuler[siswaNisn]
        : [];
      const kegiatanBersih = kegiatan.trim();
      const indeksKegiatan = daftarEkstra.findIndex(item =>
        normalizeActivityName(item.kegiatan) === normalizeActivityName(kegiatanBersih)
      );
      const penilaianBaru = {
        kegiatan: kegiatanBersih,
        nilai,
        predikat,
        keterangan
      };

      if (indeksKegiatan >= 0) {
        daftarEkstra[indeksKegiatan] = penilaianBaru;
      } else {
        daftarEkstra.push(penilaianBaru);
      }
      data.ekstrakurikuler[siswaNisn] = daftarEkstra;

      savePortalData(data);
      hydrateEkstraForm();
      refreshDashboardData();
      showToast('Nilai ekstrakurikuler berhasil disimpan.');
    });
  }

  const formKarakterWali = document.getElementById('formKarakterWali');
  if (formKarakterWali) {
    formKarakterWali.addEventListener('submit', function (e) {
      e.preventDefault();
      const data = getPortalData();
      const siswaNisn = document.getElementById('selectSiswaKarakter')?.value || '';
      const activeGuru = getActiveGuru();
      const siswaTerpilih = data.siswas.find(siswa => siswa.nisn === siswaNisn);
      if (!isWaliForStudent(activeGuru, siswaTerpilih)) {
        showToast(`Hanya wali kelas ${activeGuru?.waliKelas || 'yang ditugaskan'} yang boleh mengubah catatan karakter kelas tersebut.`);
        return;
      }
      if (isStudentRaporLocked(data, siswaNisn)) {
        showToast('Rapor siswa sedang terkunci. Buka kunci rapor terlebih dahulu di menu Rekap & Kunci Rapor.');
        hydrateKarakterForm();
        return;
      }

      const kedisiplinan = document.getElementById('inputKarakterDisiplin').value.trim();
      const tanggungJawab = document.getElementById('inputKarakterTanggungJawab').value.trim();
      const kesopanan = document.getElementById('inputKarakterSopan').value.trim();
      if (!siswaNisn || !kedisiplinan || !tanggungJawab || !kesopanan) {
        showToast('Pilih siswa dan lengkapi semua catatan karakter sebelum menyimpan.');
        return;
      }
      data.karakter[siswaNisn] = {
        ...(data.karakter[siswaNisn] || {}),
        kedisiplinan, tanggungJawab, kesopanan
      };

      savePortalData(data);
      hydrateKarakterForm();
      refreshDashboardData();
      showToast('Catatan karakter & sikap berhasil disimpan.');
    });
  }

  // 5. Rekap & Kunci Data Rapor (Wali Kelas)
  const formRekapWaliKelas = document.getElementById('formRekapWaliKelas');
  if (formRekapWaliKelas) {
    formRekapWaliKelas.addEventListener('submit', function (e) {
      e.preventDefault();
      const data = getPortalData();
      const siswaNisn = document.getElementById('selectSiswaRekap')?.value || '';
      const activeGuru = getActiveGuru();
      const siswaTerpilih = data.siswas.find(siswa => siswa.nisn === siswaNisn);
      if (!isWaliForStudent(activeGuru, siswaTerpilih)) {
        showToast(`Hanya wali kelas ${activeGuru?.waliKelas || 'yang ditugaskan'} yang boleh mengubah catatan perkembangan kelas tersebut.`);
        return;
      }
      if (isStudentRaporLocked(data, siswaNisn)) {
        showToast('Rapor siswa sedang terkunci. Buka kunci rapor terlebih dahulu untuk mengubah catatan.');
        return;
      }
      const catatan = document.getElementById('inputCatatanPerkembanganWali').value.trim();
      if (!siswaNisn || !catatan) {
        showToast('Pilih siswa dan isi catatan perkembangan sebelum menyimpan.');
        return;
      }

      if (!data.rekapWali[siswaNisn]) data.rekapWali[siswaNisn] = {};
      data.rekapWali[siswaNisn].catatanPerkembangan = catatan;

      savePortalData(data);
      hydrateRekapForm();
      refreshDashboardData();
      showToast('Catatan perkembangan belajar berhasil disimpan.');
    });
  }

  const btnToggleLockRapor = document.getElementById('btnToggleLockRapor');
  if (btnToggleLockRapor) {
    btnToggleLockRapor.addEventListener('click', function () {
      const data = getPortalData();
      const siswaNisn = document.getElementById('selectSiswaRekap')?.value || '';
      const activeGuru = getActiveGuru();
      const dataSiswaTerpilih = data.siswas.find(siswa => siswa.nisn === siswaNisn);
      if (!isWaliForStudent(activeGuru, dataSiswaTerpilih)) {
        showToast(`Hanya wali kelas ${activeGuru?.waliKelas || 'yang ditugaskan'} yang boleh mengunci rapor kelas tersebut.`);
        return;
      }

      if (!data.rekapWali[siswaNisn]) data.rekapWali[siswaNisn] = {};
      const currentStatus = !!data.rekapWali[siswaNisn].isLocked;
      const nextStatus = !currentStatus;

      // Periksa kelengkapan nilai, absensi, dan karakter sebelum mengunci rapor
      if (nextStatus) {
        const siswaGrades = data.nilaiPelajaran?.[siswaNisn] || {};
        const incompleteMapels = (data.mapels || []).filter(m => !getGradeDetails(siswaGrades[m.kode]).complete);
        const missingParts = [];
        if (incompleteMapels.length) {
          missingParts.push(`nilai belum lengkap pada ${incompleteMapels.length} mapel (${incompleteMapels.map(m => m.kode).join(', ')})`);
        }
        const abs = data.absensi?.[siswaNisn];
        if (!abs || [abs.hadir, abs.sakit, abs.izin, abs.alpa].some(v => v === undefined || v === null || v === '')) {
          missingParts.push('rekap absensi belum lengkap');
        }
        const kar = data.karakter?.[siswaNisn];
        if (!kar || !kar.kedisiplinan || !kar.tanggungJawab || !kar.kesopanan) {
          missingParts.push('catatan karakter belum lengkap');
        }
        const promptMsg = missingParts.length
          ? `Perhatian: Data rapor ${dataSiswaTerpilih.nama} belum lengkap (${missingParts.join('; ')}). Tetap kunci rapor sekarang?`
          : `Kunci rapor ${dataSiswaTerpilih.nama}? Setelah dikunci, guru mapel dan pembina tidak dapat mengubah nilai sampai kunci dibuka kembali.`;
        if (!confirm(promptMsg)) return;

        const draftCatatan = document.getElementById('inputCatatanPerkembanganWali')?.value.trim() || '';
        if (draftCatatan) {
          data.rekapWali[siswaNisn].catatanPerkembangan = draftCatatan;
        }
      }

      data.rekapWali[siswaNisn].isLocked = nextStatus;
      data.rekapWali[siswaNisn].tglKunci = new Date().toISOString().split('T')[0];

      savePortalData(data);
      hydrateRekapForm();
      hydrateAbsensiForm();
      hydrateKarakterForm();
      hydrateEkstraForm();
      refreshDashboardData();

      showToast(nextStatus ? 'Data Rapor BERHASIL DIKUNCI oleh Wali Kelas 🔒' : 'Kunci Data Rapor dibuka kembali 🔓');
    });
  }

  // 6. Render Printable Rapor
  function renderPrintableRaporData(nisn) {
    const data = getPortalData();
    const siswaObj = data.siswas.find(student => student.nisn === nisn);
    if (!siswaObj) return;

    const siswaNilai = data.nilaiPelajaran[nisn] || {};
    const absensi = data.absensi[nisn] || {};
    const ekstras = Array.isArray(data.ekstrakurikuler[nisn]) ? data.ekstrakurikuler[nisn] : [];
    const karakter = data.karakter[nisn] || {};
    const rekap = data.rekapWali[nisn] || {};
    const kelasData = (data.kelass || []).find(kelas => kelas.nama === siswaObj.kelas);
    const waliGuru = (data.gurus || []).find(guru => guru.waliKelas === siswaObj.kelas);
    const waliKelasNama = waliGuru?.nama || kelasData?.waliKelas || 'Belum diisi';

    const putText = (id, value) => {
      const element = document.getElementById(id);
      if (element) element.textContent = value === null || value === undefined || value === '' ? 'Belum diisi' : String(value);
    };
    putText('raporPrintNamaSiswa', siswaObj.nama);
    putText('raporPrintNisnSiswa', siswaObj.nisn);
    putText('raporPrintKelasSiswa', siswaObj.kelas);
    putText('raporPrintWaliKelas', waliKelasNama);
    putText('raporPrintNamaWaliTTD', waliKelasNama);
    putText('raporPrintNipWali', waliGuru?.nip ? `NIP. ${waliGuru.nip}` : 'NIP: Belum diisi');
    putText('raporPrintNamaOrtu', siswaObj.wali || 'Belum diisi');

    const tbodyRaporCetak = document.getElementById('tabelRaporCetakMapel');
    if (tbodyRaporCetak) {
      tbodyRaporCetak.innerHTML = data.mapels.map((mapel, index) => {
        const detail = getGradeDetails(siswaNilai[mapel.kode]);
        const predikat = detail.predikat || 'Belum ada nilai';
        const badgeClass = !detail.complete ? 'bg-secondary'
          : detail.akhir >= 90 ? 'bg-success'
          : detail.akhir >= 80 ? 'bg-primary'
          : detail.akhir >= 70 ? 'bg-warning text-dark' : 'bg-danger';
        const capaian = detail.complete
          ? `Capaian kompetensi berada pada predikat ${predikat.toLowerCase()}.`
          : 'Nilai belum lengkap; capaian kompetensi belum dapat ditentukan.';
        return `
          <tr>
            <td class="text-center">${index + 1}</td>
            <td class="fw-semibold">${escapeHtml(mapel.nama)}</td>
            <td class="text-center">${escapeHtml(mapel.kkm ?? '—')}</td>
            <td class="text-center">${escapeHtml(displayGrade(detail.tugas))}</td>
            <td class="text-center">${escapeHtml(displayGrade(detail.uts))}</td>
            <td class="text-center">${escapeHtml(displayGrade(detail.uas))}</td>
            <td class="text-center fw-bold">${escapeHtml(displayGrade(detail.akhir))}</td>
            <td class="text-center"><span class="badge ${badgeClass}">${escapeHtml(predikat)}</span></td>
            <td>${escapeHtml(capaian)}</td>
          </tr>`;
      }).join('');
    }

    const tbodyEkstraCetak = document.getElementById('tabelRaporCetakEkstra');
    if (tbodyEkstraCetak) {
      tbodyEkstraCetak.replaceChildren();
      if (!ekstras.length) {
        const row = document.createElement('tr');
        const cell = document.createElement('td');
        cell.colSpan = 3;
        cell.className = 'text-secondary';
        cell.textContent = 'Tidak ada kegiatan ekstrakurikuler yang tersimpan.';
        row.appendChild(cell);
        tbodyEkstraCetak.appendChild(row);
      } else {
        ekstras.forEach(item => {
          const row = document.createElement('tr');
          [item.kegiatan, item.nilai, item.keterangan].forEach((value, idx) => {
            const cell = document.createElement('td');
            if (idx === 1) cell.className = 'text-center fw-bold';
            cell.textContent = value === null || value === undefined || value === '' ? '—' : String(value);
            row.appendChild(cell);
          });
          tbodyEkstraCetak.appendChild(row);
        });
      }
    }

    const attendanceLabel = key => absensi[key] === undefined || absensi[key] === null || absensi[key] === ''
      ? '—' : `${absensi[key]} hari`;
    putText('raporPrintSakit', attendanceLabel('sakit'));
    putText('raporPrintIzin', attendanceLabel('izin'));
    putText('raporPrintAlpa', attendanceLabel('alpa'));

    const karakterRingkasEl = document.getElementById('raporPrintKarakterRingkas');
    if (karakterRingkasEl) {
      karakterRingkasEl.replaceChildren();
      const items = [
        ['Kedisiplinan', karakter.kedisiplinan],
        ['Tanggung Jawab', karakter.tanggungJawab],
        ['Kesopanan & Perilaku', karakter.kesopanan]
      ].filter(([, val]) => val && String(val).trim() !== '');
      if (items.length) {
        items.forEach(([label, val]) => {
          const div = document.createElement('div');
          const strong = document.createElement('strong');
          strong.className = 'text-navy';
          strong.textContent = label + ': ';
          div.append(strong, document.createTextNode(String(val)));
          karakterRingkasEl.appendChild(div);
        });
      }
    }

    putText('raporPrintCatatanWali', rekap.catatanPerkembangan || 'Belum ada catatan perkembangan dari wali kelas.');

    const lockBadge = document.getElementById('raporPrintLockBadge');
    if (lockBadge) {
      lockBadge.className = rekap.isLocked ? 'badge bg-success' : 'badge bg-warning text-dark';
      lockBadge.textContent = rekap.isLocked ? 'Terkunci' : 'Draf (Belum Dikunci)';
    }
  }

  // Sidebar Page Navigation
  const pageLinks = document.querySelectorAll('.page-link');
  const pagePanels = document.querySelectorAll('.page-panel');

  pageLinks.forEach(function (link) {
    link.addEventListener('click', function (e) {
      e.preventDefault();
      if (this.classList.contains('role-hidden')) return;
      const targetPage = this.dataset.page;

      pageLinks.forEach(function (item) {
        item.classList.toggle('active', item === link);
      });

      pagePanels.forEach(function (panel) {
        panel.classList.toggle('active', panel.dataset.page === targetPage);
      });

      const offcanvasEl = document.getElementById('sidebarOffcanvas');
      if (window.innerWidth < 992 && offcanvasEl && window.bootstrap && bootstrap.Offcanvas.getInstance(offcanvasEl)) {
        bootstrap.Offcanvas.getInstance(offcanvasEl).hide();
      }
    });
  });

  updateActiveUserView();
});
