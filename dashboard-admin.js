document.addEventListener('DOMContentLoaded', function () {
  const session = requireAuth('admin');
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

  function getCollectionKeyFromKind(kind) {
    const map = {
      guru: 'gurus',
      kelas: 'kelass',
      mapel: 'mapels',
      jadwal: 'jadwals'
    };
    return map[kind] || null;
  }

  function getRowIdentifier(kind, entry) {
    if (!entry) return '';
    if (kind === 'guru') return String(entry.id || entry.nip || entry.username || '');
    if (kind === 'kelas') return String(entry.nama || '');
    if (kind === 'mapel') return String(entry.kode || entry.nama || '');
    if (kind === 'jadwal') return String(entry.id ?? `${entry.hari}-${entry.kelas}-${entry.mapel}`);
    return '';
  }

  function normalizeActivityName(value) {
    return String(value || '').toLocaleLowerCase('id-ID').replace(/\(wajib\)/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  }

  function canonicalActivityName(value) {
    const cleaned = String(value || '').trim();
    return normalizeActivityName(cleaned) === 'pramuka' ? 'Pramuka (Wajib)' : cleaned;
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[character]);
  }

  function syncTeacherPrimaryRole(guru) {
    if (!guru) return;
    const roles = Array.isArray(guru.roles) ? guru.roles : [];
    guru.role = roles.includes('guru_mapel')
      ? 'guru_mapel'
      : (roles.includes('wali_kelas') ? 'wali_kelas' : (roles.includes('pembina') ? 'pembina' : ''));
  }

  function getActivityList(data) {
    const names = [];
    const pushUnique = (raw) => {
      const name = canonicalActivityName(raw);
      if (name && !names.some(existing => normalizeActivityName(existing) === normalizeActivityName(name))) names.push(name);
    };
    (data.gurus || []).forEach(guru => (guru.pembina || []).forEach(pushUnique));
    Object.keys(data.anggotaEkstrakurikuler || {}).forEach(pushUnique);
    Object.values(data.ekstrakurikuler || {}).forEach(records => (Array.isArray(records) ? records : []).forEach(record => pushUnique(record.kegiatan)));
    return names.sort((a, b) => a.localeCompare(b, 'id'));
  }

  function getMembershipEntry(data, activity) {
    const membership = data.anggotaEkstrakurikuler && typeof data.anggotaEkstrakurikuler === 'object'
      ? data.anggotaEkstrakurikuler
      : (data.anggotaEkstrakurikuler = {});
    let key = Object.keys(membership).find(name => normalizeActivityName(name) === normalizeActivityName(activity));
    if (!key && activity) {
      key = canonicalActivityName(activity);
      membership[key] = [];
    }
    if (key && !Array.isArray(membership[key])) membership[key] = [];
    return key;
  }

  function fillSelectOptions(select, items, placeholder, getValue, getLabel, previousValue) {
    if (!select) return;
    select.replaceChildren();
    if (placeholder !== null) {
      const first = document.createElement('option');
      first.value = '';
      first.textContent = placeholder;
      select.appendChild(first);
    }
    items.forEach(item => {
      const option = document.createElement('option');
      option.value = String(getValue(item));
      option.textContent = String(getLabel(item));
      select.appendChild(option);
    });
    if (previousValue && items.some(item => String(getValue(item)) === String(previousValue))) {
      select.value = String(previousValue);
    } else if (placeholder !== null && items.length) {
      select.selectedIndex = 1;
    } else if (items.length) {
      select.selectedIndex = 0;
    }
  }

  function populateAdminSelects(data) {
    const kelass = Array.isArray(data.kelass) ? data.kelass : [];
    const gurus = Array.isArray(data.gurus) ? data.gurus : [];
    const mapels = Array.isArray(data.mapels) ? data.mapels : [];

    const addGuruWali = document.getElementById('addGuruWaliKelas');
    if (addGuruWali) {
      const prev = addGuruWali.value;
      addGuruWali.replaceChildren();
      const noneOpt = document.createElement('option');
      noneOpt.value = '';
      noneOpt.textContent = 'Tidak merangkap wali kelas';
      addGuruWali.appendChild(noneOpt);
      kelass.forEach(k => {
        const opt = document.createElement('option');
        opt.value = k.nama;
        opt.textContent = k.nama;
        addGuruWali.appendChild(opt);
      });
      if (prev && kelass.some(k => k.nama === prev)) addGuruWali.value = prev;
    }

    const addSiswaKelas = document.getElementById('addSiswaKelas');
    if (addSiswaKelas) {
      fillSelectOptions(addSiswaKelas, kelass, null, k => k.nama, k => k.nama, addSiswaKelas.value);
    }

    const inputWaliKelas = document.getElementById('inputWaliKelas');
    if (inputWaliKelas) {
      fillSelectOptions(inputWaliKelas, gurus, 'Belum ditentukan', g => g.nama, g => g.waliKelas ? `${g.nama} (Wali ${g.waliKelas})` : g.nama, inputWaliKelas.value);
      if (!inputWaliKelas.value) inputWaliKelas.selectedIndex = 0;
    }

    const inputGuruMapel = document.getElementById('inputGuruMapel');
    if (inputGuruMapel) {
      fillSelectOptions(
        inputGuruMapel,
        gurus,
        'Belum ditentukan',
        g => g.nama,
        g => g.mapelKode ? `${g.nama} (${g.mapelKode})` : g.nama,
        inputGuruMapel.value
      );
      if (!inputGuruMapel.value) inputGuruMapel.selectedIndex = 0;
    }

    const inputKelasJadwal = document.getElementById('inputKelasJadwal');
    if (inputKelasJadwal) {
      fillSelectOptions(inputKelasJadwal, kelass, null, k => k.nama, k => k.nama, inputKelasJadwal.value);
    }

    const inputMapelJadwal = document.getElementById('inputMapelJadwal');
    if (inputMapelJadwal) {
      fillSelectOptions(
        inputMapelJadwal,
        mapels,
        null,
        m => m.nama,
        m => `${m.nama} (${m.kode})`,
        inputMapelJadwal.value
      );
    }

    const inputGuruJadwal = document.getElementById('inputGuruJadwal');
    if (inputGuruJadwal) {
      fillSelectOptions(inputGuruJadwal, gurus, null, g => g.nama, g => g.nama, inputGuruJadwal.value);
    }
  }

  function renderEkstraMembershipManager() {
    const activitySelect = document.getElementById('adminPilihEkstra');
    const studentSelect = document.getElementById('adminPilihSiswaEkstra');
    const tbody = document.getElementById('tabelAnggotaEkstrakurikuler');
    if (!activitySelect || !studentSelect || !tbody) return;

    const data = getPortalData();
    if (!data.anggotaEkstrakurikuler || typeof data.anggotaEkstrakurikuler !== 'object') data.anggotaEkstrakurikuler = {};
    const previousActivity = activitySelect.value;
    const previousStudent = studentSelect.value;
    const activities = getActivityList(data);
    fillSelectOptions(activitySelect, activities, 'Pilih kegiatan…', name => name, name => name, previousActivity);
    fillSelectOptions(studentSelect, (data.siswas || []).filter(student => student.status !== 'Nonaktif'), 'Pilih siswa…', student => student.nisn, student => `[${student.kelas}] ${student.nama} (NISN: ${student.nisn})`, previousStudent);

    const activity = activitySelect.value;
    const key = getMembershipEntry(data, activity);
    const nisns = key && Array.isArray(data.anggotaEkstrakurikuler[key]) ? data.anggotaEkstrakurikuler[key].map(String) : [];
    const members = nisns.map(nisn => data.siswas.find(student => String(student.nisn) === nisn)).filter(Boolean);
    const count = document.getElementById('adminEkstraJumlahAnggota');
    if (count) count.textContent = `${members.length} peserta`;

    if (!activity) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center text-secondary py-3">Belum ada kegiatan yang dapat dikelola.</td></tr>';
      return;
    }
    if (!members.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center text-secondary py-3">Belum ada peserta pada kegiatan ini. Tambahkan siswa menggunakan formulir di atas.</td></tr>';
      return;
    }
    tbody.innerHTML = members.map((student, index) => `
      <tr>
        <td>${index + 1}</td><td class="fw-semibold">${escapeHtml(student.nama)}</td><td><code>${escapeHtml(student.nisn)}</code></td><td>${escapeHtml(student.kelas)}</td>
        <td class="text-end"><button type="button" class="btn btn-sm btn-outline-danger btn-remove-ekstra-member" data-nisn="${escapeHtml(student.nisn)}" data-activity="${escapeHtml(activity)}" title="Hapus dari daftar peserta"><i class="bi bi-person-dash me-1"></i>Hapus</button></td>
      </tr>`).join('');

    tbody.querySelectorAll('.btn-remove-ekstra-member').forEach(button => {
      button.addEventListener('click', function () {
        const activityName = this.dataset.activity || '';
        const nisn = String(this.dataset.nisn || '');
        if (!confirm(`Keluarkan siswa ini dari ${activityName}? Nilai kegiatan yang tersimpan untuk kegiatan ini juga akan dihapus dari rapor saat ini.`)) return;
        const current = getPortalData();
        const currentKey = getMembershipEntry(current, activityName);
        if (!currentKey) return;
        current.anggotaEkstrakurikuler[currentKey] = (current.anggotaEkstrakurikuler[currentKey] || []).filter(value => String(value) !== nisn);
        if (Array.isArray(current.ekstrakurikuler?.[nisn])) {
          current.ekstrakurikuler[nisn] = current.ekstrakurikuler[nisn].filter(record => normalizeActivityName(record.kegiatan) !== normalizeActivityName(activityName));
        }
        savePortalData(current);
        renderAdminData();
        showToast('Peserta dihapus dari kegiatan dan nilai aktif kegiatan tersebut dihapus dari rapor.');
      });
    });
  }

  function getCombinedPeople(data, category) {
    const people = [];
    if (category === 'semua' || category === 'siswa') {
      (data.siswas || []).forEach(s => {
        if (s.status === 'Nonaktif') return;
        const birth = s.tanggalLahir || '';
        people.push({
          kategori: 'Peserta Didik',
          tipe: 'siswa',
          nama: s.nama || '',
          id: s.nisn || '-',
          info: `Kelas ${s.kelas || '-'}`,
          tanggalLahir: birth,
          usia: typeof calculatePortalAge === 'function' ? calculatePortalAge(birth) : null
        });
      });
    }
    if (category === 'semua' || category === 'guru') {
      (data.gurus || []).forEach(g => {
        const birth = g.tanggalLahir || (typeof extractBirthDateFromNip === 'function' ? extractBirthDateFromNip(g.nip) : '');
        const roles = Array.isArray(g.roles) ? g.roles : [g.role || 'guru_mapel'];
        const roleText = roles.map(r => r === 'guru_mapel' ? `Guru ${g.mapelKode || 'Mapel'}` : r === 'wali_kelas' ? `Wali ${g.waliKelas || ''}` : `Pembina ${(g.pembina || []).join(', ')}`).join(' • ');
        people.push({
          kategori: 'Tenaga Pendidik',
          tipe: 'guru',
          nama: g.nama || '',
          id: g.nip || '-',
          info: roleText || 'Guru/Tendik',
          tanggalLahir: birth,
          usia: typeof calculatePortalAge === 'function' ? calculatePortalAge(birth, g.nip) : null
        });
      });
    }
    return people.sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
  }

  function getFirstLetter(name) {
    const match = String(name || '').trim().toUpperCase().match(/[A-Z]/);
    return match ? match[0] : '';
  }

  function renderLaporanFilterData() {
    const data = getPortalData();

    // 1. Tab Nama [A-L] & [M-Z]
    const alMzKategori = document.getElementById('filterAlMzKategori')?.value || 'semua';
    const alMzRentang = document.getElementById('filterAlMzRentang')?.value || 'A-L';
    const alMzPeople = getCombinedPeople(data, alMzKategori);
    const listAL = alMzPeople.filter(p => { const ch = getFirstLetter(p.nama); return ch >= 'A' && ch <= 'L'; });
    const listMZ = alMzPeople.filter(p => { const ch = getFirstLetter(p.nama); return ch >= 'M' && ch <= 'Z'; });
    const filteredAlMz = alMzRentang === 'A-L' ? listAL : (alMzRentang === 'M-Z' ? listMZ : [...listAL, ...listMZ]);

    const statAL = document.getElementById('statCountAL');
    const statMZ = document.getElementById('statCountMZ');
    const badgeAlMz = document.getElementById('badgeCountAlMz');
    if (statAL) statAL.textContent = `${listAL.length} orang`;
    if (statMZ) statMZ.textContent = `${listMZ.length} orang`;
    if (badgeAlMz) badgeAlMz.textContent = `${filteredAlMz.length} data`;

    const tbodyAlMz = document.getElementById('tabelFilterAlMz');
    if (tbodyAlMz) {
      tbodyAlMz.innerHTML = filteredAlMz.length
        ? filteredAlMz.map((p, idx) => {
            const ch = getFirstLetter(p.nama);
            const grp = ch >= 'A' && ch <= 'L' ? 'A–L' : 'M–Z';
            const grpClass = grp === 'A–L' ? 'bg-primary' : 'bg-gold text-navy';
            return `<tr>
              <td>${idx + 1}</td>
              <td><span class="badge ${grpClass}">${grp}</span></td>
              <td class="fw-semibold">${escapeHtml(p.nama)}</td>
              <td><span class="badge ${p.tipe === 'siswa' ? 'bg-info text-dark' : 'bg-secondary'}">${escapeHtml(p.kategori)}</span></td>
              <td><code>${escapeHtml(p.id)}</code></td>
              <td>${escapeHtml(p.info)}</td>
            </tr>`;
          }).join('')
        : '<tr><td colspan="6" class="text-center text-secondary py-3">Tidak ada data pada rentang huruf ini.</td></tr>';
    }

    // 2. Tab Nama [Bukan F-K]
    const bukanFkKategori = document.getElementById('filterBukanFkKategori')?.value || 'semua';
    const fkPeople = getCombinedPeople(data, bukanFkKategori);
    const excludedFk = fkPeople.filter(p => { const ch = getFirstLetter(p.nama); return ch >= 'F' && ch <= 'K'; });
    const includedBukanFk = fkPeople.filter(p => { const ch = getFirstLetter(p.nama); return ch && !(ch >= 'F' && ch <= 'K'); });

    const badgeBukanFk = document.getElementById('badgeCountBukanFk');
    const badgeExclFk = document.getElementById('badgeCountDikecualikanFk');
    if (badgeBukanFk) badgeBukanFk.textContent = `${includedBukanFk.length} ditampilkan (Bukan F–K)`;
    if (badgeExclFk) badgeExclFk.textContent = `${excludedFk.length} dikecualikan (F–K)`;

    const tbodyBukanFk = document.getElementById('tabelFilterBukanFk');
    if (tbodyBukanFk) {
      tbodyBukanFk.innerHTML = includedBukanFk.length
        ? includedBukanFk.map((p, idx) => `<tr>
            <td>${idx + 1}</td>
            <td><span class="badge bg-navy">${escapeHtml(getFirstLetter(p.nama))}</span></td>
            <td class="fw-semibold">${escapeHtml(p.nama)}</td>
            <td><span class="badge ${p.tipe === 'siswa' ? 'bg-info text-dark' : 'bg-secondary'}">${escapeHtml(p.kategori)}</span></td>
            <td><code>${escapeHtml(p.id)}</code></td>
            <td>${escapeHtml(p.info)}</td>
          </tr>`).join('')
        : '<tr><td colspan="6" class="text-center text-secondary py-3">Tidak ada data di luar rentang huruf F–K.</td></tr>';
    }

    // 3. Tab Filter 2 Atribut (Logika AND: Kelas DAN Jenis Kelamin)
    const kelasSelect = document.getElementById('filterAndKelas');
    if (kelasSelect) {
      const kelass = Array.isArray(data.kelass) ? data.kelass : [];
      fillSelectOptions(kelasSelect, kelass, null, k => k.nama, k => k.nama, kelasSelect.value);
    }
    const chosenKelas = document.getElementById('filterAndKelas')?.value || '';
    const chosenGender = document.getElementById('filterAndGender')?.value || 'Laki-laki';
    const matchedAnd = (data.siswas || []).filter(s =>
      s.status !== 'Nonaktif' &&
      s.kelas === chosenKelas &&
      s.gender === chosenGender
    );

    const badgeAnd = document.getElementById('badgeCountFilterAnd');
    if (badgeAnd) badgeAnd.textContent = `${matchedAnd.length} siswa`;
    const noticeAnd = document.getElementById('noticeFilterAndCondition');
    if (noticeAnd) {
      noticeAnd.innerHTML = `<i class="bi bi-check2-all me-1"></i>Kondisi <strong>AND</strong> aktif: Kelas = <strong>${escapeHtml(chosenKelas || '—')}</strong> <strong>DAN</strong> Jenis Kelamin = <strong>${escapeHtml(chosenGender)}</strong> (kedua atribut wajib terpenuhi).`;
    }

    const tbodyAnd = document.getElementById('tabelFilterDuaAtribut');
    if (tbodyAnd) {
      tbodyAnd.innerHTML = matchedAnd.length
        ? matchedAnd.map((s, idx) => {
            const age = typeof calculatePortalAge === 'function' ? calculatePortalAge(s.tanggalLahir) : null;
            return `<tr>
              <td>${idx + 1}</td>
              <td class="fw-semibold">${escapeHtml(s.nama)}</td>
              <td><code>${escapeHtml(s.nisn)}</code></td>
              <td><span class="badge bg-navy">${escapeHtml(s.kelas)}</span></td>
              <td>${escapeHtml(s.gender)}</td>
              <td><span class="badge bg-success">${escapeHtml(s.status || 'Aktif')}</span></td>
              <td>${age !== null ? `${age} tahun` : 'Belum diisi'}</td>
            </tr>`;
          }).join('')
        : '<tr><td colspan="7" class="text-center text-secondary py-3">Tidak ada siswa yang memenuhi kedua atribut tersebut sekaligus.</td></tr>';
    }

    // 4. Tab Laporan Usia 10-20 Tahun
    const usiaKategori = document.getElementById('filterUsiaKategori')?.value || 'semua';
    const allPeopleUsia = getCombinedPeople(data, 'semua').filter(p => p.usia !== null && p.usia >= 10 && p.usia <= 20);
    const filteredUsia = usiaKategori === 'semua'
      ? allPeopleUsia
      : allPeopleUsia.filter(p => p.tipe === usiaKategori);

    const siswaUsiaCount = allPeopleUsia.filter(p => p.tipe === 'siswa').length;
    const guruUsiaCount = allPeopleUsia.filter(p => p.tipe === 'guru').length;

    const statUsiaSiswa = document.getElementById('statUsiaSiswaCount');
    const statUsiaGuru = document.getElementById('statUsiaGuruCount');
    const badgeUsia = document.getElementById('badgeCountUsia1020');
    const tglCetak = document.getElementById('laporanUsiaTanggalCetak');
    if (statUsiaSiswa) statUsiaSiswa.textContent = String(siswaUsiaCount);
    if (statUsiaGuru) statUsiaGuru.textContent = String(guruUsiaCount);
    if (badgeUsia) badgeUsia.textContent = `${filteredUsia.length} orang (10–20 th)`;
    if (tglCetak) {
      tglCetak.textContent = 'Tanggal: ' + new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    }

    const tbodyUsia = document.getElementById('tabelLaporanUsia1020');
    if (tbodyUsia) {
      tbodyUsia.innerHTML = filteredUsia.length
        ? filteredUsia.map((p, idx) => `<tr>
            <td>${idx + 1}</td>
            <td><span class="badge ${p.tipe === 'siswa' ? 'bg-info text-dark' : 'bg-secondary'}">${escapeHtml(p.kategori)}</span></td>
            <td class="fw-semibold">${escapeHtml(p.nama)}</td>
            <td><code>${escapeHtml(p.id)}</code></td>
            <td>${escapeHtml(p.info)}</td>
            <td>${escapeHtml(p.tanggalLahir || '—')}</td>
            <td class="text-center fw-bold text-navy">${p.usia} tahun</td>
          </tr>`).join('')
        : '<tr><td colspan="7" class="text-center text-secondary py-3">Tidak ada peserta didik/tendik pada rentang usia 10–20 tahun untuk kategori ini.</td></tr>';
    }
  }

  function renderAdminData() {
    const data = getPortalData();

    // Stats
    const statSiswa = document.getElementById('adminStatTotalSiswa');
    if (statSiswa) statSiswa.textContent = data.siswas.filter(s => s.status !== 'Nonaktif').length;

    const statGuru = document.getElementById('adminStatTotalGuru');
    if (statGuru) statGuru.textContent = data.gurus.length;

    const statKelas = document.getElementById('adminStatTotalKelas');
    if (statKelas) statKelas.textContent = data.kelass.length;

    const statMapel = document.getElementById('adminStatTotalMapel');
    if (statMapel) statMapel.textContent = data.mapels.length;

    populateAdminSelects(data);

    // 1. Render Tabel Data Guru
    const tbodyGuru = document.getElementById('tabelDataGuruAdmin');
    if (tbodyGuru) {
      tbodyGuru.innerHTML = data.gurus.map((g, index) => {
        const rowId = escapeHtml(getRowIdentifier('guru', g));
        return `
        <tr>
          <td>${index + 1}</td>
          <td><code>${escapeHtml(g.nip)}</code></td>
          <td class="fw-semibold">${escapeHtml(g.nama)}</td>
          <td>
            ${[...(g.roles || [g.role || 'guru_mapel'])].map(role => {
              if (role === 'guru_mapel') return `<span class="badge bg-primary me-1">Guru ${escapeHtml(g.mapelKode || 'Mapel')}</span>`;
              if (role === 'wali_kelas') return `<span class="badge bg-gold text-navy me-1">Wali Kelas ${escapeHtml(g.waliKelas || '')}</span>`;
              if (role === 'pembina') return `<span class="badge bg-success me-1">Pembina ${escapeHtml((g.pembina || []).join(', ') || 'Ekstrakurikuler')}</span>`;
              return '';
            }).join('')}
          </td>
          <td>${escapeHtml(g.mapel || '—')}</td>
          <td><code>${escapeHtml(g.username)}</code></td>
          <td class="text-end">
            <button class="btn btn-sm btn-outline-navy me-1 btn-edit-row" data-kind="guru" data-id="${rowId}" title="Edit"><i class="bi bi-pencil-square"></i></button>
            <button class="btn btn-sm btn-outline-danger btn-delete-row" data-kind="guru" data-id="${rowId}" title="Hapus"><i class="bi bi-trash3"></i></button>
          </td>
        </tr>
      `;
      }).join('');
    }

    // 2. Render Tabel Kelas
    const tbodyKelas = document.getElementById('tabelKelas');
    if (tbodyKelas) {
      tbodyKelas.innerHTML = data.kelass.map((k, index) => {
        const rowId = escapeHtml(getRowIdentifier('kelas', k));
        const actualSiswaCount = (data.siswas || []).filter(s => s.kelas === k.nama && s.status !== 'Nonaktif').length;
        return `
        <tr>
          <td>${index + 1}</td>
          <td class="fw-bold">${escapeHtml(k.nama)}</td>
          <td>${escapeHtml(k.tingkat)}</td>
          <td><i class="bi bi-person-badge me-1 text-gold"></i>${escapeHtml(k.waliKelas || 'Belum ditentukan')}</td>
          <td>${actualSiswaCount} Siswa (Maks. ${escapeHtml(k.kapasitas)})</td>
          <td class="text-end">
            <button class="btn btn-sm btn-outline-navy me-1 btn-edit-row" data-kind="kelas" data-id="${rowId}" title="Edit"><i class="bi bi-pencil-square"></i></button>
            <button class="btn btn-sm btn-outline-danger btn-delete-row" data-kind="kelas" data-id="${rowId}" title="Hapus"><i class="bi bi-trash3"></i></button>
          </td>
        </tr>
      `;
      }).join('');
    }

    // 3. Render Tabel Mapel
    const tbodyMapel = document.getElementById('tabelMapel');
    if (tbodyMapel) {
      tbodyMapel.innerHTML = data.mapels.map((m, index) => {
        const rowId = escapeHtml(getRowIdentifier('mapel', m));
        return `
        <tr>
          <td>${index + 1}</td>
          <td><code>${escapeHtml(m.kode)}</code></td>
          <td class="fw-semibold">${escapeHtml(m.nama)}</td>
          <td>${escapeHtml(m.pengampu || 'Belum ditentukan')}</td>
          <td><span class="badge bg-secondary">${escapeHtml(m.kkm)}</span></td>
          <td class="text-end">
            <button class="btn btn-sm btn-outline-navy me-1 btn-edit-row" data-kind="mapel" data-id="${rowId}" title="Edit"><i class="bi bi-pencil-square"></i></button>
            <button class="btn btn-sm btn-outline-danger btn-delete-row" data-kind="mapel" data-id="${rowId}" title="Hapus"><i class="bi bi-trash3"></i></button>
          </td>
        </tr>
      `;
      }).join('');
    }

    // 4. Render Tabel Jadwal Mengajar Guru
    const tbodyJadwal = document.getElementById('tabelJadwalAdmin');
    if (tbodyJadwal) {
      tbodyJadwal.innerHTML = data.jadwals.map((j, index) => {
        const rowId = escapeHtml(getRowIdentifier('jadwal', j));
        return `
        <tr>
          <td>${index + 1}</td>
          <td><span class="badge bg-navy">${escapeHtml(j.hari)}</span></td>
          <td><code>${escapeHtml(j.jam)}</code></td>
          <td><span class="fw-bold text-navy">${escapeHtml(j.kelas)}</span></td>
          <td>${escapeHtml(j.mapel)}</td>
          <td>${escapeHtml(j.guru)}</td>
          <td class="text-end">
            <button class="btn btn-sm btn-outline-navy me-1 btn-edit-row" data-kind="jadwal" data-id="${rowId}" title="Edit"><i class="bi bi-pencil-square"></i></button>
            <button class="btn btn-sm btn-outline-danger btn-delete-row" data-kind="jadwal" data-id="${rowId}" title="Hapus"><i class="bi bi-trash3"></i></button>
          </td>
        </tr>
      `;
      }).join('');
    }

    const ppdbTbody = document.getElementById('tabelPendaftarPPDB');
    if (ppdbTbody) {
      ppdbTbody.innerHTML = (data.ppdb || []).map((item, index) => {
        const isAccepted = item.status === 'Diterima';
        const badge = isAccepted
          ? '<span class="badge bg-success">Diterima</span>'
          : '<span class="badge bg-warning text-dark">Menunggu</span>';
        const rowKey = escapeHtml(item.noReg || item.nisn || String(index));
        return `
        <tr>
          <td>${index + 1}</td>
          <td class="fw-semibold">${escapeHtml(item.nama || '-')}</td>
          <td><code>${escapeHtml(item.nisn || '-')}</code></td>
          <td>${escapeHtml(item.asalSekolah || '-')}</td>
          <td>${escapeHtml(item.noHp || '-')}</td>
          <td>${escapeHtml(item.tanggalDaftar || '-')}</td>
          <td>${badge}</td>
          <td class="text-end text-nowrap">
            <button type="button" class="btn btn-sm btn-outline-success me-1 btn-accept-ppdb" data-ppdb-id="${rowKey}" ${isAccepted ? 'disabled' : ''} title="Terima & buat akun siswa"><i class="bi bi-person-check"></i></button>
            <button type="button" class="btn btn-sm btn-outline-danger btn-delete-ppdb" data-ppdb-id="${rowKey}" title="Hapus pendaftar"><i class="bi bi-trash3"></i></button>
          </td>
        </tr>
      `;
      }).join('') || '<tr><td colspan="8" class="text-center text-secondary py-3">Belum ada data pendaftar PPDB.</td></tr>';
    }

    renderEkstraMembershipManager();
    renderLaporanFilterData();
    bindTableActions();
  }

  function openEditGuruModal(guru, data) {
    const modalEl = document.getElementById('modalEditGuruAdmin');
    const form = document.getElementById('formEditGuruAdmin');
    if (!modalEl || !form) {
      showToast('Form ubah akun guru tidak tersedia.');
      return;
    }

    document.getElementById('editGuruId').value = getRowIdentifier('guru', guru);
    document.getElementById('editGuruNama').value = guru.nama || '';
    document.getElementById('editGuruNip').value = guru.nip || '';
    document.getElementById('editGuruUsername').value = guru.username || '';
    document.getElementById('editGuruPassword').value = guru.password || '123456';

    const roles = Array.isArray(guru.roles) ? guru.roles : [guru.role || 'guru_mapel'];
    document.getElementById('editRoleMapel').checked = roles.includes('guru_mapel');
    document.getElementById('editRoleWali').checked = roles.includes('wali_kelas');
    document.getElementById('editRolePembina').checked = roles.includes('pembina');
    document.getElementById('editGuruPembina').value = (guru.pembina || []).join(', ');

    const mapelSelect = document.getElementById('editGuruMapelKode');
    mapelSelect.innerHTML = '<option value="">Tidak mengampu mapel</option>' +
      (data.mapels || []).map(mapel => `<option value="${escapeHtml(mapel.kode)}">${escapeHtml(mapel.nama)} (${escapeHtml(mapel.kode)})</option>`).join('');
    mapelSelect.value = guru.mapelKode || '';

    const kelasSelect = document.getElementById('editGuruWaliKelas');
    kelasSelect.innerHTML = '<option value="">Tidak menjadi wali kelas</option>' +
      (data.kelass || []).map(kelas => `<option value="${escapeHtml(kelas.nama)}">${escapeHtml(kelas.nama)}</option>`).join('');
    kelasSelect.value = guru.waliKelas || '';

    if (window.bootstrap && window.bootstrap.Modal) {
      window.bootstrap.Modal.getOrCreateInstance(modalEl).show();
    } else {
      showToast('Komponen modal tidak termuat. Pastikan koneksi Bootstrap tersedia.');
    }
  }

  function bindEditGuruForm() {
    const form = document.getElementById('formEditGuruAdmin');
    if (!form) return;
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      const data = getPortalData();
      const id = document.getElementById('editGuruId').value;
      const guru = data.gurus.find(item => getRowIdentifier('guru', item) === String(id));
      if (!guru) {
        showToast('Akun guru tidak ditemukan. Muat ulang halaman lalu coba lagi.');
        return;
      }

      const nama = document.getElementById('editGuruNama').value.trim();
      const nip = document.getElementById('editGuruNip').value.trim();
      const username = document.getElementById('editGuruUsername').value.trim().toLowerCase();
      const password = document.getElementById('editGuruPassword').value;
      const wantsMapel = document.getElementById('editRoleMapel').checked;
      const wantsWali = document.getElementById('editRoleWali').checked;
      const wantsPembina = document.getElementById('editRolePembina').checked;
      const mapelKode = wantsMapel ? document.getElementById('editGuruMapelKode').value : '';
      const waliKelas = wantsWali ? document.getElementById('editGuruWaliKelas').value : '';
      const pembinaText = document.getElementById('editGuruPembina').value.trim();
      const pembina = wantsPembina
        ? pembinaText.split(',').map(value => canonicalActivityName(value)).filter(Boolean)
        : [];

      if (!nama || !nip || !username || !password) {
        showToast('Nama, NIP, username, dan password wajib diisi.');
        return;
      }
      if (!wantsMapel && !wantsWali && !wantsPembina) {
        showToast('Pilih setidaknya satu peran untuk akun guru.');
        return;
      }
      if (username === 'admin' || username !== canonicalTeacherUsername(username)) {
        showToast('Username tersebut tidak diizinkan atau merupakan alias lama. Gunakan username baru yang berbeda.');
        return;
      }
      if (wantsMapel && !mapelKode) {
        showToast('Pilih mata pelajaran untuk peran Guru Mata Pelajaran.');
        return;
      }
      if (wantsWali && !waliKelas) {
        showToast('Pilih kelas untuk peran Wali Kelas.');
        return;
      }
      if (wantsPembina && !pembina.length) {
        showToast('Isi setidaknya satu kegiatan untuk peran Pembina.');
        return;
      }
      const duplicate = data.gurus.some(other => other !== guru && (
        String(other.nip || '').trim() === nip || String(other.username || '').toLowerCase() === username
      ));
      if (duplicate) {
        showToast('NIP atau username sudah digunakan akun guru lain.');
        return;
      }
      if (wantsWali) {
        const classTeacher = data.gurus.find(other => other !== guru &&
          (Array.isArray(other.roles) ? other.roles.includes('wali_kelas') : other.role === 'wali_kelas') &&
          other.waliKelas === waliKelas
        );
        if (classTeacher) {
          showToast(`${waliKelas} sudah memiliki wali kelas ${classTeacher.nama}.`);
          return;
        }
      }
      if (wantsMapel) {
        const mapelTeacher = data.gurus.find(other => other !== guru &&
          (Array.isArray(other.roles) ? other.roles.includes('guru_mapel') : other.role === 'guru_mapel') &&
          other.mapelKode === mapelKode
        );
        if (mapelTeacher) {
          showToast(`${mapelKode} sudah diampu ${mapelTeacher.nama}. Pilih mapel lain atau ubah penugasan guru tersebut terlebih dahulu.`);
          return;
        }
      }

      const oldName = guru.nama;
      const oldMapelKode = guru.mapelKode;
      const selectedMapel = (data.mapels || []).find(mapel => mapel.kode === mapelKode);
      const roles = [];
      if (wantsMapel) roles.push('guru_mapel');
      if (wantsWali) roles.push('wali_kelas');
      if (wantsPembina) roles.push('pembina');

      guru.nama = nama;
      guru.nip = nip;
      guru.username = username;
      guru.password = password;
      guru.roles = roles;
      guru.role = roles.includes('guru_mapel') ? 'guru_mapel' : (roles.includes('wali_kelas') ? 'wali_kelas' : 'pembina');
      guru.mapelKode = selectedMapel ? selectedMapel.kode : null;
      guru.mapel = selectedMapel ? selectedMapel.nama : '';
      guru.waliKelas = waliKelas || null;
      guru.pembina = pembina;

      // Sinkronkan referensi tampilan administrasi berdasarkan nama/penugasan baru.
      (data.mapels || []).forEach(mapel => {
        if (mapel.pengampu === oldName && mapel.kode !== guru.mapelKode) mapel.pengampu = 'Belum ditentukan';
      });
      if (selectedMapel) selectedMapel.pengampu = nama;

      (data.kelass || []).forEach(kelas => {
        if (kelas.waliKelas === oldName && kelas.nama !== guru.waliKelas) kelas.waliKelas = 'Belum ditentukan';
        if (guru.waliKelas && kelas.nama === guru.waliKelas) kelas.waliKelas = nama;
      });
      (data.jadwals || []).forEach(jadwal => {
        if (jadwal.guru === oldName) {
          const scheduleMapel = (data.mapels || []).find(mapel => mapel.nama === jadwal.mapel);
          jadwal.guru = wantsMapel && scheduleMapel && scheduleMapel.kode === guru.mapelKode ? nama : 'Belum ditentukan';
        }
      });
      if (!data.anggotaEkstrakurikuler || typeof data.anggotaEkstrakurikuler !== 'object') data.anggotaEkstrakurikuler = {};
      guru.pembina.forEach(activity => {
        const key = Object.keys(data.anggotaEkstrakurikuler).find(name => normalizeActivityName(name) === normalizeActivityName(activity));
        if (!key) data.anggotaEkstrakurikuler[activity] = [];
      });

      savePortalData(data);
      renderAdminData();
      if (window.bootstrap && window.bootstrap.Modal) window.bootstrap.Modal.getOrCreateInstance(document.getElementById('modalEditGuruAdmin')).hide();
      showToast(`Akun ${nama} berhasil diperbarui. Peran: ${roles.join(', ')}.`);
    });
  }

  function bindTableActions() {
    document.querySelectorAll('.btn-delete-row').forEach(function (btn) {
      btn.onclick = function () {
        const kind = this.dataset.kind;
        const itemId = this.dataset.id;
        const collectionKey = getCollectionKeyFromKind(kind);
        if (!collectionKey || !confirm('Yakin ingin menghapus data ini?')) return;

        const data = getPortalData();
        const targetItem = (data[collectionKey] || []).find(item => getRowIdentifier(kind, item) === String(itemId));
        if (!targetItem) {
          showToast('Data tidak ditemukan.');
          return;
        }

        data[collectionKey] = data[collectionKey].filter(item => getRowIdentifier(kind, item) !== String(itemId));

        // Rapikan relasi terkait saat entitas dihapus
        if (kind === 'guru') {
          (data.mapels || []).forEach(m => { if (m.pengampu === targetItem.nama) m.pengampu = 'Belum ditentukan'; });
          (data.kelass || []).forEach(k => { if (k.waliKelas === targetItem.nama) k.waliKelas = 'Belum ditentukan'; });
          (data.jadwals || []).forEach(j => { if (j.guru === targetItem.nama) j.guru = 'Belum ditentukan'; });
        } else if (kind === 'mapel') {
          (data.gurus || []).forEach(g => {
            if (g.mapelKode === targetItem.kode) {
              g.mapelKode = null;
              g.mapel = '';
              if (Array.isArray(g.roles)) g.roles = g.roles.filter(r => r !== 'guru_mapel');
              syncTeacherPrimaryRole(g);
            }
          });
        } else if (kind === 'kelas') {
          (data.gurus || []).forEach(g => {
            if (g.waliKelas === targetItem.nama) {
              g.waliKelas = null;
              if (Array.isArray(g.roles)) g.roles = g.roles.filter(r => r !== 'wali_kelas');
              syncTeacherPrimaryRole(g);
            }
          });
        }

        savePortalData(data);
        renderAdminData();
        showToast('Data berhasil dihapus.');
      };
    });

    document.querySelectorAll('.btn-edit-row').forEach(function (btn) {
      btn.onclick = function () {
        const kind = this.dataset.kind;
        const itemId = this.dataset.id;
        const collectionKey = getCollectionKeyFromKind(kind);
        if (!collectionKey) return;

        const data = getPortalData();
        const item = (data[collectionKey] || []).find(entry => getRowIdentifier(kind, entry) === String(itemId));

        if (!item) return;

        if (kind === 'guru') {
          openEditGuruModal(item, data);
          return;
        } else if (kind === 'kelas') {
          const newWali = prompt('Ubah wali kelas (ketik nama lengkap guru terdaftar, atau kosongkan untuk melepas wali kelas):', item.waliKelas || '');
          if (newWali === null) return;
          const trimmedWali = newWali.trim();
          if (!trimmedWali || trimmedWali.toLowerCase() === 'belum ditentukan') {
            item.waliKelas = 'Belum ditentukan';
            (data.gurus || []).forEach(other => {
              if (other.waliKelas === item.nama) {
                other.waliKelas = null;
                if (Array.isArray(other.roles)) other.roles = other.roles.filter(r => r !== 'wali_kelas');
                syncTeacherPrimaryRole(other);
              }
            });
          } else {
            const matchedGuru = (data.gurus || []).find(g => g.nama.toLowerCase() === trimmedWali.toLowerCase());
            if (!matchedGuru) {
              showToast(`Guru "${trimmedWali}" tidak ditemukan di Daftar Guru. Gunakan nama guru yang terdaftar.`);
              return;
            }
            const previousClassName = matchedGuru.waliKelas;
            if (previousClassName && previousClassName !== item.nama) {
              (data.kelass || []).forEach(k => {
                if (k.nama === previousClassName && k.waliKelas === matchedGuru.nama) {
                  k.waliKelas = 'Belum ditentukan';
                }
              });
            }
            item.waliKelas = matchedGuru.nama;
            (data.gurus || []).forEach(other => {
              if (other !== matchedGuru && other.waliKelas === item.nama) {
                other.waliKelas = null;
                if (Array.isArray(other.roles)) other.roles = other.roles.filter(r => r !== 'wali_kelas');
                syncTeacherPrimaryRole(other);
              }
            });
            matchedGuru.waliKelas = item.nama;
            matchedGuru.roles = Array.from(new Set([...(matchedGuru.roles || []), 'wali_kelas']));
            syncTeacherPrimaryRole(matchedGuru);
          }
        } else if (kind === 'mapel') {
          const newNama = prompt('Ubah nama mata pelajaran:', item.nama);
          if (newNama === null) return;
          const oldNama = item.nama;
          const trimmedNama = newNama.trim();
          const newKkmRaw = prompt('Ubah nilai KKM (0–100):', String(item.kkm ?? 75));
          if (trimmedNama) {
            item.nama = trimmedNama;
            (data.gurus || []).forEach(g => { if (g.mapelKode === item.kode) g.mapel = trimmedNama; });
            (data.jadwals || []).forEach(j => { if (j.mapel === oldNama) j.mapel = trimmedNama; });
          }
          if (newKkmRaw !== null && newKkmRaw.trim() !== '') {
            const parsedKkm = Number(newKkmRaw);
            if (Number.isFinite(parsedKkm) && parsedKkm >= 0 && parsedKkm <= 100) {
              item.kkm = Math.round(parsedKkm);
            }
          }
        } else if (kind === 'jadwal') {
          const newJam = prompt('Ubah jam pelajaran:', item.jam);
          if (newJam === null) return;
          item.jam = newJam.trim() || item.jam;
        }

        savePortalData(data);
        renderAdminData();
        showToast('Data berhasil diperbarui.');
      };
    });

    document.querySelectorAll('.btn-accept-ppdb').forEach(function (btn) {
      btn.onclick = function () {
        const ppdbId = String(this.dataset.ppdbId || '');
        const data = getPortalData();
        const entry = (data.ppdb || []).find((item, idx) => String(item.noReg || item.nisn || idx) === ppdbId);
        if (!entry) {
          showToast('Data pendaftar PPDB tidak ditemukan.');
          return;
        }
        if (entry.status === 'Diterima') {
          showToast('Pendaftar ini sudah diterima sebagai siswa.');
          return;
        }
        const nisn = String(entry.nisn || '').trim();
        if (!/^\d{10}$/.test(nisn)) {
          showToast('NISN pendaftar tidak valid (harus 10 digit angka).');
          return;
        }
        if ((data.siswas || []).some(s => String(s.nisn).trim() === nisn)) {
          showToast(`Siswa dengan NISN ${nisn} sudah terdaftar di data siswa.`);
          return;
        }
        if (!Array.isArray(data.kelass) || !data.kelass.length) {
          showToast('Belum ada kelas tersedia. Tambahkan kelas terlebih dahulu.');
          return;
        }
        const targetKelas = [...data.kelass].sort((a, b) => {
          const countA = (data.siswas || []).filter(s => s.kelas === a.nama && s.status !== 'Nonaktif').length;
          const countB = (data.siswas || []).filter(s => s.kelas === b.nama && s.status !== 'Nonaktif').length;
          return countA - countB;
        })[0];

        const isoBirthMatch = String(entry.ttl || '').match(/(\d{4}-\d{2}-\d{2})/);
        data.siswas.push({
          nisn,
          password: '123456',
          nama: entry.nama || 'Siswa Baru',
          kelas: targetKelas.nama,
          gender: entry.jenisKelamin || 'Laki-laki',
          status: 'Aktif',
          wali: entry.orangTua || 'Belum diisi',
          tanggalLahir: isoBirthMatch ? isoBirthMatch[1] : '',
          tempatTanggalLahir: entry.ttl || 'Belum diisi',
          alamat: entry.alamat || 'Belum diisi',
          noHpWali: entry.noHp || 'Belum diisi'
        });
        entry.status = 'Diterima';
        entry.kelasPenempatan = targetKelas.nama;
        savePortalData(data);
        renderAdminData();
        showToast(`${entry.nama} diterima sebagai siswa aktif di kelas ${targetKelas.nama} (password awal: 123456).`);
      };
    });

    document.querySelectorAll('.btn-delete-ppdb').forEach(function (btn) {
      btn.onclick = function () {
        const ppdbId = String(this.dataset.ppdbId || '');
        if (!confirm('Yakin ingin menghapus data pendaftar PPDB ini?')) return;
        const data = getPortalData();
        data.ppdb = (data.ppdb || []).filter((item, idx) => String(item.noReg || item.nisn || idx) !== ppdbId);
        savePortalData(data);
        renderAdminData();
        showToast('Data pendaftar PPDB berhasil dihapus.');
      };
    });
  }

  function bindAddForms() {
    // Form Tambah Kelas
    const formKelas = document.getElementById('formTambahKelas');
    if (formKelas) {
      formKelas.onsubmit = function (e) {
        e.preventDefault();
        const data = getPortalData();
        const nama = document.getElementById('inputNamaKelas').value.trim();
        const tingkat = document.getElementById('inputTingkatKelas').value;
        const wali = document.getElementById('inputWaliKelas').value;
        const kap = parseInt(document.getElementById('inputKapasitasKelas').value, 10) || 32;

        if (!nama) {
          showToast('Nama kelas wajib diisi.');
          return;
        }
        if ((data.kelass || []).some(k => k.nama.toLowerCase() === nama.toLowerCase())) {
          showToast(`Kelas "${nama}" sudah terdaftar.`);
          return;
        }

        let waliNama = 'Belum ditentukan';
        if (wali) {
          const matchedGuru = (data.gurus || []).find(g => g.nama === wali);
          if (matchedGuru) {
            if (matchedGuru.waliKelas && matchedGuru.waliKelas !== nama) {
              showToast(`${matchedGuru.nama} sudah menjadi wali kelas ${matchedGuru.waliKelas}. Pilih guru lain atau kosongkan wali kelas.`);
              return;
            }
            matchedGuru.waliKelas = nama;
            matchedGuru.roles = Array.from(new Set([...(matchedGuru.roles || []), 'wali_kelas']));
            syncTeacherPrimaryRole(matchedGuru);
            waliNama = matchedGuru.nama;
          }
        }
        data.kelass.push({ nama, tingkat, waliKelas: waliNama, kapasitas: kap, jmlSiswa: 0 });
        savePortalData(data);
        renderAdminData();

        const modalEl = document.getElementById('modalTambahKelas');
        if (modalEl && window.bootstrap) bootstrap.Modal.getInstance(modalEl)?.hide();

        showToast(`Kelas "${nama}" berhasil ditambahkan.`);
        formKelas.reset();
        populateAdminSelects(getPortalData());
      };
    }

    // Form Tambah Mapel
    const formMapel = document.getElementById('formTambahMapel');
    if (formMapel) {
      formMapel.onsubmit = function (e) {
        e.preventDefault();
        const data = getPortalData();
        const kode = document.getElementById('inputKodeMapel').value.trim().toUpperCase();
        const nama = document.getElementById('inputNamaMapel').value.trim();
        const guru = document.getElementById('inputGuruMapel').value;
        const kkm = parseInt(document.getElementById('inputKkmMapel').value, 10) || 75;

        if (!kode || !nama) {
          showToast('Kode dan nama mata pelajaran wajib diisi.');
          return;
        }
        if ((data.mapels || []).some(m => String(m.kode).toUpperCase() === kode)) {
          showToast(`Kode mata pelajaran "${kode}" sudah digunakan.`);
          return;
        }

        let pengampuNama = 'Belum ditentukan';
        if (guru) {
          const matchedGuru = (data.gurus || []).find(g => g.nama === guru);
          if (matchedGuru) {
            if (matchedGuru.mapelKode && matchedGuru.mapelKode !== kode) {
              showToast(`${matchedGuru.nama} sudah mengampu mapel ${matchedGuru.mapelKode}. Pilih guru lain atau kosongkan pengampu.`);
              return;
            }
            matchedGuru.mapelKode = kode;
            matchedGuru.mapel = nama;
            matchedGuru.roles = Array.from(new Set([...(matchedGuru.roles || []), 'guru_mapel']));
            syncTeacherPrimaryRole(matchedGuru);
            pengampuNama = matchedGuru.nama;
          }
        }
        data.mapels.push({ kode, nama, pengampu: pengampuNama, kkm });
        savePortalData(data);
        renderAdminData();

        const modalEl = document.getElementById('modalTambahMapel');
        if (modalEl && window.bootstrap) bootstrap.Modal.getInstance(modalEl)?.hide();

        showToast(`Mata pelajaran "${nama}" berhasil ditambahkan.`);
        formMapel.reset();
        populateAdminSelects(getPortalData());
      };
    }

    // Form Tambah Jadwal
    const formJadwal = document.getElementById('formTambahJadwal');
    if (formJadwal) {
      formJadwal.onsubmit = function (e) {
        e.preventDefault();
        const data = getPortalData();
        const hari = document.getElementById('inputHariJadwal').value;
        const jam = document.getElementById('inputJamJadwal').value.trim();
        const kelas = document.getElementById('inputKelasJadwal').value;
        const mapel = document.getElementById('inputMapelJadwal').value;
        const guru = document.getElementById('inputGuruJadwal').value;

        if (!hari || !jam || !kelas || !mapel || !guru) {
          showToast('Hari, jam, kelas, mata pelajaran, dan guru wajib diisi.');
          return;
        }
        const normJam = jam.replace(/\s+/g, '').toLowerCase();
        const classConflict = (data.jadwals || []).find(j =>
          j.hari === hari &&
          String(j.jam || '').replace(/\s+/g, '').toLowerCase() === normJam &&
          j.kelas === kelas
        );
        if (classConflict) {
          showToast(`Bentrok jadwal: kelas ${kelas} sudah memiliki pelajaran ${classConflict.mapel} pada ${hari} (${classConflict.jam}).`);
          return;
        }
        const teacherConflict = (data.jadwals || []).find(j =>
          j.hari === hari &&
          String(j.jam || '').replace(/\s+/g, '').toLowerCase() === normJam &&
          j.guru === guru
        );
        if (teacherConflict) {
          showToast(`Bentrok jadwal: ${guru} sudah mengajar di kelas ${teacherConflict.kelas} pada ${hari} (${teacherConflict.jam}).`);
          return;
        }
        data.jadwals.push({ id: Date.now(), hari, jam, kelas, mapel, guru });
        savePortalData(data);
        renderAdminData();

        const modalEl = document.getElementById('modalTambahJadwal');
        if (modalEl && window.bootstrap) bootstrap.Modal.getInstance(modalEl)?.hide();

        showToast(`Jadwal ${mapel} (${hari}) berhasil ditambahkan.`);
        formJadwal.reset();
        populateAdminSelects(getPortalData());
      };
    }

    // Form Tambah Akun Guru: semua kewenangan disimpan di satu akun.
    const formGuru = document.getElementById('formAkunGuru');
    if (formGuru) {
      formGuru.onsubmit = function (e) {
        e.preventDefault();
        const data = getPortalData();
        const nama = document.getElementById('addGuruNama').value.trim();
        const nip = document.getElementById('addGuruNip').value.trim();
        const mapel = document.getElementById('addGuruMapel').value.trim();
        const waliKelas = document.getElementById('addGuruWaliKelas').value;
        const pembinaText = document.getElementById('addGuruPembina').value.trim();
        const username = document.getElementById('addGuruUsername').value.trim().toLowerCase();
        const password = document.getElementById('addGuruPassword').value;

        if (!nama || !nip || !username || !password) {
          showToast('Nama, NIP, username, dan password awal wajib diisi.');
          return;
        }

        // Alias username lama hanya dipakai untuk kompatibilitas login,
        // bukan untuk membuat akun baru yang ambigu.
        const canonicalUsername = canonicalTeacherUsername(username);
        if (username === 'admin' || canonicalUsername !== username) {
          showToast(`Username "${username}" tidak diizinkan atau merupakan alias akun lama. Gunakan username baru yang unik.`);
          return;
        }

        const existingAccount = data.gurus.some(g =>
          String(g.nip || '').trim() === nip || String(g.username || '').toLowerCase() === username
        ) || (data.siswas || []).some(s =>
          String(s.nisn || '').toLowerCase() === username ||
          (s.username && String(s.username).toLowerCase() === username)
        );
        if (existingAccount) {
          showToast('NIP atau username sudah digunakan. Satu guru hanya boleh memiliki satu akun.');
          return;
        }

        if (waliKelas) {
          const existingWali = data.gurus.find(g =>
            (Array.isArray(g.roles) ? g.roles.includes('wali_kelas') : g.role === 'wali_kelas') &&
            g.waliKelas === waliKelas
          );
          if (existingWali) {
            showToast(`${waliKelas} sudah memiliki wali kelas ${existingWali.nama}.`);
            return;
          }
        }

        let mapelKode = null;
        let namaMapel = '';
        if (mapel) {
          const matchedMapel = data.mapels.find(m =>
            String(m.kode).toLowerCase() === mapel.toLowerCase() ||
            String(m.nama).toLowerCase() === mapel.toLowerCase()
          );
          if (matchedMapel) {
            mapelKode = matchedMapel.kode;
            namaMapel = matchedMapel.nama;
          } else {
            const normalized = mapel.toUpperCase();
            if (normalized.includes('PJOK') || normalized.includes('JASMANI')) mapelKode = 'PJOK';
            else if (normalized.includes('IPA')) mapelKode = 'IPA';
            else if (normalized.includes('PAI') || normalized.includes('AGAMA ISLAM')) mapelKode = 'PAI';
            else if (normalized.includes('MATEMATIKA')) mapelKode = 'MTK';
            else if (normalized.includes('INDONESIA')) mapelKode = 'BIN';
            else if (normalized.includes('INGGRIS')) mapelKode = 'ING';
            else mapelKode = normalized.replace(/[^A-Z0-9]/g, '').slice(0, 6) || null;
            namaMapel = mapel;
          }

          if (mapelKode) {
            const existingMapelGuru = data.gurus.find(g =>
              (Array.isArray(g.roles) ? g.roles.includes('guru_mapel') : g.role === 'guru_mapel') &&
              g.mapelKode === mapelKode
            );
            if (existingMapelGuru) {
              showToast(`Mapel ${mapelKode} sudah diampu oleh ${existingMapelGuru.nama}.`);
              return;
            }
            const targetMapelObj = data.mapels.find(m => m.kode === mapelKode);
            if (targetMapelObj) {
              targetMapelObj.pengampu = nama;
              namaMapel = targetMapelObj.nama;
            } else {
              data.mapels.push({ kode: mapelKode, nama: mapel, pengampu: nama, kkm: 75 });
            }
          }
        }

        const pembina = pembinaText
          ? pembinaText.split(',').map(item => canonicalActivityName(item)).filter(Boolean)
          : [];
        const roles = [];
        if (mapelKode) roles.push('guru_mapel');
        if (waliKelas) roles.push('wali_kelas');
        if (pembina.length) roles.push('pembina');

        if (!roles.length) {
          showToast('Isi setidaknya satu tugas: mata pelajaran, wali kelas, atau pembina.');
          return;
        }

        data.gurus.push({
          id: 'g-' + Date.now(),
          nip,
          password,
          nama,
          username,
          mapel: namaMapel,
          mapelKode,
          role: mapelKode ? 'guru_mapel' : (waliKelas ? 'wali_kelas' : 'pembina'),
          roles,
          waliKelas: waliKelas || null,
          pembina
        });

        if (waliKelas) {
          const targetKelas = (data.kelass || []).find(k => k.nama === waliKelas);
          if (targetKelas) targetKelas.waliKelas = nama;
        }
        if (!data.anggotaEkstrakurikuler || typeof data.anggotaEkstrakurikuler !== 'object') {
          data.anggotaEkstrakurikuler = {};
        }
        pembina.forEach(activity => {
          const key = Object.keys(data.anggotaEkstrakurikuler).find(name => normalizeActivityName(name) === normalizeActivityName(activity));
          if (!key) data.anggotaEkstrakurikuler[activity] = [];
        });

        savePortalData(data);
        renderAdminData();
        showToast(`Akun guru ${nama} berhasil dibuat dengan ${roles.length} jenis kewenangan.`);
        formGuru.reset();
        const pwdInput = document.getElementById('addGuruPassword');
        if (pwdInput) pwdInput.value = '123456';
        populateAdminSelects(getPortalData());
      };
    }

    // Form Tambah Akun Siswa
    const formSiswa = document.getElementById('formAkunSiswa');
    if (formSiswa) {
      formSiswa.onsubmit = function (e) {
        e.preventDefault();
        const data = getPortalData();
        const nama = document.getElementById('addSiswaNama')?.value.trim() || '';
        const nisn = document.getElementById('addSiswaNisn')?.value.trim() || '';
        const kelas = document.getElementById('addSiswaKelas')?.value || '';
        const gender = document.getElementById('addSiswaGender')?.value || 'Laki-laki';
        const wali = document.getElementById('addSiswaWali')?.value.trim() || '';
        const tanggalLahir = document.getElementById('addSiswaTglLahir')?.value || '';
        const rawUsername = document.getElementById('addSiswaUsername')?.value.trim().toLowerCase() || '';
        const password = document.getElementById('addSiswaPassword')?.value || '';

        if (!nama || !nisn || !kelas || !password) {
          showToast('Nama siswa, NISN, kelas, dan password awal wajib diisi.');
          return;
        }
        if (!/^\d{10}$/.test(nisn)) {
          showToast('NISN harus berupa tepat 10 digit angka.');
          return;
        }
        if (rawUsername === 'admin' || (rawUsername && canonicalTeacherUsername(rawUsername) !== rawUsername)) {
          showToast('Username alias tersebut tidak dapat digunakan.');
          return;
        }

        const duplicateStudent = (data.siswas || []).some(s =>
          String(s.nisn).trim() === nisn ||
          (rawUsername && (String(s.nisn).toLowerCase() === rawUsername || (s.username && String(s.username).toLowerCase() === rawUsername)))
        );
        const duplicateTeacher = (data.gurus || []).some(g =>
          String(g.nip || '').trim() === nisn ||
          String(g.username || '').toLowerCase() === nisn.toLowerCase() ||
          (rawUsername && String(g.username || '').toLowerCase() === rawUsername)
        );
        if (duplicateStudent || duplicateTeacher) {
          showToast('NISN atau username sudah terdaftar pada akun lain.');
          return;
        }

        const newStudent = {
          nisn,
          password,
          nama,
          kelas,
          gender,
          status: 'Aktif',
          wali: wali || 'Belum diisi',
          tanggalLahir: tanggalLahir || ''
        };
        if (rawUsername && rawUsername !== nisn.toLowerCase()) {
          newStudent.username = rawUsername;
        }

        data.siswas.push(newStudent);
        savePortalData(data);
        renderAdminData();
        showToast(`Akun siswa ${nama} (NISN: ${nisn}) berhasil ditambahkan ke kelas ${kelas}.`);
        formSiswa.reset();
        const pwdSiswa = document.getElementById('addSiswaPassword');
        if (pwdSiswa) pwdSiswa.value = '123456';
        populateAdminSelects(getPortalData());
      };
    }
  }

  // Form daftar peserta ekstrakurikuler
  const formAnggotaEkstra = document.getElementById('formAnggotaEkstrakurikuler');
  if (formAnggotaEkstra) {
    formAnggotaEkstra.addEventListener('submit', function (e) {
      e.preventDefault();
      const data = getPortalData();
      const activity = canonicalActivityName(document.getElementById('adminPilihEkstra')?.value || '');
      const nisn = String(document.getElementById('adminPilihSiswaEkstra')?.value || '');
      const student = data.siswas.find(item => String(item.nisn) === nisn && item.status !== 'Nonaktif');
      if (!activity || !student) {
        showToast('Pilih kegiatan dan siswa aktif terlebih dahulu.');
        return;
      }
      const key = getMembershipEntry(data, activity);
      if (!key) {
        showToast('Kegiatan tidak valid.');
        return;
      }
      const members = data.anggotaEkstrakurikuler[key];
      if (members.map(String).includes(nisn)) {
        showToast(`${student.nama} sudah terdaftar pada ${activity}.`);
        return;
      }
      members.push(nisn);
      savePortalData(data);
      renderAdminData();
      const activitySelect = document.getElementById('adminPilihEkstra');
      if (activitySelect) activitySelect.value = activity;
      renderEkstraMembershipManager();
      showToast(`${student.nama} berhasil didaftarkan sebagai peserta ${activity}.`);
    });
  }
  const adminActivitySelect = document.getElementById('adminPilihEkstra');
  if (adminActivitySelect) adminActivitySelect.addEventListener('change', renderEkstraMembershipManager);

  ['filterAlMzKategori', 'filterAlMzRentang', 'filterBukanFkKategori', 'filterAndKelas', 'filterAndGender', 'filterUsiaKategori'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('change', renderLaporanFilterData);
  });
  const btnResetFilterAnd = document.getElementById('btnResetFilterAnd');
  if (btnResetFilterAnd) {
    btnResetFilterAnd.addEventListener('click', function () {
      const kelasEl = document.getElementById('filterAndKelas');
      const genderEl = document.getElementById('filterAndGender');
      if (kelasEl && kelasEl.options.length) kelasEl.selectedIndex = 0;
      if (genderEl) genderEl.value = 'Laki-laki';
      renderLaporanFilterData();
    });
  }

  function bindSectionNavigation() {
    const pageSections = document.querySelectorAll('.page-section');
    const sidebarLinks = document.querySelectorAll('.sidebar-nav .nav-link[href^="#"]');

    if (!pageSections.length || !sidebarLinks.length) return;

    function showSection(sectionId) {
      pageSections.forEach(function (section) {
        section.classList.toggle('d-none', section.id !== sectionId);
      });

      sidebarLinks.forEach(function (link) {
        const isActive = link.getAttribute('href') === '#' + sectionId;
        link.classList.toggle('active', isActive);
      });
    }

    sidebarLinks.forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        const targetId = this.getAttribute('href')?.replace('#', '');
        if (targetId) showSection(targetId);
      });
    });

    const hash = window.location.hash.replace('#', '');
    if (hash && document.getElementById(hash)) {
      showSection(hash);
    }
  }

  renderAdminData();
  bindAddForms();
  bindEditGuruForm();
  bindSectionNavigation();
});
