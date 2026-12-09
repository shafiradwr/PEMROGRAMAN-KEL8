/* ==========================================================================
   Portal Akademik — Data Store (Prototype LocalStorage & Shared Logic)
   2 Kelas (VII-A & VII-B), 7 Siswa per Kelas = Total 14 Siswa
   8 akun guru/tendik dummy dengan satu akun per orang; peran tambahan digabung per akun
   ========================================================================== */

const DEFAULT_PORTAL_DATA = {
  demoBaseSeedVersion: 1,
  demoTeacherAccountVersion: 2,
  demoTeacherDirectoryVersion: 2,
  demoStudentFilterDataVersion: 1,
  // Satu orang guru memiliki satu akun; roles berisi seluruh kewenangan akun tersebut.
  gurus: [
    { id: 'g1', nip: '198203152008012003', password: '123456', nama: 'Dewi Kartika, S.Pd.', mapel: 'Ilmu Pengetahuan Alam (IPA)', role: 'guru_mapel', roles: ['guru_mapel'], mapelKode: 'IPA', waliKelas: null, pembina: [], username: 'guru.ipa' },
    { id: 'g2', nip: '198501012010011001', password: '123456', nama: 'Ahmad Fauzan, S.Pd.', mapel: 'Pendidikan Agama Islam (PAI)', role: 'guru_mapel', roles: ['guru_mapel', 'wali_kelas'], mapelKode: 'PAI', waliKelas: 'VII-B', pembina: [], username: 'wali.vii.b' },
    { id: 'g3', nip: '197908222005011002', password: '123456', nama: 'Budi Santoso, M.Pd.', mapel: 'Matematika', role: 'guru_mapel', roles: ['guru_mapel'], mapelKode: 'MTK', waliKelas: null, pembina: [], username: 'guru.matematika' },
    { id: 'g4', nip: '198811042011012004', password: '123456', nama: 'Siti Rahmawati, S.Pd.', mapel: 'Bahasa Indonesia', role: 'guru_mapel', roles: ['guru_mapel'], mapelKode: 'BIN', waliKelas: null, pembina: [], username: 'guru.indonesia' },
    { id: 'g5', nip: '199004122015031005', password: '123456', nama: 'Eko Prasetyo, S.Pd.', mapel: 'Bahasa Inggris', role: 'guru_mapel', roles: ['guru_mapel', 'pembina'], mapelKode: 'ING', waliKelas: null, pembina: ['English Club'], username: 'guru.inggris' },
    { id: 'g6', nip: '198306202009022001', password: '123456', nama: 'Rina Marlina, S.Pd.', mapel: 'Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)', role: 'guru_mapel', roles: ['guru_mapel', 'wali_kelas', 'pembina'], mapelKode: 'PJOK', waliKelas: 'VII-A', pembina: ['Pramuka'], username: 'wali.vii.a' },
    { id: 'g7', nip: '199112122016011006', password: '123456', nama: 'Fajar Nugraha, S.Pd.', mapel: '', role: 'pembina', roles: ['pembina'], mapelKode: null, waliKelas: null, pembina: ['Rohis'], username: 'pembina.rohis' },
    // Tendik muda (19 th) sebagai sampel data usia 10-20 pada Laporan Usia. tanggalLahir diisi eksplisit.
    { id: 'g8', nip: '200703102026012008', password: '123456', nama: 'Alya Putri Maharani, S.Sn.', mapel: '', role: 'pembina', roles: ['pembina'], mapelKode: null, waliKelas: null, pembina: ['Seni Musik'], username: 'pembina.musik', tanggalLahir: '2007-03-10' }
  ],

  // 2. Data Mata Pelajaran (6 Mapel Utama)
  mapels: [
    { kode: 'IPA', nama: 'Ilmu Pengetahuan Alam', pengampu: 'Dewi Kartika, S.Pd.', kkm: 72 },
    { kode: 'PAI', nama: 'Pendidikan Agama Islam', pengampu: 'Ahmad Fauzan, S.Pd.', kkm: 75 },
    { kode: 'MTK', nama: 'Matematika', pengampu: 'Budi Santoso, M.Pd.', kkm: 75 },
    { kode: 'BIN', nama: 'Bahasa Indonesia', pengampu: 'Siti Rahmawati, S.Pd.', kkm: 75 },
    { kode: 'ING', nama: 'Bahasa Inggris', pengampu: 'Eko Prasetyo, S.Pd.', kkm: 70 },
    { kode: 'PJOK', nama: 'Pendidikan Jasmani, Olahraga, dan Kesehatan', pengampu: 'Rina Marlina, S.Pd.', kkm: 75 }
  ],

  // 3. Data Kelas (2 Kelas Saja: VII-A & VII-B)
  kelass: [
    { nama: 'VII-A', tingkat: 'VII', waliKelas: 'Rina Marlina, S.Pd.', kapasitas: 30, jmlSiswa: 7 },
    { nama: 'VII-B', tingkat: 'VII', waliKelas: 'Ahmad Fauzan, S.Pd.', kapasitas: 30, jmlSiswa: 7 }
  ],

  // 4. Jadwal Mengajar Guru
  jadwals: [
    { id: 1, hari: 'Senin', jam: '07.30 - 09.00', kelas: 'VII-A', mapel: 'Matematika', guru: 'Budi Santoso, M.Pd.' },
    { id: 2, hari: 'Senin', jam: '09.15 - 10.45', kelas: 'VII-A', mapel: 'Ilmu Pengetahuan Alam', guru: 'Dewi Kartika, S.Pd.' },
    { id: 3, hari: 'Selasa', jam: '07.30 - 09.00', kelas: 'VII-A', mapel: 'Bahasa Indonesia', guru: 'Siti Rahmawati, S.Pd.' },
    { id: 4, hari: 'Selasa', jam: '09.15 - 10.45', kelas: 'VII-B', mapel: 'Pendidikan Agama Islam', guru: 'Ahmad Fauzan, S.Pd.' },
    { id: 5, hari: 'Rabu', jam: '07.30 - 09.00', kelas: 'VII-B', mapel: 'Bahasa Inggris', guru: 'Eko Prasetyo, S.Pd.' },
    { id: 6, hari: 'Kamis', jam: '07.30 - 09.00', kelas: 'VII-A', mapel: 'Pendidikan Jasmani, Olahraga, dan Kesehatan', guru: 'Rina Marlina, S.Pd.' },
    { id: 7, hari: 'Jumat', jam: '07.30 - 09.00', kelas: 'VII-B', mapel: 'Pendidikan Jasmani, Olahraga, dan Kesehatan', guru: 'Rina Marlina, S.Pd.' }
  ],

  // 5. Data Siswa (2 Kelas x 7 Siswa = 14 Siswa Total, mencakup awalan A-L dan M-Z serta tanggal lahir)
  siswas: [
    // Kelas VII-A (7 Siswa)
    { nisn: '0091234561', password: '123456', nama: 'Bagas Prasetyo', kelas: 'VII-A', gender: 'Laki-laki', status: 'Aktif', wali: 'Suparjo', tanggalLahir: '2013-05-12' },
    { nisn: '0091234562', password: '123456', nama: 'Citra Ayu Lestari', kelas: 'VII-A', gender: 'Perempuan', status: 'Aktif', wali: 'Budi Utomo', tanggalLahir: '2013-08-24' },
    { nisn: '0091234563', password: '123456', nama: 'Doni Setiawan', kelas: 'VII-A', gender: 'Laki-laki', status: 'Aktif', wali: 'Hardi', tanggalLahir: '2013-11-03' },
    { nisn: '0091234564', password: '123456', nama: 'Eka Putri Wulandari', kelas: 'VII-A', gender: 'Perempuan', status: 'Aktif', wali: 'Slamet', tanggalLahir: '2014-02-17' },
    { nisn: '0091234565', password: '123456', nama: 'Farhan Maulana', kelas: 'VII-A', gender: 'Laki-laki', status: 'Aktif', wali: 'Rahmat', tanggalLahir: '2013-09-29' },
    { nisn: '0091234571', password: '123456', nama: 'Muhammad Rizky Pratama', kelas: 'VII-A', gender: 'Laki-laki', status: 'Aktif', wali: 'Hendra Gunawan', tanggalLahir: '2013-07-14' },
    { nisn: '0091234572', password: '123456', nama: 'Nadia Kusuma Putri', kelas: 'VII-A', gender: 'Perempuan', status: 'Aktif', wali: 'Agus Salim', tanggalLahir: '2014-01-22' },

    // Kelas VII-B (7 Siswa)
    { nisn: '0091234566', password: '123456', nama: 'Gita Ramadhani', kelas: 'VII-B', gender: 'Perempuan', status: 'Aktif', wali: 'Suryo', tanggalLahir: '2013-06-08' },
    { nisn: '0091234567', password: '123456', nama: 'Hendra Wijaya', kelas: 'VII-B', gender: 'Laki-laki', status: 'Aktif', wali: 'Bambang', tanggalLahir: '2013-04-19' },
    { nisn: '0091234568', password: '123456', nama: 'Indah Permata', kelas: 'VII-B', gender: 'Perempuan', status: 'Aktif', wali: 'Mulyadi', tanggalLahir: '2014-03-11' },
    { nisn: '0091234569', password: '123456', nama: 'Joko Susilo', kelas: 'VII-B', gender: 'Laki-laki', status: 'Aktif', wali: 'Darmo', tanggalLahir: '2013-10-25' },
    { nisn: '0091234570', password: '123456', nama: 'Kartika Sari', kelas: 'VII-B', gender: 'Perempuan', status: 'Aktif', wali: 'Sugeng', tanggalLahir: '2014-01-09' },
    { nisn: '0091234573', password: '123456', nama: 'Rafi Alfarizi', kelas: 'VII-B', gender: 'Laki-laki', status: 'Aktif', wali: 'Yusuf Hidayat', tanggalLahir: '2013-12-05' },
    { nisn: '0091234574', password: '123456', nama: 'Zahra Aulia Rahman', kelas: 'VII-B', gender: 'Perempuan', status: 'Aktif', wali: 'Abdul Rahman', tanggalLahir: '2014-04-18' }
  ],

  // 6. Nilai Pelajaran per Siswa
  nilaiPelajaran: {
    '0091234561': { // Bagas Prasetyo (VII-A)
      IPA: { tugas: 82, uts: 80, uas: 85, akhir: 82.6, status: 'Lengkap' },
      PAI: { tugas: 90, uts: 88, uas: 90, akhir: 89.4, status: 'Lengkap' },
      MTK: { tugas: 85, uts: 80, uas: 88, akhir: 84.7, status: 'Lengkap' },
      BIN: { tugas: 88, uts: 85, uas: 90, akhir: 87.9, status: 'Lengkap' },
      ING: { tugas: 90, uts: 88, uas: 92, akhir: 90.2, status: 'Lengkap' },
      PJOK: { tugas: 90, uts: 88, uas: 92, akhir: 90.2, status: 'Lengkap' }
    },
    '0091234562': { // Citra Ayu Lestari (VII-A)
      IPA: { tugas: 85, uts: 82, uas: 88, akhir: 85.3, status: 'Lengkap' },
      PAI: { tugas: 88, uts: 85, uas: 90, akhir: 87.9, status: 'Lengkap' },
      MTK: { tugas: 90, uts: 85, uas: 88, akhir: 87.7, status: 'Lengkap' },
      BIN: { tugas: 92, uts: 90, uas: 94, akhir: 92.2, status: 'Lengkap' },
      ING: { tugas: 88, uts: 84, uas: 86, akhir: 86.0, status: 'Lengkap' },
      PJOK: { tugas: 88, uts: 90, uas: 91, akhir: 89.8, status: 'Lengkap' }
    },
    '0091234563': { // Doni Setiawan (VII-A)
      IPA: { tugas: 78, uts: 76, uas: 80, akhir: 78.2, status: 'Lengkap' },
      PAI: { tugas: 82, uts: 79, uas: 84, akhir: 81.9, status: 'Lengkap' },
      MTK: { tugas: 80, uts: 78, uas: 82, akhir: 80.2, status: 'Lengkap' },
      BIN: { tugas: 80, uts: 82, uas: 83, akhir: 81.8, status: 'Lengkap' },
      ING: { tugas: 79, uts: 77, uas: 81, akhir: 79.2, status: 'Lengkap' },
      PJOK: { tugas: 80, uts: 82, uas: 84, akhir: 82.2, status: 'Lengkap' }
    },
    '0091234564': { // Eka Putri Wulandari (VII-A)
      IPA: { tugas: 88, uts: 86, uas: 90, akhir: 88.2, status: 'Lengkap' },
      PAI: { tugas: 90, uts: 89, uas: 92, akhir: 90.5, status: 'Lengkap' },
      MTK: { tugas: 87, uts: 84, uas: 89, akhir: 86.9, status: 'Lengkap' },
      BIN: { tugas: 91, uts: 88, uas: 93, akhir: 90.9, status: 'Lengkap' },
      ING: { tugas: 89, uts: 87, uas: 91, akhir: 89.2, status: 'Lengkap' },
      PJOK: { tugas: 92, uts: 90, uas: 94, akhir: 92.2, status: 'Lengkap' }
    },
    '0091234565': { // Farhan Maulana (VII-A)
      IPA: { tugas: 76, uts: 74, uas: 79, akhir: 76.6, status: 'Lengkap' },
      PAI: { tugas: 80, uts: 78, uas: 82, akhir: 80.2, status: 'Lengkap' },
      MTK: { tugas: 84, uts: 82, uas: 85, akhir: 83.8, status: 'Lengkap' },
      BIN: { tugas: 82, uts: 80, uas: 84, akhir: 82.2, status: 'Lengkap' },
      ING: { tugas: 78, uts: 77, uas: 80, akhir: 78.5, status: 'Lengkap' },
      PJOK: { tugas: 78, uts: 80, uas: 82, akhir: 80.2, status: 'Lengkap' }
    },
    '0091234566': { // Gita Ramadhani (VII-B)
      IPA: { tugas: 80, uts: 78, uas: 82, akhir: 80.2, status: 'Lengkap' },
      PAI: { tugas: 85, uts: 82, uas: 88, akhir: 85.3, status: 'Lengkap' },
      MTK: { tugas: 82, uts: 80, uas: 85, akhir: 82.6, status: 'Lengkap' },
      BIN: { tugas: 85, uts: 84, uas: 88, akhir: 85.9, status: 'Lengkap' },
      ING: { tugas: 84, uts: 80, uas: 85, akhir: 83.2, status: 'Lengkap' },
      PJOK: { tugas: 86, uts: 88, uas: 90, akhir: 88.2, status: 'Lengkap' }
    },
    '0091234567': { // Hendra Wijaya (VII-B)
      IPA: { tugas: 72, uts: 70, uas: 75, akhir: 72.6, status: 'Lengkap' },
      PAI: { tugas: 78, uts: 76, uas: 80, akhir: 78.2, status: 'Lengkap' },
      MTK: { tugas: 80, uts: 78, uas: 83, akhir: 80.6, status: 'Lengkap' },
      BIN: { tugas: 79, uts: 76, uas: 81, akhir: 78.9, status: 'Lengkap' },
      ING: { tugas: 75, uts: 74, uas: 78, akhir: 75.9, status: 'Lengkap' },
      PJOK: { tugas: 75, uts: 78, uas: 80, akhir: 77.9, status: 'Lengkap' }
    },
    '0091234568': { // Indah Permata (VII-B)
      IPA: { tugas: 86, uts: 83, uas: 89, akhir: 86.3, status: 'Lengkap' },
      PAI: { tugas: 90, uts: 88, uas: 91, akhir: 89.8, status: 'Lengkap' },
      MTK: { tugas: 88, uts: 85, uas: 90, akhir: 87.9, status: 'Lengkap' },
      BIN: { tugas: 92, uts: 89, uas: 94, akhir: 91.9, status: 'Lengkap' },
      ING: { tugas: 90, uts: 87, uas: 92, akhir: 89.9, status: 'Lengkap' },
      PJOK: { tugas: 90, uts: 92, uas: 94, akhir: 92.2, status: 'Lengkap' }
    },
    '0091234569': { // Joko Susilo (VII-B)
      IPA: { tugas: 74, uts: 72, uas: 77, akhir: 74.6, status: 'Lengkap' },
      PAI: { tugas: 80, uts: 78, uas: 82, akhir: 80.2, status: 'Lengkap' },
      MTK: { tugas: 78, uts: 75, uas: 80, akhir: 77.9, status: 'Lengkap' },
      BIN: { tugas: 81, uts: 79, uas: 83, akhir: 81.2, status: 'Lengkap' },
      ING: { tugas: 76, uts: 75, uas: 79, akhir: 76.9, status: 'Lengkap' },
      PJOK: { tugas: 76, uts: 75, uas: 78, akhir: 76.5, status: 'Lengkap' }
    },
    '0091234570': { // Kartika Sari (VII-B)
      IPA: { tugas: 89, uts: 86, uas: 91, akhir: 88.9, status: 'Lengkap' },
      PAI: { tugas: 88, uts: 85, uas: 90, akhir: 87.9, status: 'Lengkap' },
      MTK: { tugas: 90, uts: 87, uas: 92, akhir: 89.9, status: 'Lengkap' },
      BIN: { tugas: 91, uts: 89, uas: 93, akhir: 91.2, status: 'Lengkap' },
      ING: { tugas: 88, uts: 86, uas: 90, akhir: 88.2, status: 'Lengkap' },
      PJOK: { tugas: 93, uts: 91, uas: 95, akhir: 93.2, status: 'Lengkap' }
    },
    '0091234571': { // Muhammad Rizky Pratama (VII-A)
      IPA: { tugas: 84, uts: 82, uas: 86, akhir: 84.2, status: 'Lengkap' },
      PAI: { tugas: 88, uts: 86, uas: 90, akhir: 88.2, status: 'Lengkap' },
      MTK: { tugas: 86, uts: 84, uas: 88, akhir: 86.2, status: 'Lengkap' },
      BIN: { tugas: 85, uts: 83, uas: 87, akhir: 85.2, status: 'Lengkap' },
      ING: { tugas: 82, uts: 80, uas: 84, akhir: 82.2, status: 'Lengkap' },
      PJOK: { tugas: 89, uts: 87, uas: 90, akhir: 88.8, status: 'Lengkap' }
    },
    '0091234572': { // Nadia Kusuma Putri (VII-A)
      IPA: { tugas: 90, uts: 88, uas: 92, akhir: 90.2, status: 'Lengkap' },
      PAI: { tugas: 91, uts: 89, uas: 93, akhir: 91.2, status: 'Lengkap' },
      MTK: { tugas: 88, uts: 86, uas: 90, akhir: 88.2, status: 'Lengkap' },
      BIN: { tugas: 92, uts: 90, uas: 94, akhir: 92.2, status: 'Lengkap' },
      ING: { tugas: 90, uts: 88, uas: 91, akhir: 89.8, status: 'Lengkap' },
      PJOK: { tugas: 88, uts: 86, uas: 90, akhir: 88.2, status: 'Lengkap' }
    },
    '0091234573': { // Rafi Alfarizi (VII-B)
      IPA: { tugas: 80, uts: 78, uas: 82, akhir: 80.2, status: 'Lengkap' },
      PAI: { tugas: 84, uts: 82, uas: 86, akhir: 84.2, status: 'Lengkap' },
      MTK: { tugas: 85, uts: 82, uas: 87, akhir: 84.9, status: 'Lengkap' },
      BIN: { tugas: 82, uts: 80, uas: 84, akhir: 82.2, status: 'Lengkap' },
      ING: { tugas: 81, uts: 79, uas: 83, akhir: 81.2, status: 'Lengkap' },
      PJOK: { tugas: 87, uts: 85, uas: 89, akhir: 87.2, status: 'Lengkap' }
    },
    '0091234574': { // Zahra Aulia Rahman (VII-B)
      IPA: { tugas: 88, uts: 86, uas: 90, akhir: 88.2, status: 'Lengkap' },
      PAI: { tugas: 92, uts: 90, uas: 94, akhir: 92.2, status: 'Lengkap' },
      MTK: { tugas: 86, uts: 84, uas: 88, akhir: 86.2, status: 'Lengkap' },
      BIN: { tugas: 90, uts: 88, uas: 92, akhir: 90.2, status: 'Lengkap' },
      ING: { tugas: 89, uts: 87, uas: 91, akhir: 89.2, status: 'Lengkap' },
      PJOK: { tugas: 88, uts: 87, uas: 90, akhir: 88.5, status: 'Lengkap' }
    }
  },

  // 7. Absensi
  absensi: {
    '0091234561': { sakit: 1, izin: 2, alpa: 0, hadir: 125 },
    '0091234562': { sakit: 1, izin: 1, alpa: 0, hadir: 126 },
    '0091234563': { sakit: 2, izin: 1, alpa: 1, hadir: 123 },
    '0091234564': { sakit: 0, izin: 2, alpa: 0, hadir: 127 },
    '0091234565': { sakit: 1, izin: 2, alpa: 1, hadir: 124 },
    '0091234566': { sakit: 0, izin: 1, alpa: 0, hadir: 127 },
    '0091234567': { sakit: 1, izin: 1, alpa: 0, hadir: 125 },
    '0091234568': { sakit: 0, izin: 2, alpa: 1, hadir: 124 },
    '0091234569': { sakit: 2, izin: 1, alpa: 0, hadir: 124 },
    '0091234570': { sakit: 0, izin: 1, alpa: 0, hadir: 128 },
    '0091234571': { sakit: 1, izin: 0, alpa: 0, hadir: 127 },
    '0091234572': { sakit: 0, izin: 1, alpa: 0, hadir: 128 },
    '0091234573': { sakit: 1, izin: 1, alpa: 0, hadir: 126 },
    '0091234574': { sakit: 0, izin: 0, alpa: 0, hadir: 129 }
  },

  // 8. Ekstrakurikuler
  ekstrakurikuler: {
    '0091234561': [
      { kegiatan: 'Pramuka (Wajib)', nilai: 'A', predikat: 'Sangat Baik', keterangan: 'Aktif dan menunjukkan jiwa kepemimpinan regu' },
      { kegiatan: 'PMR / Palang Merah', nilai: 'B', predikat: 'Baik', keterangan: 'Mengikuti pertolongan pertama dengan sigap' }
    ],
    '0091234562': [
      { kegiatan: 'Pramuka (Wajib)', nilai: 'A', predikat: 'Sangat Baik', keterangan: 'Disiplin dan aktif dalam kegiatan kelompok' },
      { kegiatan: 'Seni Musik', nilai: 'A', predikat: 'Sangat Baik', keterangan: 'Menunjukkan bakat dan kreativitas dalam latihan' }
    ],
    '0091234563': [
      { kegiatan: 'Pramuka (Wajib)', nilai: 'B', predikat: 'Baik', keterangan: 'Berpartisipasi cukup baik dalam latihan' }
    ],
    '0091234564': [
      { kegiatan: 'Pramuka (Wajib)', nilai: 'A', predikat: 'Sangat Baik', keterangan: 'Selalu siap dalam kegiatan luar kelas' },
      { kegiatan: 'Olahraga Voli', nilai: 'B', predikat: 'Baik', keterangan: 'Koordinasi tim cukup baik' }
    ],
    '0091234565': [
      { kegiatan: 'Pramuka (Wajib)', nilai: 'B', predikat: 'Baik', keterangan: 'Aktif mengikuti kegiatan dan kerja sama tim bagus' }
    ],
    '0091234566': [
      { kegiatan: 'Pramuka (Wajib)', nilai: 'A', predikat: 'Sangat Baik', keterangan: 'Selalu disiplin dalam latihan mingguan' },
      { kegiatan: 'Seni Tari', nilai: 'A', predikat: 'Sangat Baik', keterangan: 'Menunjukkan ekspresi dan semangat yang tinggi' }
    ],
    '0091234567': [
      { kegiatan: 'Pramuka (Wajib)', nilai: 'B', predikat: 'Baik', keterangan: 'Menyelesaikan tugas dengan baik dan bertanggung jawab' }
    ],
    '0091234568': [
      { kegiatan: 'Pramuka (Wajib)', nilai: 'A', predikat: 'Sangat Baik', keterangan: 'Memiliki semangat tinggi dan tertib selama latihan' },
      { kegiatan: 'Paduan Suara', nilai: 'A', predikat: 'Sangat Baik', keterangan: 'Suara jelas dan berkontribusi aktif dalam grup' }
    ],
    '0091234569': [
      { kegiatan: 'Pramuka (Wajib)', nilai: 'B', predikat: 'Baik', keterangan: 'Aktif dalam kegiatan dan kerja tim' }
    ],
    '0091234570': [
      { kegiatan: 'Pramuka (Wajib)', nilai: 'A', predikat: 'Sangat Baik', keterangan: 'Patuh pada aturan dan terlibat aktif dalam kegiatan' },
      { kegiatan: 'Seni Rupa', nilai: 'A', predikat: 'Sangat Baik', keterangan: 'Kreatif dan konsisten dalam produk karya' }
    ],
    '0091234571': [
      { kegiatan: 'Pramuka (Wajib)', nilai: 'A', predikat: 'Sangat Baik', keterangan: 'Disiplin dan aktif memimpin barisan regu' }
    ],
    '0091234572': [
      { kegiatan: 'Pramuka (Wajib)', nilai: 'A', predikat: 'Sangat Baik', keterangan: 'Antusias dan aktif membantu anggota kelompok' }
    ],
    '0091234573': [
      { kegiatan: 'Pramuka (Wajib)', nilai: 'B', predikat: 'Baik', keterangan: 'Mengikuti kegiatan latihan rutin dengan tertib' }
    ],
    '0091234574': [
      { kegiatan: 'Pramuka (Wajib)', nilai: 'A', predikat: 'Sangat Baik', keterangan: 'Teliti dan berkontribusi aktif dalam kegiatan' }
    ]
  },

  // 9. Catatan Karakter
  karakter: {
    '0091234561': {
      kedisiplinan: 'Sangat Baik - Selalu hadir tepat waktu dan mematuhi tata tertib sekolah.',
      tanggungJawab: 'Baik - Mampu menyelesaikan tugas-tugas kelompok dan individu dengan baik.',
      kesopanan: 'Sangat Baik - Bersikap santun kepada guru dan ramah sesama teman.',
      catatanPerilaku: 'Menunjukkan perkembangan positif dan keaktifan tinggi dalam pembelajaran.'
    },
    '0091234562': {
      kedisiplinan: 'Baik - Tertib dalam mengikuti kegiatan belajar dan beribadah.',
      tanggungJawab: 'Sangat Baik - Menyelesaikan tugas dengan rapi dan tepat waktu.',
      kesopanan: 'Baik - Sopan dan mudah bergaul dengan teman-teman.',
      catatanPerilaku: 'Kreatif dan aktif berpartisipasi dalam kegiatan kelas.'
    },
    '0091234563': {
      kedisiplinan: 'Cukup - Perlu lebih konsisten hadir tepat waktu.',
      tanggungJawab: 'Baik - Sudah mulai serius dalam mengerjakan tugas.',
      kesopanan: 'Baik - Bersikap sopan dan menghormati guru.',
      catatanPerilaku: 'Perlu peningkatan kedisiplinan dan semangat belajar.'
    },
    '0091234564': {
      kedisiplinan: 'Sangat Baik - Mematuhi aturan sekolah dengan baik.',
      tanggungJawab: 'Sangat Baik - Bertanggung jawab dalam tugas kelompok.',
      kesopanan: 'Baik - Sopan kepada semua orang di lingkungan sekolah.',
      catatanPerilaku: 'Mudah beradaptasi dan menyukai aktivitas kerja sama.'
    },
    '0091234565': {
      kedisiplinan: 'Baik - Masih perlu konsisten menjaga ketepatan waktu.',
      tanggungJawab: 'Baik - Menyelesaikan tugas secara mandiri.',
      kesopanan: 'Sangat Baik - Ramah dan menghargai teman.',
      catatanPerilaku: 'Cenderung aktif dalam diskusi dan sering memberikan ide.'
    },
    '0091234566': {
      kedisiplinan: 'Sangat Baik - Selalu tertib selama pembelajaran.',
      tanggungJawab: 'Sangat Baik - Menunjukkan komitmen tinggi pada tugas.',
      kesopanan: 'Sangat Baik - Bersikap santun dan kooperatif.',
      catatanPerilaku: 'Memiliki motivasi tinggi dan sikap positif dalam kelas.'
    },
    '0091234567': {
      kedisiplinan: 'Baik - Tertib dan mengikuti aturan sekolah.',
      tanggungJawab: 'Baik - Mengerjakan tugas dengan cukup baik.',
      kesopanan: 'Baik - Sopan dan mudah diajak kerja sama.',
      catatanPerilaku: 'Perlu ditingkatkan kepercayaan diri saat presentasi.'
    },
    '0091234568': {
      kedisiplinan: 'Sangat Baik - Disiplin dan menjaga tata tertib.',
      tanggungJawab: 'Sangat Baik - Aktif membantu teman dan tugas tetap selesai.',
      kesopanan: 'Sangat Baik - Bersikap baik dan peduli lingkungan.',
      catatanPerilaku: 'Menunjukkan sikap positif dan suka menolong.'
    },
    '0091234569': {
      kedisiplinan: 'Baik - Masih perlu konsistensi saat masuk kelas.',
      tanggungJawab: 'Baik - Tugas dikerjakan walau kadang lambat.',
      kesopanan: 'Baik - Sopan dalam komunikasi sehari-hari.',
      catatanPerilaku: 'Perlu lebih aktif dalam kegiatan kelompok.'
    },
    '0091234570': {
      kedisiplinan: 'Sangat Baik - Memiliki kedisiplinan yang kuat.',
      tanggungJawab: 'Sangat Baik - Menyelesaikan pekerjaan dengan teliti.',
      kesopanan: 'Sangat Baik - Ramah dan menghormati orang lain.',
      catatanPerilaku: 'Sangat baik dalam pembelajaran dan berkontribusi positif di kelas.'
    },
    '0091234571': {
      kedisiplinan: 'Baik - Hadir tepat waktu dan tertib di kelas.',
      tanggungJawab: 'Sangat Baik - Konsisten menyelesaikan tugas kelompok.',
      kesopanan: 'Baik - Santun dalam berkomunikasi.',
      catatanPerilaku: 'Aktif berpartisipasi dalam pembelajaran olahraga dan diskusi.'
    },
    '0091234572': {
      kedisiplinan: 'Sangat Baik - Selalu mematuhi tata tertib sekolah.',
      tanggungJawab: 'Sangat Baik - Teliti dan mandiri saat belajar.',
      kesopanan: 'Sangat Baik - Ramah dan menghormati guru serta teman.',
      catatanPerilaku: 'Menunjukkan prestasi akademik dan sikap yang sangat baik.'
    },
    '0091234573': {
      kedisiplinan: 'Baik - Cukup konsisten mengikuti aturan kelas.',
      tanggungJawab: 'Baik - Mengerjakan tugas tepat waktu.',
      kesopanan: 'Baik - Sopan dan mudah bekerja sama.',
      catatanPerilaku: 'Perkembangan belajar stabil dan kooperatif.'
    },
    '0091234574': {
      kedisiplinan: 'Sangat Baik - Tidak pernah terlambat mengikuti pelajaran.',
      tanggungJawab: 'Sangat Baik - Bertanggung jawab dalam kegiatan kelas.',
      kesopanan: 'Sangat Baik - Santun dan peduli terhadap teman.',
      catatanPerilaku: 'Sangat tekun belajar dan menjadi teladan positif di kelas.'
    }
  },

  // 10. Rekap & Kunci Data oleh Wali Kelas
  rekapWali: {
    '0091234561': {
      catatanPerkembangan: 'Bagas menunjukkan prestasi akademik yang sangat memuaskan di semester ini. Pertahankan ketelitian dalam mata pelajaran IPA dan Matematika, serta tingkatkan keaktifan diskusi.',
      tglKunci: '2026-10-07',
      isLocked: false
    },
    '0091234562': {
      catatanPerkembangan: 'Citra memiliki kemampuan belajar yang baik dan konsisten. Perlu tetap dipacu di bagian presentasi agar lebih percaya diri.',
      tglKunci: '2026-10-07',
      isLocked: false
    },
    '0091234563': {
      catatanPerkembangan: 'Doni sudah mulai menunjukkan peningkatan, terutama dalam tugas mandiri. Tingkatkan kedisiplinan dan semangat belajar agar lebih optimal.',
      tglKunci: '2026-10-07',
      isLocked: false
    },
    '0091234564': {
      catatanPerkembangan: 'Eka sangat aktif dan rapi dalam mengikuti kegiatan sekolah. Pertahankan kerja sama yang baik dalam kelompok.',
      tglKunci: '2026-10-07',
      isLocked: false
    },
    '0091234565': {
      catatanPerkembangan: 'Farhan menunjukkan potensi yang cukup baik dan aktif saat berdiskusi. Perlu lebih konsisten dalam persiapan tugas.',
      tglKunci: '2026-10-07',
      isLocked: false
    },
    '0091234566': {
      catatanPerkembangan: 'Gita memiliki disiplin dan semangat belajar yang sangat baik. Tetap pertahankan konsistensi dan kreativitasnya.',
      tglKunci: '2026-10-07',
      isLocked: false
    },
    '0091234567': {
      catatanPerkembangan: 'Hendra cukup aktif dan memiliki sikap yang sopan. Tingkatkan rasa percaya diri saat menjawab pertanyaan di depan kelas.',
      tglKunci: '2026-10-07',
      isLocked: false
    },
    '0091234568': {
      catatanPerkembangan: 'Indah menunjukkan sikap positif dan sangat kooperatif dalam kegiatan sekolah. Pertahankan sikap peduli dan semangat belajarnya.',
      tglKunci: '2026-10-07',
      isLocked: false
    },
    '0091234569': {
      catatanPerkembangan: 'Joko sudah cukup baik dalam mengikuti pembelajaran, tetapi perlu lebih aktif dan konsisten dalam menyelesaikan tugas.',
      tglKunci: '2026-10-07',
      isLocked: false
    },
    '0091234570': {
      catatanPerkembangan: 'Kartika menunjukkan prestasi yang sangat baik dan konsisten. Pertahankan sikap disiplin dan kreativitasnya dalam aktivitas belajar.',
      tglKunci: '2026-10-07',
      isLocked: false
    },
    '0091234571': {
      catatanPerkembangan: 'Rizky menunjukkan kemajuan yang baik di semua mata pelajaran dan aktif dalam kegiatan kelas.',
      tglKunci: '2026-10-07',
      isLocked: false
    },
    '0091234572': {
      catatanPerkembangan: 'Nadia sangat tekun dan meraih hasil memuaskan. Pertahankan konsistensi belajarnya.',
      tglKunci: '2026-10-07',
      isLocked: false
    },
    '0091234573': {
      catatanPerkembangan: 'Rafi mengikuti pembelajaran dengan baik dan menunjukkan kerja sama yang positif.',
      tglKunci: '2026-10-07',
      isLocked: false
    },
    '0091234574': {
      catatanPerkembangan: 'Zahra memiliki semangat belajar tinggi dan sikap yang sangat baik. Pertahankan prestasinya.',
      tglKunci: '2026-10-07',
      isLocked: false
    }
  },

  // 11. Data PPDB pendaftar
  ppdb: []
};

