"use strict";

/* Dialog dan akhir untuk Jianghu Tiga Meterai — Sumur di Bawah Hujan. */
GM.DIALOGUE = {
  start_sumur: {
    speaker: "Narator",
    text: "Hujan gerimis sejak subuh. Di Embun Xuelu, sumur desa yang selalu menjadi sumber kehidupan mulai berbau logam. Di balai desa, ayahmu, He Yun, seorang pembaca air, sedang ditahan. Namanya tercoret dari daftar sebelum pemeriksaan dimulai.",
    choices: [{ text: "Masuk ke sumur", next: "sumur_well_1" }]
  },

  sumur_well_1: {
    speaker: "Narator",
    text: "Airnya dingin dan berbau besi. Permukaan sumur bergetar begitu halus, seperti ada sesuatu di bawahnya yang bernapas.",
    choices: [
      { text: "Baca catatan resmi sumur", next: "sumur_well_2" },
      { text: "Bicaralah dengan Luo Ning", next: "sumur_luoning_1" },
      { text: "Baca papan nama desa", next: "sumur_papan_1" },
      { text: "Pergi ke rumah", action: { scene: "rumah" } },
      { text: "Pergi ke kedai", action: { scene: "teahouse" } }
    ]
  },

  "sumur_well_2": {
      speaker: "Narator",
      afterAction: "rerender",
      text: (G) => {
      if (!G.hasItem("catatan_ayah")) {
        return "Catatan resmi sumur berbunyi: 'Air sumur setinggi tiga tangan...'. Tapi di rak rumah ayahmu ada catatan yang menyebut empat tangan. Angkanya tidak cocok.";
      }
      if (!G.hasItem("daftar_desa")) {
        return "Catatan ayahmu di tanganku menulis empat tangan. Catatan sumur menulis tiga. Seseorang mengubah angka sebelum pemeriksaan.";
      }
      if (!G.hasFlag("pembuktian_sumur")) {
        return "Kau membandingkan keduanya. Tiga tangan terhadap empat tangan, dan tanggal daftar berubah sebelum pemeriksaan. Air sumur menutup jalan orang tua dari bawah tanah.";
      }
      return "Kau sudah membandingkan keduanya. Yang tersisa adalah jalan ke bawah tanah dan tali penginderaan Luo Ning.";
    },
    choices: (G) => {
      const list = [];
      if (!G.hasFlag("pembuktian_sumur") && G.hasItem("catatan_ayah") && G.hasItem("daftar_desa")) {
        list.push({
          text: "Bandingkan keduanya",
          action: {
            flag: "pembuktian_sumur",
            lore: ["lore_sumur", "lore_catatan"],
            objective: "Cari jalan ke bawah tanah. Luo Ning punya tali penginderaan."
          }
        });
      }
      if (G.hasItem("catatan_ayah")) list.push({ text: "Bawa catatan ke papan desa", next: "sumur_papan_1" });
      if (G.hasItem("daftar_desa")) list.push({ text: "Baca lagi", next: "sumur_well_2" });
      list.push({ text: "Bicaralah dengan Luo Ning", next: "sumur_luoning_2" });
      list.push({ text: "Pergi ke rumah", action: { scene: "rumah" } });
      list.push({ text: "Pergi ke kedai", action: { scene: "teahouse" } });
      return list;
    }
  },

  sumur_luoning_1: {
    speaker: "Luo Ning",
    text: "Aku tidak datang untuk bergosip. Aku mencari buku ukur yang sama. Sebelum ini, aku murid Benang Darah; sekarang aku hanya penenun. Kalau kau membawa catatan He Yun, kita punya apa yang kita cari.",
    choices: [
      { text: "Kenapa Benang Darah?", next: "luoning_past_1" },
      { text: "Ayahmu ditahan karena apa?", next: "luoning_he_1" },
      { text: "Kalau kita bekerja sama...", next: "sumur_luoning_2" }
    ]
  },

  luoning_past_1: {
    speaker: "Luo Ning",
    text: "Benang Darah menjadikan utang sebagai milik. Aku kabur dengan sarung dan gerobak. Sekarang aku mencatat setiap pinjaman yang tidak adil. Buku ukur itu tempat mereka menyimpan semua angka yang tidak mau mereka lihat.",
    choices: [{ text: "Kembali", next: "sumur_luoning_1" }]
  },

  luoning_he_1: {
    speaker: "Luo Ning",
    text: "He Yun membaca aliran air, bukan mata pejabat. Mungkin mereka tidak suka yang ia lihat. Ia tidak memakai pedang; ia memakai sifat air yang tidak bisa ditulis tangan.",
    choices: [{ text: "Kembali", next: "sumur_luoning_1" }]
  },

  sumur_luoning_2: {
    speaker: "Luo Ning",
    afterAction: "rerender",
    text: (G) => {
      if (G.hasItem("tali_luoning")) {
        return "Tali itu sudah kupercaskan. Kau pasti sudah ke tempat yang salah, atau ada orang yang mengambilnya. Bawa catatan dan daftar itu; aku akan menunggu di dermaga.";
      }
      if (!G.hasItem("catatan_ayah")) {
        return "Ke rumah dulu. Bacalah catatan itu; aku akan menunggu di sini. Tali penginderaan ini tidak berguna tanpa angka yang bisa dibandingkan.";
      }
      return "Aku punya tali penginderaan. Ujung-ujungnya bergetar saat pekerjaan bawah tanah bernapas. Bawa catatan ayahmu dan daftar desa; setelah itu, kita bisa menemukan pintu yang seharusnya tidak ada.";
    },
    choices: (G) => {
      const list = [];
      if (!G.hasItem("tali_luoning") && G.hasItem("catatan_ayah")) {
        list.push({
          text: "Kalian bekerja sama. Beri aku tali itu.",
          action: {
            give: "tali_luoning",
            flag: "kenal_luoning",
            lore: "lore_tali",
            objective: "Ikuti tali penginderaan ke hutan bambu."
          }
        });
      }
      if (G.hasItem("tali_luoning")) list.push({ text: "Kau sudah memberiku tali.", next: "sumur_luoning_3" });
      list.push({ text: "Kembali ke sumur", next: "sumur_well_1" });
      list.push({ text: "Pergi ke kedai", action: { scene: "teahouse" } });
      return list;
    }
  },

  sumur_luoning_3: {
    speaker: "Luo Ning",
    text: "Kalau kau menemukan pintu, jangan tinggalkan tali ini. Tali adalah segalanya sekarang. Selamat jalan, He Xiran. Air punya banyak rahasia, dan tidak semuanya menyukai yang membacanya.",
    choices: [{ text: "Pergi ke sumur", next: "sumur_well_1" }]
  },

  sumur_papan_1: {
    speaker: "Narator",
    text: "Papan desa berisi daftar warga. Nama 'He Yun' dicoret dengan pisau, lalu diganti tulisan yang lebih rapi. Seseorang ingin desa ini menganggapnya tidak ada.",
    choices: [
      { text: "Ambil salinan daftar", action: { give: "daftar_desa", lore: "lore_nama", objective: "Bawa catatan ayah ke sumur; bandingkan dengan daftar desa." } },
      { text: "Pergi ke rumah", action: { scene: "rumah" } }
    ]
  },

  sumur_papan_2: {
    speaker: "Narator",
    text: "Di bagian bawah daftar ada nama yang tidak dicoret: 'He Yun, pencatat air'. Itu nama aslinya, yang masih ada di antara tulisan yang dihapus.",
    choices: [{ text: "Pergi ke sumur", next: "sumur_well_1" }]
  },

  rumah_meja_1: {
    speaker: "He Xiran",
    afterAction: "rerender",
    text: (G) => {
      if (G.hasItem("catatan_ayah")) {
        return "Catatan ayah menulis: 'Air sumur empat tangan, sejak hujan pertama. Jangan biarkan angka ini ditulis ulang.' Ada tinta merah di salah satu halaman.";
      }
      return "Di meja ayah ada catatan hitam-putih berjudul 'Air Sumur Embun Xuelu'. Di halaman pertama: 'Empat tangan. Bukan tiga.'";
    },
    choices: (G) => {
      const list = [];
      if (!G.hasItem("catatan_ayah")) {
        list.push({
          text: "Ambil catatan itu",
          action: {
            give: "catatan_ayah",
            lore: ["lore_catatan", "lore_he_yun"],
            objective: "Bawa catatan ayah ke sumur; bandingkan dengan daftar desa."
          }
        });
      }
      list.push({ text: "Bacakan catatan", next: "rumah_meja_2" });
      list.push({ text: "Pergi ke sumur", action: { scene: "sumur" } });
      return list;
    }
  },

  rumah_meja_2: {
    speaker: "He Xiran",
    text: "Catatan itu bukan buku besar. Itu catatan harian: tinggi air, waktu hujan, dan satu kalimat yang diulang setiap pagi: 'Jangan biarkan angka ini ditulis ulang.'",
    choices: [{ text: "Pergi ke sumur", action: { scene: "sumur" } }]
  },

  rumah_rak_1: {
    speaker: "He Xiran",
    text: "Di rak ada sembilan jilid naskah yang bercatuh judul 'Tiga Meterai'. Satu jilid bernama 'Air dan Tangan yang Menghitung'. Seseorang menyisipkan peta kecil ke dalamnya.",
    choices: [{ text: "Pergi ke sumur", action: { scene: "sumur" } }]
  },

  rumah_foto_1: {
    speaker: "He Xiran",
    text: "Foto itu menunjukkan He Yun di tepi sumur, tersenyum sambil memegang rol ukur. Di belakangnya, hutan bambu terlihat sangat jauh.",
    choices: [{ text: "Pergi ke sumur", action: { scene: "sumur" } }]
  },

  tea_qiao_1: {
    speaker: "Qiao Mingxia",
    text: "Perahuku terkubur kardus di pasir laut. Kalau tidak lepas, aku tidak bisa memindahkan siapa pun ke bambu. Kau yang datang ke desa ini pasti tahu apa yang terjadi di sumur, kan?",
    choices: [
      { text: "Bantu keluarkan kardus", next: "tea_qiao_2" },
      { text: "Aku tidak punya waktu", next: "tea_qiao_3" },
      { text: "Pergi ke dermaga", next: "tea_boat_1" }
    ]
  },

  tea_qiao_2: {
    speaker: "Qiao Mingxia",
    text: "Ikan, tali, dan kesabaran. Kalau kardusnya masih terkubur, klik tiga kali pada kardus di dermaga. Setelah itu, perahuku siap. Kalau kau tidak bisa menghitung, aku akan menyuruhmu meninggal.",
    choices: [
      { text: "Sekarang", next: "tea_qiao_1" },
      { text: "Pergi ke dermaga", next: "tea_boat_1" }
    ]
  },

  tea_qiao_3: {
    speaker: "Qiao Mingxia",
    text: "Kalau kau menunggu, awakku yang lama meninggal karena tidak ada kapal. Jangan bilang kau tidak punya waktu.",
    choices: [
      { text: "Maaf. Aku akan membantu", next: "tea_qiao_2" },
      { text: "Pergi", next: "tea_qiao_1" }
    ]
  },

  tea_shen_1: {
    speaker: "Shen Luhua",
    text: "Anak-anak dan orang tua mulai sakit setelah air berubah. Bunga bambu di hutan bisa membantu, tetapi aku tidak boleh mengambinghitamkan perahu yang masih terperangkap. Kau membawa apa?",
    choices: [
      { text: "Aku mencari sesuatu di bawah sumur", next: "tea_shen_2" },
      { text: "Aku membantah Qiao Mingxia", next: "tea_qiao_1" }
    ]
  },

  tea_shen_2: {
    speaker: "Shen Luhua",
    text: "Air itu berubah bukan karena hujan. Ada getaran dari bawah tanah, dan getaran itu masuk ke sumur. Jika kau menemukan tali penginderaan, bawalah ke sini. Botol ini untuk seseorang yang perlu bertahan satu malam.",
    choices: [
      { text: "Terima botol itu", action: { give: "obat_shen", lore: "lore_shen" } },
      { text: "Pergi ke dermaga", next: "tea_boat_1" }
    ]
  },

  tea_rong_1: {
    speaker: "Rong Yun",
    text: (G) => G.hasItem("surat_kabupaten")
      ? "Aku sudah menyerahkannya. Kau mau memikirkannya lagi, atau pergi?"
      : "Kau He Xiran? Aku dibawa membawa surat penahanan untuk keluargamu. Aku tidak ingin menyerahkannya, tapi aku juga tidak bisa menolak tugas. Kau mau memegangnya?",
    choices: (G) => {
      const list = [];
      if (!G.hasItem("surat_kabupaten")) {
        list.push({
          text: "Terima surat itu",
          action: { give: "surat_kabupaten", lore: "lore_surat" },
          next: "tea_rong_2"
        });
      }
      list.push({ text: "Pergi" });
      return list;
    }
  },

  tea_rong_2: {
    speaker: "Rong Yun",
    text: "Surat itu memakai cap yang sama dengan dokumen pemalsuan di Buku Ukur. Ji Yuechen tidak perlu menandatangani dua kali. Kalau kau membawanya ke kantor, jangan biarkan ia menyebut itu kebetulan.",
    choices: [{ text: "Pergi" }]
  },

  tea_boat_1: {
    speaker: "Narator",
    text: "Perahu Qiao menunggu di dermaga, terbalik dan basah. Kalau kardusnya sudah lepas, perahu bisa menembus arus hutan.",
    choices: (G) => {
      if (G.hasFlag("perahu_bebai")) {
        return [
          { text: "Naik perahu ke hutan bambu", action: { scene: "bamboo" } },
          { text: "Pergi", next: "tea_qiao_1" }
        ];
      }
      return [{ text: "Perahuku masih terkubur", next: "tea_boat_blocked" }];
    }
  },

  tea_boat_blocked: {
    speaker: "Qiao Mingxia",
    text: "Kardusnya masih terkubur. Keluarkan dulu, atau aku bantu merontokan perahu ini sendiri.",
    choices: [{ text: "Kembali ke kedai", next: "tea_qiao_1" }]
  },

  bam_guard_1: {
    speaker: "Penjaga",
    text: "Berhenti. Pemeriksaan sumur. Kau membawa perahu yang tidak terdaftar. Kalau kau punya bukti, tunjukkan. Kalau tidak, kembali ke desa.",
    choices: (G) => {
      const has = G.hasItem("buku_ukur") || G.hasFlag("pembuktian_sumur");
      if (has) {
        return [
          { text: "Aku punya bukti", next: "bam_guard_2" },
          { text: "Pergi" }
        ];
      }
      return [
        { text: "Aku harus melihat sendiri", next: "bam_guard_2" },
        { text: "Pergi" }
      ];
    }
  },

  bam_guard_2: {
    speaker: "Penjaga",
    text: "Kalau kau masuk, jangan keluar dengan tangan kosong. Getaran itu bukan permainan. Jika kau menemukan alat penarik, amati dulu; jangan sentuh tanpa tahu cara memadamkan.",
    choices: [{ text: "Aku akan waspada", next: "bam_guard_1" }]
  },

  bam_blocked: {
    speaker: "Narator",
    text: "Pintu batu itu masih terkunci. Tidak ada getaran yang bisa diikuti tanpa menyelesaikan urutan bambu.",
    choices: [
      { text: "Cari getaran", next: "bam_guard_1" },
      { text: "Pergi ke kedai", action: { scene: "teahouse" } }
    ]
  },

  bam_tunnel_1: {
    speaker: "Narator",
    text: "Pintu batu terbuka. Di dalamnya, udara dingin berbau lumut dan besi. Sebuah alat logam menyerap getaran dari bambu dan menahannya di bawah tanah.",
    choices: [
      { text: "Masuk ke saluran", action: { scene: "terowongan" } },
      { text: "Pergi" }
    ]
  },

  tun_alat_1: {
    speaker: "Narator",
    text: "Alat itu bukan sumber sihir. Ia memindahkan getaran dari bambu ke bawah tanah. Air yang hilang hanya berpindah. Kalau kau matikan, air mulai naik ke sumur; kalau kau amankan, getaran tetap berjalan, tetapi kau memegang bukti fisiknya.",
    choices: (G) => {
      if (G.hasFlag("pilih_alat")) {
        return [
          { text: "Lihat alat", next: "tun_alat_done" },
          { text: "Pergi ke hutan bambu", action: { scene: "bamboo" } }
        ];
      }
      return [
        { text: "Matikan alat", action: { flag: "mati_alat", lore: "lore_matikan", objective: "Bawa Buku Ukur ke kantor kabupaten." }, next: "tun_alat_done" },
        { text: "Amankan alat", action: { flag: "amankan_alat", lore: "lore_amankan", objective: "Bawa Buku Ukur ke kantor kabupaten." }, next: "tun_alat_done" },
        { text: "Pergi ke hutan bambu", action: { scene: "bamboo" } }
      ];
    }
  },

  tun_alat_done: {
    speaker: "Narator",
    text: "Kau telah memilih. Sekarang yang tersisa adalah buktinya.",
    choices: [
      { text: "Baca Buku Ukur", next: "tun_buku_1" },
      { text: "Pergi ke hutan bambu", action: { scene: "bamboo" } }
    ]
  },

  tun_buku_1: {
    speaker: "Narator",
    afterAction: "rerender",
    text: (G) => {
      if (!G.hasItem("buku_ukur")) {
        return "Di meja bawah tanah ada Buku Ukur. Halaman-halamannya penuh utang Ji Yuechen, kontrak pengalihan air, dan catatan yang dihapus dengan pisau. Seseorang ingin desa ini 'maaf' karena tidak mampu membayar.";
      }
      return "Kau membuka Buku Ukur. Di dalamnya ada utang Ji Yuechen, kontrak pengalihan air, dan halaman yang dihapus dengan pisau. Ini bukti yang kau butuhkan.";
    },
    choices: (G) => {
      const list = [];
      if (!G.hasItem("buku_ukur")) {
        list.push({
          text: "Ambil Buku Ukur",
          action: {
            give: "buku_ukur",
            lore: ["lore_buku", "lore_tunnel"],
            objective: "Bawa Buku Ukur ke kantor kabupaten. Hadapi Ofsijer."
          }
        });
      }
      list.push({ text: "Pergi ke kantor kabupaten", action: { scene: "court" } });
      list.push({ text: "Pergi ke hutan bambu", action: { scene: "bamboo" } });
      return list;
    }
  },

  court_officer_1: {
    speaker: "Ofsijer",
    text: "He Xiran. Ayahmu dipersalahkan memalsukan catatan sumur. Tanda tangani perintah ini, atau saya harus menghukummu.",
    choices: (G) => {
      const hasEvidence = G.hasItem("buku_ukur") && G.hasFlag("pembuktian_sumur") && G.hasItem("surat_kabupaten");
      const list = [];
      if (hasEvidence) list.push({ text: "Aku punya bukti", next: "court_evidence" });
      list.push({ text: "Baca berkas", next: "court_berkas_1" });
      list.push({ text: "Pergi", next: null });
      return list;
    }
  },

  court_berkas_1: {
    speaker: "Narator",
    text: (G) => {
      if (G.hasItem("buku_ukur") && G.hasFlag("pembuktian_sumur") && G.hasItem("surat_kabupaten")) {
        return "Berkas ini memuat perintah penahanan yang sama dengan Buku Ukur. Cap-nya identik. Seseorang menyimpan dua bukti yang saling meniadakan.";
      }
      return "Berkas itu terkunci. Cukup melihat nama He Yun dan kata 'pemeriksaan' sudah membuat mulut kau terasa kering.";
    },
    choices: (G) => {
      const hasEvidence = G.hasItem("buku_ukur") && G.hasFlag("pembuktian_sumur") && G.hasItem("surat_kabupaten");
      return [
        { text: "Kembali ke pejabat", next: "court_officer_1" },
        { text: "Pergi", next: null }
      ];
    }
  },

  court_evidence: {
    speaker: "Ofsijer",
    text: "Kau memasang Buku Ukur, Surat Penahanan, dan catatan pembandingan di meja. Cap-nya sama. Tanggalnya sama. Orang ini tidak memalsukan catatan; ia hanya memindahkan air ke tempat yang menguntungkan.",
    choices: [
      { text: "Membuka sidang", action: { end: "ending_sidang" } },
      { text: "Mencari perlindungan", action: { end: "ending_lindung" } },
      { text: "Menantang ke duel", action: { end: "ending_duel" } },
      { text: "Menerima tawaran Ji Yuechen", action: { end: "ending_kesepakatan" } }
    ]
  }
};

