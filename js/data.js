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
      portrait: "assets/sprites/chars/he_xiran_0.png"
    },
    luo_ning: {
      name: "Luo Ning",
      role: "Penenun dan mantan murid Benang Darah",
      sprite: "luo_ning",
      color: "#9bd16b",
      portrait: "assets/sprites/chars/luo_ning_0.png"
    },
    qiao_mingxia: {
      name: "Qiao Mingxia",
      role: "Pemilik kedai Qiao",
      sprite: "qiao_mingxia",
      color: "#7fb3d5",
      portrait: "assets/sprites/chars/qiao_mingxia_0.png"
    },
    shen_luhua: {
      name: "Shen Luhua",
      role: "Dokter desa",
      sprite: "shen_luhua",
      color: "#e8d08a",
      portrait: "assets/sprites/chars/shen_luhua_0.png"
    },
    he_yun: {
      name: "He Yun",
      role: "Pencatat air",
      sprite: "he_yun",
      color: "#c9c2b2",
      portrait: "assets/sprites/chars/he_yun_0.png"
    },
    officer: {
      name: "Ofsijer",
      role: "Petugas kabupaten",
      sprite: "officer",
      color: "#d96a5a",
      portrait: "assets/sprites/chars/officer_0.png"
    },
    guard: {
      name: "Penjaga Hutan",
      role: "Penjaga hutan Embun",
      sprite: "guard",
      color: "#b48ad4",
      portrait: "assets/sprites/chars/guard_0.png"
    },
    rong_yun: {
      name: "Rong Yun",
      role: "Kurir kantor kabupaten",
      sprite: "rong_yun",
      color: "#b8b2a8",
      portrait: "assets/sprites/chars/rong_yun_0.png"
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
      bg: "assets/bg/region2.jpg",
      tint: "rgba(40, 90, 110, 0.16)",
      rain: true,
      playerX: 420,
      playerY: 520,
      npcs: [
        {
          id: "luo_ning",
          x: 620,
          y: 520,
          char: "luo_ning",
          node: "sumur_luoning_1",
          label: "Luo Ning"
        }
      ],
      hotspots: [
        { id: "well", x: 235, y: 455, w: 230, h: 165, node: "sumur_well_1", label: "Sumur" },
        { id: "papan", x: 690, y: 470, w: 200, h: 150, node: "sumur_papan_1", label: "Papan Desa" },
        { id: "rumah", x: 790, y: 560, w: 140, h: 95, action: { scene: "rumah" }, label: "Rumah" },
        { id: "teahouse", x: 40, y: 560, w: 170, h: 95, action: { scene: "teahouse" }, label: "Kedai" }
      ]
    },
    rumah: {
      name: "Rumah He Yun",
      bg: "assets/bg/region1.jpg",
      tint: "rgba(160, 110, 55, 0.12)",
      rain: false,
      playerX: 420,
      playerY: 520,
      npcs: [],
      hotspots: [
        { id: "meja", x: 370, y: 465, w: 230, h: 150, node: "rumah_meja_1", label: "Meja Ayah" },
        { id: "rak", x: 690, y: 445, w: 220, h: 180, node: "rumah_rak_1", label: "Rak Naskah" },
        { id: "foto", x: 150, y: 470, w: 180, h: 145, node: "rumah_foto_1", label: "Foto Keluarga" },
        { id: "sumur", x: 810, y: 560, w: 130, h: 95, action: { scene: "sumur" }, label: "Sumur" },
        { id: "teahouse", x: 60, y: 560, w: 160, h: 95, action: { scene: "teahouse" }, label: "Kedai" }
      ]
    },
    teahouse: {
      name: "Kedai Qiao",
      bg: "assets/bg/region1.jpg",
      tint: "rgba(190, 115, 45, 0.14)",
      rain: false,
      playerX: 520,
      playerY: 520,
      npcs: [
        { id: "qiao", x: 250, y: 520, char: "qiao_mingxia", node: "tea_qiao_1", label: "Qiao Mingxia" },
        { id: "shen", x: 430, y: 520, char: "shen_luhua", node: "tea_shen_1", label: "Shen Luhua" },
        { id: "rong", x: 660, y: 520, char: "rong_yun", node: "tea_rong_1", label: "Rong Yun" }
      ],
      hotspots: [
        { id: "kadara", x: 190, y: 490, w: 190, h: 140, node: "tea_qiao_1", label: "Kedai" },
        { id: "kardus", x: 700, y: 470, w: 210, h: 170, minclicks: 3, label: "Kardus" },
        { id: "perahu", x: 820, y: 510, w: 130, h: 130, node: "tea_boat_1" },
        { id: "sumur", x: 60, y: 560, w: 150, h: 95, action: { scene: "sumur" }, label: "Sumur" },
        { id: "court", x: 760, y: 560, w: 160, h: 95, action: { scene: "court" }, label: "Kantor" }
      ]
    },
    bamboo: {
      name: "Hutan Bambu",
      bg: "assets/bg/region3.jpg",
      tint: "rgba(45, 105, 55, 0.14)",
      rain: false,
      playerX: 480,
      playerY: 520,
      npcs: [
        { id: "guard", x: 900, y: 520, char: "guard", node: "bam_guard_1", label: "Penjaga" }
      ],
      hotspots: [
        { id: "bambu1", x: 230, y: 450, w: 120, h: 210, puzzle: "bambu", index: 0 },
        { id: "bambu2", x: 420, y: 435, w: 130, h: 230, puzzle: "bambu", index: 1 },
        { id: "bambu3", x: 620, y: 455, w: 130, h: 200, puzzle: "bambu", index: 2 },
        { id: "terowongan", x: 780, y: 480, w: 160, h: 160, requires: { flag: "puzzle_bambu" }, blockedNode: "bam_blocked", node: "bam_tunnel_1" },
        { id: "teahouse", x: 80, y: 560, w: 150, h: 95, action: { scene: "teahouse" }, label: "Kedai" }
      ]
    },
    terowongan: {
      name: "Saluran Bawah",
      bg: "assets/bg/region0.jpg",
      tint: "rgba(15, 28, 42, 0.34)",
      rain: false,
      playerX: 520,
      playerY: 520,
      npcs: [],
      hotspots: [
        { id: "alat", x: 455, y: 455, w: 270, h: 190, node: "tun_alat_1" },
        { id: "buku", x: 730, y: 465, w: 220, h: 170, node: "tun_buku_1" },
        { id: "bambu", x: 830, y: 560, w: 130, h: 95, action: { scene: "bamboo" }, label: "Hutan" }
      ]
    },
    court: {
      name: "Kantor Kabupaten",
      bg: "assets/bg/region0.jpg",
      tint: "rgba(80, 90, 105, 0.18)",
      rain: false,
      playerX: 500,
      playerY: 520,
      npcs: [
        { id: "officer", x: 710, y: 560, char: "officer", node: "court_officer_1", label: "Ofsijer" }
      ],
      hotspots: [
        { id: "berkas", x: 330, y: 465, w: 240, h: 175, node: "court_berkas_1", label: "Berkas" },
        { id: "meja", x: 760, y: 520, w: 150, h: 130, node: "court_officer_1", label: "Meja Pejabat" },
        { id: "bamboo", x: 830, y: 560, w: 120, h: 95, action: { scene: "bamboo" }, label: "Hutan" }
      ]
    }
  };

  return { W, H, CHARACTERS, ITEMS, LORE, SCENES };
})();