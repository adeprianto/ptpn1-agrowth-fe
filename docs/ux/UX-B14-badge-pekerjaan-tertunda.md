# UX-B14: Badge pekerjaan yang menunggu tindakan

> Baca `README.md` dan `AGENTS.md` dulu. **Satu-satunya butir dengan perubahan backend** (repo `pengembangan-sdm`, Laravel 12). Kerjakan backend dulu, lalu frontend.

## 1. Temuan

Ada tiga jenis pekerjaan yang menunggu user, tetapi baru terlihat kalau halamannya dibuka:

| Pekerjaan | Arti | Sumber data saat ini |
|---|---|---|
| Peserta belum terdaftar yang datanya belum lengkap (`incomplete`) | Hasil upload; harus dilengkapi lewat halaman Peserta Belum Terdaftar | `GET /api/v1/unregistered-participants/summary` sudah mengembalikan jumlah per status (`incomplete`, `complete`, `resolved`) dan sudah dibatasi hak akses user |
| Laporan yang **biayanya perlu dicek** | Biaya hasil upload terisi sebagian (`cost_needs_review = true`); hilang setelah laporan disimpan lewat form | **Belum ada** angka agregat; `GET /training-realizations/summary` tidak memuatnya |
| Program **tanpa kategori pembiayaan** | Program tidak bisa dipakai membuat laporan ("Program ini belum punya kategori pembiayaan…") | **Belum ada** angka agregat |

Sidebar (`components/layout/Sidebar.tsx`) memetakan `navigationConfig` (`config/navigation.ts`, tipe `NavItem`: `label`, `href`, `icon`, `roles`) tanpa dukungan badge. Komponen `Badge` ada (`components/ui/Badge.tsx`, nada `amber`, dll).

## 2. Tujuan

Menu terkait menampilkan lencana kecil berisi jumlah pekerjaan yang menunggu, dan Dashboard menampilkan ringkasan "Perlu tindakan" dengan tautan langsung ke halamannya. Lencana hilang saat jumlahnya nol.

## 3. Backend (repo `pengembangan-sdm`)

Satu endpoint ringan:

```
GET /api/v1/pending-work
```

Respons (dibungkus `ApiResponse` seperti endpoint lain):

```json
{
  "unregistered_participants": 12,
  "reports_cost_needs_review": 3,
  "programs_without_category": 2
}
```

Aturan:

- Dibatasi sesuai hak akses user dengan mekanisme yang sudah dipakai (`hasFullAccess()` / `accessibleEntityIds()`), sama seperti `UnregisteredParticipantController::visibleTo()` dan `TrainingRealizationController::scopeToAccessibleEntities()`. User yang tidak berhak melihat suatu jenis mendapat nilai `0`/`null`, bukan error. Jangan membocorkan angka di luar cakupan entity user.
- `unregistered_participants` = jumlah berstatus `incomplete` dalam cakupan user (**keputusan: hanya `incomplete`**). Status `complete` (nama, level, dan entity sudah terisi, tetapi belum terhubung ke karyawan) tidak dihitung karena tidak ada yang bisa dikerjakan user; ia menunggu data karyawan masuk lalu terhubung otomatis lewat relink SAP.
- `reports_cost_needs_review` = jumlah `training_realizations` dengan `cost_needs_review = true` dalam cakupan user.
- `programs_without_category` = jumlah `trainings` aktif dengan `rkap_category_id` null. Hanya diisi untuk role yang boleh mengelola program; selain itu `null`.
- Tiga `count()` dengan indeks yang ada; tidak perlu cache. Pertimbangkan `Cache::remember` 60 detik per user hanya jika terukur lambat.
- Route di `routes/api/v1/` (file baru `pending-work.php` atau di file yang paling sesuai, daftarkan di tempat file route lain dimuat). Controller tipis, logika hitung di Resource/Service kecil.
- Tes fitur: user entity A tidak melihat hitungan entity B; user HO melihat semua; nilai nol ketika tidak ada pekerjaan.

## 4. Frontend (repo `pengembangan-sdm-frontend`)