GM.ENDINGS = {
  ending_sidang: {
    title: "SIDANG",
    text: "Kau membuka bukti di hadapan pejabat. He Yun dibebaskan. Desa Embun Xuelu harus menghadapi tinjauan, dan nama warga yang dicoret harus dicatat lagi. Kemenangan yang tidak bersih, tetapi air mulai naik ke sumur."
  },
  ending_lindung: {
    title: "PERLINDUNGAN",
    text: "Kau tidak memilih sidang. Kau memilih lindungan: perahu Qiao, obat Shen, dan daftar rahasia menyelamatkan warga sementara. Tinjauan ditunda. Air tidak langsung pulih, tetapi orang-orang masih hidup."
  },
  ending_duel: {
    title: "DUEL",
    text: "Kau menantang pejabat ke duel. Pedang berhenti sebelum menyentuh. Siapa pun yang lebih kuat tidak dapat menulis jawaban yang adil. Kasus ditunda; jendela terbuka, tetapi belum ditutup."
  },
  ending_kesepakatan: {
    title: "KESEPAKATAN",
    text: "Seorang penjenaka menawarkan koin untuk membiarkan kasus itu tenggelam. Kau menerima... atau membantah. Jika kau menerima, sumur terasa bersih dan desa berpura-pura. Jika kau membantah, kau kembali ke meja pejabat dengan kepala rendah. Ada jalan lain, tapi kau harus memilihnya sekarang."
  }
};

GM.START = {
  scene: "sumur",
  opening: "start_sumur"
};