// Daftar peserta ekstrakurikuler dipisahkan dari nilai.
// Pada data demo awal, peserta yang sudah memiliki catatan kegiatan dimasukkan sebagai anggota.
function normalizePortalActivityName(value) {
  return String(value || '')
    .toLocaleLowerCase('id-ID')
    .replace(/\(wajib\)/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function canonicalPortalActivityName(value) {
  const cleaned = String(value || '').trim();
  return normalizePortalActivityName(cleaned) === 'pramuka' ? 'Pramuka (Wajib)' : cleaned;
}

function buildExtracurricularMembership(source) {
  const membership = {};
  const ensureActivity = (name) => {
    const activity = canonicalPortalActivityName(name);
    if (!activity) return null;
    let existing = Object.keys(membership).find(key => normalizePortalActivityName(key) === normalizePortalActivityName(activity));
    if (!existing) {
      membership[activity] = [];
      existing = activity;
    }
    return existing;
  };

  (source.gurus || []).forEach(guru => {
    (Array.isArray(guru.pembina) ? guru.pembina : []).forEach(ensureActivity);
  });
  Object.entries(source.ekstrakurikuler || {}).forEach(([nisn, records]) => {
    (Array.isArray(records) ? records : []).forEach(record => {
      const activity = ensureActivity(record.kegiatan);
      if (activity && !membership[activity].includes(String(nisn))) membership[activity].push(String(nisn));
    });
  });
  return membership;
}

DEFAULT_PORTAL_DATA.anggotaEkstrakurikuler = buildExtracurricularMembership(DEFAULT_PORTAL_DATA);

// ======================================================
// MIGRASI DATA LOKAL
// Melengkapi data yang sudah tersimpan di browser (mapel, jadwal, nilai,
// akun guru/tendik, tanggal lahir) tanpa menghapus perubahan simulasi lain.
// ======================================================
function escapePortalHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

function clonePortalValue(value) {
  return JSON.parse(JSON.stringify(value));
}

function canonicalTeacherUsername(username) {
  const value = String(username || '').trim().toLowerCase();
  const legacyAliases = {
    'walikelas': 'wali.vii.a',
    'guru.wali': 'wali.vii.a',
    'walikelas2': 'wali.vii.b',
    'guru.pai': 'wali.vii.b',
    'guru.pjok': 'wali.vii.a',
    'guru.mtk': 'guru.matematika',
    'guru.bin': 'guru.indonesia',
    'guru.bing': 'guru.inggris'
  };
  return legacyAliases[value] || value;
}

function extractBirthDateFromNip(nip) {
  const digits = String(nip || '').replace(/\D/g, '');
  if (digits.length < 8) return '';
  const yyyy = digits.slice(0, 4);
  const mm = digits.slice(4, 6);
  const dd = digits.slice(6, 8);
  const year = Number(yyyy);
  const month = Number(mm);
  const day = Number(dd);
  if (year < 1940 || year > 2025 || month < 1 || month > 12 || day < 1 || day > 31) return '';
  return `${yyyy}-${mm}-${dd}`;
}

function calculatePortalAge(birthDateStr, nipFallback) {
  const raw = String(birthDateStr || '').trim() || extractBirthDateFromNip(nipFallback);
  if (!raw) return null;
  const isoMatch = raw.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (!isoMatch) return null;
  const birth = new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age >= 0 ? age : null;
}

function syncClassStudentCounts(data) {
  if (!Array.isArray(data.kelass) || !Array.isArray(data.siswas)) return;
  data.kelass.forEach(kelas => {
    kelas.jmlSiswa = data.siswas.filter(siswa =>
      siswa.kelas === kelas.nama && siswa.status !== 'Nonaktif'
    ).length;
  });
}

function migratePortalData(data) {
  let changed = false;
  const originalJson = JSON.stringify(data);
  const needsBaseSeedMigration = Number(data.demoBaseSeedVersion || 0) < 1;
  const needsTeacherAccountMigration = Number(data.demoTeacherAccountVersion || 0) < 2;
  const needsTeacherDirectoryMigration = Number(data.demoTeacherDirectoryVersion || 0) < 2;
  const needsStudentFilterDataMigration = Number(data.demoStudentFilterDataVersion || 0) < 1;

  if (!Array.isArray(data.gurus)) data.gurus = [];
  if (!Array.isArray(data.mapels)) data.mapels = [];
  if (!Array.isArray(data.kelass)) data.kelass = clonePortalValue(DEFAULT_PORTAL_DATA.kelass);
  if (!Array.isArray(data.jadwals)) data.jadwals = [];
  if (!Array.isArray(data.siswas)) data.siswas = [];
  if (!data.nilaiPelajaran || typeof data.nilaiPelajaran !== 'object' || Array.isArray(data.nilaiPelajaran)) data.nilaiPelajaran = {};
  if (!data.absensi || typeof data.absensi !== 'object' || Array.isArray(data.absensi)) data.absensi = {};
  if (!data.ekstrakurikuler || typeof data.ekstrakurikuler !== 'object' || Array.isArray(data.ekstrakurikuler)) data.ekstrakurikuler = {};
  if (!data.karakter || typeof data.karakter !== 'object' || Array.isArray(data.karakter)) data.karakter = {};
  if (!data.rekapWali || typeof data.rekapWali !== 'object' || Array.isArray(data.rekapWali)) data.rekapWali = {};
  if (!Array.isArray(data.ppdb)) data.ppdb = [];

  // Migrasi satu kali: data lama belum punya daftar anggota ekstrakurikuler.
  // Ambil anggota dari catatan kegiatan yang sudah ada, lalu siapkan kegiatan yang ditugaskan pembina.
  if (!data.anggotaEkstrakurikuler || typeof data.anggotaEkstrakurikuler !== 'object' || Array.isArray(data.anggotaEkstrakurikuler)) {
    data.anggotaEkstrakurikuler = buildExtracurricularMembership(data);
  } else {
    (data.gurus || []).forEach(guru => {
      (Array.isArray(guru.pembina) ? guru.pembina : []).forEach(activityName => {
        const activity = canonicalPortalActivityName(activityName);
        const existingKey = Object.keys(data.anggotaEkstrakurikuler).find(key => normalizePortalActivityName(key) === normalizePortalActivityName(activity));
        if (!existingKey && activity) data.anggotaEkstrakurikuler[activity] = [];
      });
    });
  }

  // Migrasi satu kali untuk data dasar (mapel, jadwal, nilai bawaan) agar
  // data yang sengaja dihapus admin tidak muncul kembali saat halaman dimuat ulang.
  if (needsBaseSeedMigration) {
    DEFAULT_PORTAL_DATA.mapels.forEach(defaultMapel => {
      if (!data.mapels.some(mapel => mapel.kode === defaultMapel.kode)) {
        data.mapels.push(clonePortalValue(defaultMapel));
      }
    });

    DEFAULT_PORTAL_DATA.jadwals.forEach(defaultJadwal => {
      const exists = data.jadwals.some(jadwal =>
        jadwal.hari === defaultJadwal.hari &&
        jadwal.jam === defaultJadwal.jam &&
        jadwal.kelas === defaultJadwal.kelas &&
        jadwal.mapel === defaultJadwal.mapel &&
        jadwal.guru === defaultJadwal.guru
      );
      if (!exists) data.jadwals.push(clonePortalValue(defaultJadwal));
    });

    Object.entries(DEFAULT_PORTAL_DATA.nilaiPelajaran).forEach(([nisn, defaultNilai]) => {
      if (!data.nilaiPelajaran[nisn] || typeof data.nilaiPelajaran[nisn] !== 'object') {
        data.nilaiPelajaran[nisn] = {};
      }
      Object.entries(defaultNilai).forEach(([mapelKode, nilai]) => {
        if (!data.nilaiPelajaran[nisn][mapelKode]) {
          data.nilaiPelajaran[nisn][mapelKode] = clonePortalValue(nilai);
        }
      });
    });

    data.demoBaseSeedVersion = 1;
  }

  // Versi 2: rapikan akun dummy guru sekali saja. Perubahan dari admin setelahnya
  // tidak ditimpa setiap kali aplikasi dibuka. Nilai siswa dan data akademik tetap dipertahankan.
  if (needsTeacherAccountMigration) {
    const seedTeachers = clonePortalValue(DEFAULT_PORTAL_DATA.gurus);
    const seededIds = new Set(seedTeachers.map(teacher => String(teacher.id)));
    const seededNips = new Set(seedTeachers.map(teacher => String(teacher.nip)));
    const legacyUsernames = new Set([
      'guru.pai', 'guru.pjok', 'guru.mtk', 'guru.bin', 'guru.bing',
      'walikelas', 'guru.wali', 'walikelas2'
    ]);

    // Pertahankan password yang mungkin sudah diubah pada akun lama milik orang yang sama.
    seedTeachers.forEach(seedTeacher => {
      const prevMatch = (data.gurus || []).find(old =>
        String(old.id || '') === String(seedTeacher.id) ||
        String(old.nip || '') === String(seedTeacher.nip) ||
        canonicalTeacherUsername(old.username) === seedTeacher.username
      );
      if (prevMatch && prevMatch.password) {
        seedTeacher.password = prevMatch.password;
      }
    });

    const existingExtraTeachers = (data.gurus || []).filter(teacher =>
      !seededIds.has(String(teacher.id || '')) &&
      !seededNips.has(String(teacher.nip || '')) &&
      !legacyUsernames.has(String(teacher.username || '').toLowerCase()) &&
      !seedTeachers.some(seed => seed.username === canonicalTeacherUsername(teacher.username))
    ).map(teacher => {
      const extra = clonePortalValue(teacher);
      extra.roles = Array.isArray(extra.roles) ? extra.roles : [extra.role || 'guru_mapel'];
      extra.pembina = Array.isArray(extra.pembina) ? extra.pembina : [];
      extra.waliKelas = extra.waliKelas || null;
      return extra;
    });

    data.gurus = [...seedTeachers, ...existingExtraTeachers];
    data.demoTeacherAccountVersion = 2;

    // Selaraskan penetapan wali kelas berdasarkan nama guru pada data seed.
    (data.kelass || []).forEach(kelas => {
      const assignedTeacher = seedTeachers.find(teacher => teacher.waliKelas === kelas.nama);
      if (assignedTeacher) kelas.waliKelas = assignedTeacher.nama;
    });
    // Pastikan kegiatan yang ditugaskan kepada akun dummy juga punya daftar keanggotaan.
    if (!data.anggotaEkstrakurikuler || typeof data.anggotaEkstrakurikuler !== 'object') data.anggotaEkstrakurikuler = {};
    seedTeachers.forEach(teacher => (teacher.pembina || []).forEach(activityName => {
      const canonical = canonicalPortalActivityName(activityName);
      const key = Object.keys(data.anggotaEkstrakurikuler).find(name => normalizePortalActivityName(name) === normalizePortalActivityName(canonical));
      if (!key) data.anggotaEkstrakurikuler[canonical] = [];
    }));
  }

  // Migrasi direktori guru versi 2: tambahkan akun Pembina Rohis (v1) dan Pembina Seni Musik (v2)
  // pada data browser lama. Dijalankan sekali dan tidak menimpa edit admin.
  if (needsTeacherDirectoryMigration) {
    ['pembina.rohis', 'pembina.musik'].forEach(seedUsername => {
      const seed = DEFAULT_PORTAL_DATA.gurus.find(teacher => teacher.username === seedUsername);
      if (!seed) return;
      const alreadyExists = (data.gurus || []).some(teacher =>
        String(teacher.id || '') === String(seed.id) ||
        String(teacher.nip || '') === String(seed.nip) ||
        canonicalTeacherUsername(teacher.username) === seed.username
      );
      if (!alreadyExists) data.gurus.push(clonePortalValue(seed));

      if (!data.anggotaEkstrakurikuler || typeof data.anggotaEkstrakurikuler !== 'object' || Array.isArray(data.anggotaEkstrakurikuler)) {
        data.anggotaEkstrakurikuler = {};
      }
      (seed.pembina || []).forEach(activityName => {
        const hasActivity = Object.keys(data.anggotaEkstrakurikuler).some(name =>
          normalizePortalActivityName(name) === normalizePortalActivityName(activityName)
        );
        if (!hasActivity) data.anggotaEkstrakurikuler[activityName] = [];
      });
    });
    data.demoTeacherDirectoryVersion = 2;
  }

  // Migrasi satu kali: lengkapi tanggalLahir pada siswa bawaan dan tambahkan sampel siswa M-Z
  if (needsStudentFilterDataMigration) {
    const seedStudentsByNisn = new Map(DEFAULT_PORTAL_DATA.siswas.map(s => [String(s.nisn), s]));
    (data.siswas || []).forEach(siswa => {
      const seed = seedStudentsByNisn.get(String(siswa.nisn));
      if (seed && !siswa.tanggalLahir) {
        siswa.tanggalLahir = seed.tanggalLahir;
      }
    });
    DEFAULT_PORTAL_DATA.siswas.forEach(seed => {
      const exists = (data.siswas || []).some(s => String(s.nisn) === String(seed.nisn));
      if (!exists) {
        data.siswas.push(clonePortalValue(seed));
        if (DEFAULT_PORTAL_DATA.nilaiPelajaran[seed.nisn] && !data.nilaiPelajaran[seed.nisn]) {
          data.nilaiPelajaran[seed.nisn] = clonePortalValue(DEFAULT_PORTAL_DATA.nilaiPelajaran[seed.nisn]);
        }
        if (DEFAULT_PORTAL_DATA.absensi[seed.nisn] && !data.absensi[seed.nisn]) {
          data.absensi[seed.nisn] = clonePortalValue(DEFAULT_PORTAL_DATA.absensi[seed.nisn]);
        }
        if (DEFAULT_PORTAL_DATA.ekstrakurikuler[seed.nisn] && !data.ekstrakurikuler[seed.nisn]) {
          data.ekstrakurikuler[seed.nisn] = clonePortalValue(DEFAULT_PORTAL_DATA.ekstrakurikuler[seed.nisn]);
        }
        if (DEFAULT_PORTAL_DATA.karakter[seed.nisn] && !data.karakter[seed.nisn]) {
          data.karakter[seed.nisn] = clonePortalValue(DEFAULT_PORTAL_DATA.karakter[seed.nisn]);
        }
        if (DEFAULT_PORTAL_DATA.rekapWali[seed.nisn] && !data.rekapWali[seed.nisn]) {
          data.rekapWali[seed.nisn] = clonePortalValue(DEFAULT_PORTAL_DATA.rekapWali[seed.nisn]);
        }
        const pramukaKey = Object.keys(data.anggotaEkstrakurikuler || {}).find(k => normalizePortalActivityName(k) === 'pramuka');
        if (pramukaKey && Array.isArray(data.anggotaEkstrakurikuler[pramukaKey]) && !data.anggotaEkstrakurikuler[pramukaKey].includes(String(seed.nisn))) {
          data.anggotaEkstrakurikuler[pramukaKey].push(String(seed.nisn));
        }
      }
    });
    data.demoStudentFilterDataVersion = 1;
  }

  syncClassStudentCounts(data);

  changed = JSON.stringify(data) !== originalJson;
  return changed;
}

// ======================================================
// FUNCTIONS TO INTERACT WITH LOCALSTORAGE
// ======================================================
function getPortalData() {
  const storedData = localStorage.getItem('portal_akademik_data');

  if (!storedData) {
    const initialData = clonePortalValue(DEFAULT_PORTAL_DATA);
    savePortalData(initialData);
    return initialData;
  }

  try {
    const data = JSON.parse(storedData);

    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('Format data portal tidak valid.');
    }

    // Jalankan migrasi hanya ketika ada field baru yang perlu ditambahkan.
    if (migratePortalData(data)) {
      savePortalData(data);
    }

    return data;
  } catch (error) {
    console.warn('Data portal tidak dapat dibaca. Memulihkan data awal.', error);
    const initialData = clonePortalValue(DEFAULT_PORTAL_DATA);
    savePortalData(initialData);
    return initialData;
  }
}

function savePortalData(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new TypeError('Data portal harus berupa objek.');
  }

  syncClassStudentCounts(data);
  localStorage.setItem('portal_akademik_data', JSON.stringify(data));
  window.dispatchEvent(new Event('portal-data-updated'));
}