1. **Proxy**: `app/api/pending-work/route.ts` meneruskan ke backend dengan pola `forward(...)` seperti route lain. Periksa juga bahwa route proxy `unregistered-participants` sudah ada; kalau belum, tidak perlu dibuat karena endpoint baru sudah mencakup angkanya.
2. **Data**: `features/pending-work/` dengan `api/`, tipe, dan hook `usePendingWork()`. Dipegang oleh sebuah provider di `MainLayout` supaya satu kali fetch dipakai sidebar dan dashboard.
   - Fetch saat layout dimuat, saat tab kembali aktif (`visibilitychange`), dan secara berkala setiap 5 menit.
   - Sediakan `refresh()` yang dipanggil setelah aksi yang mengubah angka: selesai upload laporan, simpan peserta belum terdaftar, simpan laporan dari form, simpan program. Cukup panggil di titik-titik itu; jangan membuat mekanisme event yang rumit.
   - Gagal fetch tidak boleh mengganggu halaman: diam-diam sembunyikan lencana.
3. **Sidebar**: tambah `pendingKey?: keyof PendingWork` pada `NavItem`. Pemetaan awal:
   - "Peserta Belum Terdaftar" → `unregistered_participants`
   - "PSDM" (Realisasi Program Pembelajaran) → `reports_cost_needs_review`
   - "Program Pembelajaran" → `programs_without_category`
   - Tampilan: pil kecil amber di kanan label, angka maksimal `99+`, `aria-label` seperti "12 peserta perlu dilengkapi". Warna amber, bukan merah: ini tugas, bukan alarm.
4. **Dashboard**: kartu "Perlu tindakan" berisi tiga baris (angka + kalimat + tautan), hanya baris yang angkanya > 0. Jika semua nol: "Tidak ada pekerjaan yang menunggu." Hubungkan tautan ke halaman terkait; bila halaman tujuan punya filter yang relevan (mis. status peserta `incomplete`), sertakan lewat query yang sudah didukung. Jangan menambah mekanisme filter URL baru di tugas ini.
5. Bila sebuah halaman daftar punya cara memfilter "perlu dicek" (laporan), tampilkan tautan ke sana; bila tidak ada, cukup ke halaman daftarnya.

## 5. Di luar cakupan

- Ikon lonceng/notifikasi di header.
- Notifikasi real-time (WebSocket/SSE).
- Filter "perlu dicek" baru pada tabel laporan (catat sebagai tindak lanjut bila belum ada).

## 6. Verifikasi

- Backend: tes fitur lulus (cakupan entity benar, nilai nol, role tanpa hak).
- Upload file yang menghasilkan peserta belum terdaftar → angka di sidebar naik tanpa muat ulang halaman (setelah `refresh()`); lengkapi satu peserta → angka turun.
- Simpan laporan yang `cost_needs_review` lewat form → angka laporan turun.
- Atur kategori pembiayaan pada program tanpa kategori → angka program turun.
- Akun entity regional tidak melihat angka entity lain.
- Backend dimatikan: sidebar dan dashboard tampil normal tanpa lencana.
- Lencana tidak terlihat saat nol; di layar sempit (laci sidebar) tidak memotong label.
- `php artisan test` untuk tes baru; frontend: `npm run typecheck`, `eslint --max-warnings 0`, `next build`.

## 7. Keputusan dan hal yang masih perlu dikonfirmasi

Sudah diputuskan:

- Hanya status `incomplete` yang dihitung sebagai pekerjaan menunggu. Status itu diturunkan di `UnregisteredParticipants` (`resolved` bila sudah terhubung ke karyawan; `complete` bila `name`, `level_bod`, `entity_id` terisi tetapi belum terhubung; selain itu `incomplete`). Halaman Peserta Belum Terdaftar saat ini hanya menampilkan kartu ringkasan untuk `incomplete` dan `resolved`; status `complete` tidak punya kartu sendiri.

Masih terbuka:

1. Role mana yang berhak melihat badge Program tanpa kategori (usulan: yang boleh mengedit Program Pembelajaran)?
2. Interval penyegaran 5 menit sudah cukup?
