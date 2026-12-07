# Sumur di Bawah Hujan

Sebuah petualangan 2D bergaya wuxia/Jianghu, dibuat sebagai visual novel
interaktif. Ceritanya diadaptasi dari **Jilid I — Sumur di Bawah Hujan** milik
ensiklopedia *Jianghu Tiga Meterai* milik trikastain.

> **Status:** permainan selesai dan bisa dimainkan dari akhir ke awal, dengan
> empat ending berbeda, penyimpanan otomatis/Manual, dan bebas dependensi build.

## Cerita singkat

Desa Embun Xuelu, Kabupaten Yunmen, Provinsi Lingyun, tahun 742 TM. Sumur
desa yang selama ini menjadi sumber kehidupan hilang airnya. Ayah He Xiran,
He Yun, pencatat air, hilang setelah memberi keterangan soal debit air yang
mencurigai pejabat kabupaten. Di balik soal itu ada surat penahanan, Buku Ukur
Benang Darah, dan dokumen yang diubah-ubah sebelum pemeriksaan.

He Xiran kembali ke desa untuk menyelidiki. Bersama Luo Ning, Qiao Mingxia,
Shen Luhua, dan Rong Yun, ia menelusuri catatan air, kardus di kedai, hutan
bambu, dan saluran bawah tanah. Tiga Meterai bukan nama desa: itu nama seri
naskah yang menyebut sembilan kerusakan air di lima kabupaten. Di akhir,
kau memilih apakah hening, menetralkan alat, membuktikan sesuatu di hadapan
pejabat, atau mengakhiri pergulatan dengan jalan lain.

## Fitur

- Enam lokasi utama: sumur, rumah, kedai Qiao, hutan bambu, saluran bawah
  tanah, dan kantor kabupaten — masing-masing dengan plat latar lukis sendiri.
- Delapan portrait tokoh bergaya seragam dan figur tubuh penuh di peta, dengan
  sorotan emas serta label nama saat kursor menyentuh objek yang bisa dipakai.
- Sekitar 190 simpul dialog, tiga jalur interaksi, dan empat ending:
  `ending_sidang`, `ending_lindung`, `ending_duel`, `ending_kesepakatan`.
- Sistem materi sederhana: catatan ayah, daftar desa, tali Luo Ning, kardus,
  surat penahanan, vial Shen, dan Buku Ukur.
- Buku cerita (lore) dan Materium (inventaris) dapat dibuka dengan **I** dan **J**.
- Simpan/muat ulang di browser (localStorage) dengan tombol **Simpan**.
- Tampilan responsif pada layar besar dan layar sentuh sederhana.
- Musik latar, musik pertempuran, dan efek suara; tombol **Suara** untuk mematikan.
- Tanpa build step: HTML, CSS, JavaScript, dan aset statis saja.

## Bermain lokal

Butuh browser modern (Chrome, Edge, Firefox, atau Safari versi baru yang mendukung Ogg Vorbis).

```bash
cd three-meterai
python3 -m http.server 8000
```

Buka <http://localhost:8000/>.

Jangan buka `index.html` langsung dengan `file://` kalau ada aset audio yang
ditolak browser; server lokal yang sederhana lebih aman.

## Kontrol

| Tindakan | Kunci |
|---|---|
| Bergerak | WASD atau panah |
| Bicara / pilih opsi | Klik, Enter, atau Space |
| Menutup dialog / panel | Esc |
| Materium | I |
| Buku cerita | J |
| Menyimpan | Tombol **Simpan** di HUD |
| Menyala/mematikan suara | Tombol **Suara** di HUD |

Klik objek atau tokoh untuk berinteraksi. Jika ada item yang dipilih di
Materium, klik lokasi untuk memakainya. Jika tidak ada item yang dipilih,
klik objek tetap membuka percakapan atau aksi biasa.

## Susun kode

```text
three-meterai/
├── index.html              # halaman utama dan skrip
├── css/style.css           # tema, dialog, HUD, panel
├── js/
│   ├── data.js             # karakter, materi, lore, skenario lokasi
│   ├── dialogue.js         # simpul dialog dan keputusan
│   └── game.js             # mesin canva, input, simpan, ending
├── assets/
│   ├── vn/bg/              # 6 plat latar lukis + key art judul
│   ├── vn/portraits/       # 8 portrait tokoh (512×512)
│   ├── sprites/chars/      # 8 figur tokoh di peta (192×192, transparan)
│   └── audio/              # musik dan efek suara OGG
├── README.md
├── CREDITS.md
└── .nojekyll
```

## Publikasi di GitHub Pages

Folder ini siap dipakai sebagai situs statis GitHub Pages tanpa build:

1. Buat repository GitHub, misalnya `three-meterai-game`.
2. Unggah seluruh isi folder ini sebagai root repository (bukan sebagai
   subfolder lain), lalu push ke cabang `main`.
3. Di **Settings → Pages**, pilih **Deploy from a branch**, cabang `main`,
   folder `/ (root)`, lalu simpan.
4. Tunggu proses build beberapa detik, lalu buka
   `https://<username>.github.io/three-meterai-game/`.

Jika repository dinamai `<username>.github.io`, situsnya berada di
`https://<username>.github.io/`.

Pastikan file `assets/`, `css/`, dan `js/` terunggah; jika salah satu
hilang, gambar/audio akan 404 meskipun halaman HTML tetap tampil.

## Catatan pengembangan

- Mesin menggunakan `<canvas>` 960×640 dengan skala korespondensi perangkat
  lunak; semua gambar dirender dari data lokasi di `js/data.js`.
- Latar adalah plat lukis penuh; properti tidak digambar dengan bentuk vektor,
  melainkan sudah ada di dalam plat. Kanvas hanya menambahkan lapisan
  suasana (cahaya lentera, kabut, denyut alat) dan penanda interaksi.
- Dialog dan aksi ditangani di `js/dialogue.js`; simpan disimpan sebagai
  snapshot state yang dapat dimuat ulang.
- Untuk menguji local, jalankan server di atas dan buka halaman utama.
- Penelitian jalur penuh sudah dilakukan otomatis dengan Playwright:
  alur sumur → rumah → papan desa → perbandingan catatan → Luo Ning → kedai
  → kardus → surat → hutan bambu → teka-teki → saluran bawah tanah → Buku
  Ukur → kantor → pembuktian → ending, dengan nol error JavaScript.
- Ending lain diakses dengan memilih pilihan yang berbeda pada titik keputusan
  di saluran bawah tanah dan akhir sidang.

## Hak dan lisensi

Kode untuk proyek ini dibuat untuk proyek ini. Teks cerita dan dunia
diadaptasi dari repositori *Three-Meterai* milik trikastain; lihat
[CREDITS.md](CREDITS.md) untuk sumber aset dan catatan lisensi. Bila
repo asli tidak mencantumkan lisensi, hak cerita tetap milik pemiliknya.