function resetPortalData() {
  const initialData = clonePortalValue(DEFAULT_PORTAL_DATA);
  savePortalData(initialData);
  return initialData;
}

function getCurrentSession() {
  try {
    const session = JSON.parse(localStorage.getItem('portal_session') || 'null');
    if (!session || typeof session !== 'object' || Array.isArray(session) || !session.role) {
      return null;
    }

    let sessionChanged = false;

    // Pada versi lama, peran guru pernah disimpan sebagai role terpisah.
    // Sekarang semua akun pengajar memakai role sesi umum: 'guru'.
    if (['guru_mapel', 'wali_kelas', 'pembina'].includes(session.role)) {
      session.role = 'guru';
      sessionChanged = true;
    }

    // Alihkan sesi akun wali lama ke username kanonis milik orang yang sama.
    if ((session.role === 'guru' || session.role === 'wali_kelas') && session.username) {
      const canonicalUsername = canonicalTeacherUsername(session.username);
      if (canonicalUsername !== session.username) {
        session.username = canonicalUsername;
        sessionChanged = true;
      }
    }

    if (sessionChanged) {
      localStorage.setItem('portal_session', JSON.stringify(session));
    }
    return session;
  } catch (error) {
    return null;
  }
}

function saveCurrentSession(session) {
  if (!session || typeof session !== 'object' || Array.isArray(session) || !session.role) {
    throw new TypeError('Sesi harus berupa objek yang memiliki role.');
  }
  localStorage.setItem('portal_session', JSON.stringify(session));
}

