"use strict";

const GM = (() => {
  const W = 960;
  const H = 640;

  const CHARACTERS = {
    he_xiran: {
      name: "He Xiran",
      role: "Anak angkat He Yun",
      sprite: "he_xiran",
      color: "#d8b46a",
      portrait: "assets/vn/portraits/he_xiran.jpg"
    },
    luo_ning: {
      name: "Luo Ning",
      role: "Penenun dan mantan murid Benang Darah",
      sprite: "luo_ning",
      color: "#9bd16b",
      portrait: "assets/vn/portraits/luo_ning.jpg"
    },
    qiao_mingxia: {
      name: "Qiao Mingxia",
      role: "Pemilik kedai Qiao",
      sprite: "qiao_mingxia",
      color: "#7fb3d5",
      portrait: "assets/vn/portraits/qiao_mingxia.jpg"
    },
    shen_luhua: {
      name: "Shen Luhua",
      role: "Dokter desa",
      sprite: "shen_luhua",
      color: "#e8d08a",
      portrait: "assets/vn/portraits/shen_luhua.jpg"
    },
    he_yun: {
      name: "He Yun",
      role: "Pencatat air",
      sprite: "he_yun",
      color: "#c9c2b2",
      portrait: "assets/vn/portraits/he_yun.jpg"
    },
    officer: {
      name: "Ofsijer",
      role: "Petugas kabupaten",
      sprite: "officer",
      color: "#d96a5a",
      portrait: "assets/vn/portraits/officer.jpg"
    },
    guard: {
      name: "Penjaga Hutan",
      role: "Penjaga hutan Embun",
      sprite: "guard",
      color: "#b48ad4",
      portrait: "assets/vn/portraits/guard.jpg"
    },
    rong_yun: {
      name: "Rong Yun",
      role: "Kurir kantor kabupaten",
      sprite: "rong_yun",
      color: "#b8b2a8",
      portrait: "assets/vn/portraits/rong_yun.jpg"
    }
  };

  const ITEMS = {
    catatan_ayah: {
      name: "Catatan Air He Yun",
      icon: "📖",
      desc: "Catatan hitam-putih ayahmu: air sumur setinggi empat tangan, waktu hujan, dan satu baris yang dikoreksi dengan tinta merah."
    },
    daftar_desa: {
      name: "Daftar Nama Desa",
      icon: "📜",
      desc: "Daftar warga di papan desa. Nama He Yun dicoret dengan pisau, lalu diganti tulisan yang rapi."
    },
    tali_luoning: {
      name: "Tali Penginderaan Luo Ning",
      icon: "🧵",
      desc: "Tali tipis dari serat kain berwarna. Ujungnya bergetar saat pekerjaan bawah tanah bernapas."
    },
    kardus: {
      name: "Kardus Qiao",
      icon: "📦",
      desc: "Kardus kayu yang kini terlepas dari perahu tepi. Di dalamnya ada papan nama dan segenggam biji bambu."
    },
    surat_kabupaten: {
      name: "Surat Penahanan",
      icon: "🗂️",
      desc: "Perintah penahanan He Yun. Cap-nya sama dengan cap dokumen pemalsuan di Buku Ukur."
    },
    obat_shen: {
      name: "Vial Shen",
      icon: "🧪",
      desc: "Satu botol obat kecil. Tidak menyembuhkan, tetapi membuat orang bisa bertahan satu malam."
    },
    buku_ukur: {
      name: "Buku Ukur Benang Darah",
      icon: "📚",
      desc: "Buku besar berisi utang Ji Yuechen, kontrak pengalihan air, dan halaman yang dihapus dengan pisau."
    }
  };

  const LORE = {
    lore_sumur: {
      title: "Air Sumur",
      text: "Catatan He Yun menyebut air sumur Embun Xuelu setinggi empat tangan. Catatan resmi menulis tiga. Selisih itu bukan aritmetika; itu urutan."
    },
    lore_catatan: {
      title: "Catatan Ayah",
      text: "He Yun mencatat debit air setiap pagi: tinggi permukaan, lebar, dan waktu. Ia menyebut sumur itu 'mulut yang menelan hujan'."
    },
    lore_nama: {
      title: "Nama yang Dicoret",
      text: "Nama He Yun dicoret dengan pisau, lalu diganti tulisan yang lebih rapi. Di desa, orang menoleh sedikit sebelum lupa."
    },
    lore_naskah: {
      title: "Tiga Meterai",
      text: "Tiga Meterai bukan nama desa. Itu nama seri naskah yang menyebut sembilan kerusakan air di lima kabupaten. Enam belas rumah... seluruhnya menyentuh."
    },
    lore_he_yun: {
      title: "Pencatat Air",
      text: "He Yun membaca air, bukan mata pejabat. Ia tahu hujan dari utara mengalir ke selatan, dan bahwa sumur tidak boleh diubah sebelum diperiksa."
    },
    lore_tali: {
      title: "Tali Luo Ning",
      text: "Tali Luo Ning dibuat dari serat kain yang dicelupkan warna. Ujung-ujungnya bergetar saat pekerjaan bawah tanah bernapas."
    },
    lore_qiao: {
      title: "Kedai Qiao",
      text: "Qiao Mingxia membuka kedai sejak ayahnya meninggal. Perahu kecilnya adalah satu-satunya yang bisa menembus arus hutan."
    },
    lore_shen: {
      title: "Shen Luhua",
      text: "Shen Luhua tidak percaya pada sihir, tetapi percaya pada kuku bambu. Obatnya tidak menyembuhkan; ia memperlambat lelah."
    },
    lore_surat: {
      title: "Surat Penahanan",
      text: "Surat penahanan menggunakan cap yang sama dengan dokumen pemalsuan di Buku Ukur. Ji Yuechen tidak perlu menandatangani dua kali."
    },
    lore_penarik: {
      title: "Alat Penarik",
      text: "Alat penarik bukan sumber sihir. Ia memindahkan getaran dari bambu ke bawah tanah. Air yang hilang hanya berpindah."
    },
    lore_buku: {
      title: "Buku Ukur",
      text: "Buku Ukur memuat utang Ji Yuechen, kontrak pengalihan air, dan catatan yang dihapus. Seseorang ingin desa ini 'maaf' karena tidak mampu membayar."
    },
    lore_matikan: {
      title: "Alat Dipadamkan",
      text: "Alat dipadamkan. Getaran mereda, dan air mulai naik ke sumur. Tapi penjaga kabupaten sudah tahu kau berada di sini."
    },
    lore_amankan: {
      title: "Alat Dikunci",
      text: "Alat dikunci dalam kain. Getaran tetap berjalan, tetapi kau memegang bukti fisiknya. Sesuatu yang dibekukan bisa dibuktikan."
    },
    lore_tunnel: {
      title: "Saluran Bawah",
      text: "Saluran bawah sumur menghubungkan tiga titik: sumur, hutan bambu, dan dapur rahasia kantor. Tiga Meterai tidak lewat di sini; ia menunggu."
    },
    lore_guard: {
      title: "Penjaga Hutan",
      text: "Penjaga hutan itu tidak jahat. Ia hanya ditugaskan untuk menghitung siapa yang masuk."
    },
    lore_boat: {
      title: "Perahu Qiao",
      text: "Perahu Qiao dibatasi arus. Kardus yang berlabuh itu bukan barang biasa; itu pintu kecil untuk yang tidak bisa berenang."
    }
  };

  const SCENES = {
    sumur: {
      name: "Sumur Embun",
      bg: "assets/vn/bg/sumur.jpg",
      tint: "rgba(24, 54, 74, 0.10)",
      rain: true,
      playerX: 470,
      playerY: 512,
      npcs: [
        { id: "luo_ning", x: 610, y: 502, char: "luo_ning", node: "sumur_luoning_1", label: "Luo Ning" }
      ],
      hotspots: [
        { id: "well", x: 200, y: 420, w: 250, h: 200, node: "sumur_well_1", label: "Sumur" },
        { id: "papan", x: 800, y: 300, w: 158, h: 245, node: "sumur_papan_1", label: "Papan Desa" },
        { id: "rumah", x: 665, y: 290, w: 120, h: 165, action: { scene: "rumah" }, label: "Rumah He Yun" },
        { id: "teahouse", x: 10, y: 280, w: 155, h: 230, action: { scene: "teahouse" }, label: "Kedai Qiao" }
      ]
    },
    rumah: {
      name: "Rumah He Yun",
      bg: "assets/vn/bg/rumah.jpg",
      tint: "rgba(120, 78, 34, 0.07)",
      rain: false,
      playerX: 480,
      playerY: 512,
      npcs: [],
      hotspots: [
        { id: "foto", x: 160, y: 120, w: 150, h: 260, node: "rumah_foto_1", label: "Foto Keluarga" },
        { id: "meja", x: 265, y: 440, w: 380, h: 175, node: "rumah_meja_1", label: "Meja Ayah" },
        { id: "rak", x: 555, y: 180, w: 205, h: 300, node: "rumah_rak_1", label: "Rak Naskah" },
        { id: "sumur", x: 795, y: 300, w: 155, h: 270, action: { scene: "sumur" }, label: "Halaman Sumur" }
      ]
    },
    teahouse: {
      name: "Kedai Qiao",
      bg: "assets/vn/bg/teahouse.jpg",
      tint: "rgba(150, 88, 34, 0.07)",
      rain: false,
      playerX: 470,
      playerY: 512,
      npcs: [
        { id: "qiao", x: 230, y: 502, char: "qiao_mingxia", node: "tea_qiao_1", label: "Qiao Mingxia" },
        { id: "shen", x: 400, y: 502, char: "shen_luhua", node: "tea_shen_1", label: "Shen Luhua" },
        { id: "rong", x: 610, y: 502, char: "rong_yun", node: "tea_rong_1", label: "Rong Yun" }
      ],
      hotspots: [
        { id: "kadara", x: 80, y: 260, w: 270, h: 220, node: "tea_qiao_1", label: "Meja Teh" },
        { id: "kardus", x: 470, y: 290, w: 150, h: 220, minclicks: 3, label: "Kardus" },
        { id: "perahu", x: 715, y: 310, w: 200, h: 190, node: "tea_boat_1", label: "Perahu" },
        { id: "sumur", x: 0, y: 470, w: 120, h: 130, action: { scene: "sumur" }, label: "Keluar ke Sumur" },
        { id: "court", x: 840, y: 470, w: 120, h: 130, action: { scene: "court" }, label: "Kantor Kabupaten" }
      ]
    },
    bamboo: {
      name: "Hutan Bambu",
      bg: "assets/vn/bg/bamboo.jpg",
      tint: "rgba(28, 72, 40, 0.06)",
      rain: false,
      playerX: 470,
      playerY: 512,
      npcs: [
        { id: "guard", x: 560, y: 506, char: "guard", node: "bam_guard_1", label: "Penjaga" }
      ],
      hotspots: [
        { id: "bambu1", x: 165, y: 380, w: 125, h: 230, puzzle: "bambu", index: 0, label: "Rumpun Bambu" },
        { id: "bambu2", x: 420, y: 360, w: 135, h: 250, puzzle: "bambu", index: 1, label: "Rumpun Bambu" },
        { id: "bambu3", x: 690, y: 380, w: 135, h: 230, puzzle: "bambu", index: 2, label: "Rumpun Bambu" },
        { id: "terowongan", x: 800, y: 240, w: 155, h: 260, requires: { flag: "puzzle_bambu" }, blockedNode: "bam_blocked", node: "bam_tunnel_1", label: "Pintu Batu" },
        { id: "teahouse", x: 0, y: 200, w: 150, h: 210, action: { scene: "teahouse" }, label: "Kembali ke Kedai" }
      ]
    },
    terowongan: {
      name: "Saluran Bawah",
      bg: "assets/vn/bg/terowongan.jpg",
      tint: "rgba(10, 22, 34, 0.14)",
      rain: false,
      playerX: 480,
      playerY: 518,
      npcs: [],
      hotspots: [
        { id: "alat", x: 310, y: 200, w: 245, h: 290, node: "tun_alat_1", label: "Alat Penarik" },
        { id: "buku", x: 695, y: 335, w: 200, h: 210, node: "tun_buku_1", label: "Buku Ukur" },
        { id: "bambu", x: 820, y: 500, w: 140, h: 110, action: { scene: "bamboo" }, label: "Keluar ke Hutan" }
      ]
    },
    court: {
      name: "Kantor Kabupaten",
      bg: "assets/vn/bg/court.jpg",
      tint: "rgba(60, 70, 88, 0.08)",
      rain: false,
      playerX: 520,
      playerY: 518,
      npcs: [
        { id: "officer", x: 690, y: 520, char: "officer", node: "court_officer_1", label: "Ofsijer" }
      ],
      hotspots: [
        { id: "berkas", x: 20, y: 170, w: 230, h: 300, node: "court_berkas_1", label: "Berkas" },
        { id: "meja", x: 390, y: 320, w: 290, h: 160, node: "court_officer_1", label: "Meja Pejabat" },
        { id: "bamboo", x: 795, y: 240, w: 160, h: 300, action: { scene: "bamboo" }, label: "Keluar ke Hutan" }
      ]
    }
  };

  return { W, H, CHARACTERS, ITEMS, LORE, SCENES };
})();