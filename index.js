(function () {
  'use strict';

  var HASH_PAGE_MAP = {
    profil: 'profil.html',
    kurikulum: 'kurikulum.html',
    guru: 'guru.html',
    mapel: 'mapel.html',
    ppdb: 'ppdb.html',
    pendaftaran: 'pendaftaran.html',
    berita: 'berita.html',
    login: 'login.html'
  };

  // Kompatibilitas tautan lama berbentuk index.html#<halaman>
  function redirectLegacyHash() {
    var rawHash = (window.location.hash || '').replace(/^#/, '').trim().toLowerCase();
    if (!rawHash) return false;

    if (rawHash === 'home' || rawHash === 'sec-home') {
      if (window.history && typeof window.history.replaceState === 'function') {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
      return false;
    }

    var normalizedKey = rawHash.replace(/^sec-/, '');
    var targetFile = HASH_PAGE_MAP[normalizedKey];
    if (targetFile) {
      window.location.replace(targetFile);
      return true;
    }
    return false;
  }

  if (redirectLegacyHash()) return;

  window.addEventListener('hashchange', redirectLegacyHash);

  // Efek bayangan navbar saat halaman digulir
  var navbar = document.getElementById('mainNavbar');
  if (navbar) {
    window.addEventListener('scroll', function () {
      navbar.classList.toggle('navbar-scrolled', window.scrollY > 30);
    });
  }

  // Sinkronkan jumlah ringkasan guru & mapel pada kartu beranda dengan data portal
  function syncHomeSummaryCounts() {
    if (typeof getPortalData !== 'function') return;
    var data = getPortalData();
    var teacherCountEl = document.getElementById('homeTeacherCount');
    var subjectCountEl = document.getElementById('homeSubjectCount');

    if (teacherCountEl && Array.isArray(data.gurus)) {
      teacherCountEl.textContent = String(data.gurus.length);
    }
    if (subjectCountEl && Array.isArray(data.mapels)) {
      subjectCountEl.textContent = String(data.mapels.length);
    }
  }

  // Fallback jika ada pemanggilan showPage(pageId) dari skrip lama
  window.showPage = function (pageId) {
    var key = String(pageId || '').trim().toLowerCase().replace(/^sec-/, '');
    if (!key || key === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (HASH_PAGE_MAP[key]) {
      window.location.href = HASH_PAGE_MAP[key];
    }
  };

  syncHomeSummaryCounts();
  window.addEventListener('portal-data-updated', syncHomeSummaryCounts);
  window.addEventListener('storage', function (event) {
    if (event.key === 'portal_akademik_data') syncHomeSummaryCounts();
  });
})();