function clearCurrentSession() {
  localStorage.removeItem('portal_session');
}

// Memvalidasi akun simulasi dari username/NIP/NISN dan kata sandi.
function authenticatePortalUser(username, password) {
  const rawEntered = String(username || '').trim();
  const enteredUsername = canonicalTeacherUsername(rawEntered);
  const enteredPassword = String(password || '');

  if (!enteredUsername || !enteredPassword) return null;

  if (enteredUsername === 'admin' && enteredPassword === '123456') {
    return { username: 'admin', role: 'admin' };
  }

  const data = getPortalData();
  const teacher = data.gurus.find(item =>
    canonicalTeacherUsername(item.username) === enteredUsername ||
    String(item.nip || '').trim() === rawEntered
  );

  if (teacher && String(teacher.password || '123456') === enteredPassword) {
    return {
      username: teacher.username,
      role: 'guru',
      nip: teacher.nip
    };
  }

  const studentUsername = enteredUsername === 'siswa' ? '0091234561' : enteredUsername;
  const student = data.siswas.find(item =>
    String(item.nisn || '').trim() === rawEntered ||
    String(item.nisn || '').trim().toLowerCase() === studentUsername ||
    (item.username && String(item.username).trim().toLowerCase() === enteredUsername)
  );
  if (student && student.status !== 'Nonaktif' && String(student.password || '123456') === enteredPassword) {
    return { username: student.nisn, role: 'siswa', nisn: student.nisn };
  }

  return null;
}

function requireAuth(expectedRole) {
  const session = getCurrentSession();

  if (!session) {
    window.location.href = 'login.html';
    return null;
  }

  if (session.role === 'guru') {
    const data = getPortalData();
    const teacherExists = data.gurus.some(teacher => teacher.username === session.username);
    if (!teacherExists) {
      clearCurrentSession();
      window.location.href = 'login.html';
      return null;
    }
  }

  if (session.role === 'siswa') {
    const data = getPortalData();
    const targetNisn = String(session.nisn || session.username || '');
    const activeStudent = data.siswas.find(student => String(student.nisn) === targetNisn && student.status !== 'Nonaktif');
    if (!activeStudent) {
      clearCurrentSession();
      window.location.href = 'login.html';
      return null;
    }
  }

  if (expectedRole && session.role !== expectedRole) {
    if (session.role === 'admin') {
      window.location.href = 'dashboard-admin.html';
    } else if (session.role === 'guru') {
      window.location.href = 'dashboard-guru.html';
    } else if (session.role === 'siswa') {
      window.location.href = 'dashboard-siswa.html?nisn=' + encodeURIComponent(session.nisn || session.username);
    }
    return null;
  }

  return session;
}
