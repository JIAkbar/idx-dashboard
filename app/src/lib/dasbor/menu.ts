/**
 * Satu sumber daftar menu dasbor publik, dipakai Sidebar (rail desktop) &
 * LaciMobile (laci kiri telepon, #76). Port dari index_live.html
 * baris 683-716 (sidebar) — urutan ini juga dipakai sebagai urutan laci di
 * telepon (di kode asli baris 5187-5191 urutannya sedikit beda dari sidebar;
 * itu bug duplikasi dua daftar terpisah yang disatukan di sini).
 *
 * Arah visual "Lantai Bursa": tiap menu punya KODE tiga huruf bergaya ticker
 * bursa (IND/STK/BRK/…) dan ikon SVG yang digambar sendiri. Emoji dibuang —
 * bentuknya berbeda-beda tiap sistem operasi, tidak bisa diberi warna
 * mengikuti tema, dan membuat antarmuka terbaca sebagai templat.
 */
/** Kelompok tempat sebuah menu bernaung. Rail desktop menampilkan KELOMPOK,
 *  bukan menu — 16 ikon berderet sudah menghabiskan tinggi rail di laptop dan
 *  ikon ke-18 akan meluber tanpa gulir dan tanpa galat (#175). */
export type GrupId = 'pasar' | 'emiten' | 'bandar' | 'peluang' | 'alat'

export interface MenuItem {
  id: string
  path: string
  label: string
  /** Kode tiga huruf gaya ticker, tampil di flyout rail & kartu Beranda. */
  kode: string
  /** Isi atribut `d` satu <path> SVG pada viewBox 24×24. */
  ikon: string
  /** Badge kecil di sebelah label, mis. "Alpha" pada Broker Summary. */
  badge?: string
  /** Satu kalimat: DATA apa yang ada di dalam, bukan ajakan. Dipakai kartu
   *  halaman Beranda — ditaruh di sini, bukan di komponen kartunya, supaya
   *  menu baru tak bisa lahir tanpa penjelasan apa isinya. */
  ringkas?: string
  /** Kelompok pemiliknya. Ditulis di data, bukan dihitung di komponen: rail
   *  dan laci telepon wajib membaca pengelompokan yang sama persis. */
  grup: GrupId
  /**
   * Peleburan menu (Johan 30 Agu 2026: *"memang kita sudah over menu, pengen
   * saya pangkas umum nya 10 maksimal sudahan"*).
   *
   * Halaman ber-`induk` TIDAK muncul lagi di rail; ia jadi TAB di halaman
   * induknya. Rutenya tetap hidup — tautan lama, bookmark, dan tautan dari
   * halaman lain tak ada yang patah.
   *
   * Sengaja BUKAN menggabung kodenya jadi satu berkas: menggabung 4 halaman
   * @ ±900 baris berarti satu berkas 3.500 baris yang harus diuji ulang
   * seluruhnya, dan yang diminta cuma pintunya yang terlalu banyak. Ini
   * mengurangi 30 pintu jadi 9 tanpa menyentuh satu pun isi halaman.
   */
  induk?: string
  /** Label pendek di baris tab — jatuh ke `label` kalau kosong. Dipakai saat
   *  nama panjangnya cuma berguna di menu ("Broker Summary v2" → "Ringkas"). */
  tabLabel?: string
}

export interface MenuGrup {
  id: GrupId
  /** Kode tiga huruf gaya ticker, tampil di rail desktop. */
  kode: string
  label: string
  /** Isi atribut `d` satu <path> SVG pada viewBox 24×24. */
  ikon: string
}

/** Urutan kelompok di rail = urutan di bawah ini.
 *  Catatan kode: kelompok "Baca" memakai BAC, bukan BCA — di dasbor bursa
 *  "BCA" terbaca sebagai Bank Central Asia, bukan sebagai kata kerja. */
export const MENU_GRUP: MenuGrup[] = [
  // Lima pintu menurut pertanyaan pembaca (#200 A, keputusan Johan 15 Sep 2026:
  // "ya #200 A susunan lima pintu"). Tiap pintu tepat SATU menu utama; sisanya
  // tab di halaman itu. `grup` sebuah tab wajib sama dengan grup induknya —
  // sebelum ini Chart bergrup Emiten tapi tampil di pintu Pasar, dan tujuh
  // halaman bergrup Dev tersebar di tiga pintu (docs/desain/peta-fungsi-halaman.md).
  {
    id: 'pasar', kode: 'PSR', label: 'Pasar hari ini',
    ikon: 'M3 20h18M5 20V9l7-5 7 5v11M9 20v-6h6v6',
  },
  {
    id: 'emiten', kode: 'EMT', label: 'Satu emiten',
    ikon: 'M4 4h7l9 9-7 7-9-9zM8.5 8.5h.01',
  },
  {
    id: 'bandar', kode: 'BDR', label: 'Jejak bandar',
    ikon: 'M4 8h13l-3.5-3.5M20 16H7l3.5 3.5',
  },
  {
    id: 'peluang', kode: 'PLG', label: 'Cari peluang',
    ikon: 'M12 21a9 9 0 100-18 9 9 0 000 18zM15.6 8.4l-2.3 5.2-5.2 2.3 2.3-5.2z',
  },
  {
    // Induknya Kabar (publik), bukan Pantau (perlu login): rail mengunci
    // pintu mengikuti tingkat halaman induknya, dan Kabar, Bulletin, serta
    // Metodologi harus tetap terbuka untuk pembaca yang belum masuk.
    id: 'alat', kode: 'ALT', label: 'Alat & baca',
    ikon: 'M12 6a3 3 0 00-3-3H4v14h5a3 3 0 013 3 3 3 0 013-3h5V3h-5a3 3 0 00-3 3zM12 6v14',
  },
]

export const MENU_ITEMS: MenuItem[] = [
  // ── Pasar ──────────────────────────────────────────────────────────────
  {
    // Halaman utama '/' kini Beranda (kartu-kartu + kabar); Indeks Dunia
    // pindah ke rutenya sendiri. Kunci akses 'dasbor' tetap menempel pada
    // halaman ini, bukan pada Beranda — Beranda terbuka untuk siapa pun.
    id: 'world', path: '/indeks', label: 'Pasar', kode: 'IND', grup: 'pasar',
    ringkas: 'Indeks dunia & IHSG, sektor, peringkat harian, dan rekap berkala — seluruh bursa dalam satu pintu.',
    ikon: 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c2.5 2.4 3.8 5.6 3.8 9s-1.3 6.6-3.8 9c-2.5-2.4-3.8-5.6-3.8-9s1.3-6.6 3.8-9z',
  },
  {
    // PAPAN Baru (#586, Johan 23 Sep 2026: "kerjakan nomor 2 semua page"): 5
    // layar, 18 lapisan re-imagined. Tab di pintu Pasar supaya menu utama
    // tetap <= 10; navigasi layar/lapisannya sendiri ada di dalam halaman.
    id: 'baru', path: '/baru', label: 'PAPAN Baru', kode: 'BRU', tabLabel: 'PAPAN Baru', induk: '/indeks', grup: 'pasar',
    ringkas: 'Tampilan baru: lima layar (Tanya, Peta pasar, Emiten, Rekam jejak, Kartu pagi) dengan kalimat yang menyimpulkan tiap angka.',
    ikon: 'M4 5h16v14H4zM4 10h16M10 10v9',
  },
  {
    id: 'sector', path: '/sector', label: 'Sektor & Indeks', kode: 'SEK', tabLabel: 'Sektor', induk: '/indeks', grup: 'pasar',
    ringkas: 'Sebelas sektor IDX dan indeks tematik diurut kinerja, plus rotasi sektor dan aktivitas sektor/indeks.',
    ikon: 'M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z',
  },
  {
    id: 'stocks', path: '/stocks', label: 'Top Stocks', kode: 'STK', tabLabel: 'Top Stocks', induk: '/indeks', grup: 'pasar',
    ringkas: 'Papan peringkat harian: penggerak indeks, volume terbesar, dan kapitalisasi pasar.',
    ikon: 'M4 19h16M4 15l4-5 4 3 5-7 3 4',
  },
  {
    // Statistik Berkala — rekap SATU PEKAN bursa dari terbitan resmi IDX.
    // Ditaruh di kelompok Pasar karena isinya seluruh pasar (bukan satu
    // emiten, bukan aliran dana): nilai transaksi, IHSG, indeks dunia,
    // peringkat saham & broker sepekan. Kode 'STA' — 'STK' sudah dipakai Top
    // Stocks dan 'SEK' Sektor & Indeks.
    id: 'statistik', path: '/statistik', label: 'Statistik Berkala', kode: 'STA', tabLabel: 'Berkala', induk: '/indeks', grup: 'pasar',
    ringkas: 'Rekap satu pekan bursa dari terbitan resmi IDX — tiap angka berpasangan dengan pekan sebelumnya.',
    ikon: 'M4 20h16M7 20V10M12 20V4M17 20v-7M4 7h6M4 13h3',
  },
  {
    id: 'broker', path: '/broker', label: 'Broker Pasar', kode: 'BRK', tabLabel: 'Broker Pasar', induk: '/indeks', grup: 'pasar',
    ringkas: 'Broker paling aktif per hari, lalu rincian 88 broker level pasar: inventory, kuadran, nego, dan flow.',
    ikon: 'M4 20V9m5.4 11V4m5.2 16v-8m5.4 8V7',
  },

  // ── Emiten ─────────────────────────────────────────────────────────────
  {
    id: 'stock-detail', path: '/stock-detail', label: 'Emiten', kode: 'DTL', grup: 'emiten',
    ringkas: 'Satu emiten dari tiga sisi: laporan keuangan & valuasi, grafik harga, dan berkas perilaku pasarnya.',
    ikon: 'M10 4a6 6 0 100 12 6 6 0 000-12zM14.5 14.5L20 20M8 10h4M10 8v4',
  },
  {
    // Chart PAPAN (tahap 3, 17 Agu 2026) — beda dari 'chart' (widget
    // TradingView di bawah): lilin+volume dari OHLC lokal PAPAN sendiri,
    // kanvas milik sendiri supaya overlay khas PAPAN (pita musiman,
    // akumulasi broker, penanda Radar) bisa dipasang di tahap berikutnya.
    // Kode 'CHT' sudah dipakai TradingView, jadi 'GRF'.
    id: 'grafik', path: '/grafik', label: 'Grafik Emiten', kode: 'GRF', tabLabel: 'Grafik', induk: '/stock-detail', grup: 'emiten',
    ringkas: 'Candle dan volume satu emiten dari data OHLC PAPAN sendiri — bisa di-zoom dan digeser.',
    ikon: 'M4 3v18M2 8h4v6H2zM11 2v20M9 6h4v10H9zM18 5v16M16 9h4v8h-4z',
  },
  {
    id: 'chart', path: '/chart', label: 'Chart', kode: 'CHT', tabLabel: 'Chart', induk: '/indeks', grup: 'pasar',
    ringkas: 'Grafik candle IHSG dengan rentang 10 tahun dan penanda level kunci.',
    ikon: 'M7 5v14M5 8h4v8H5zM15 3v18M13 7h4v9h-4z',
  },

  // ── Aliran Dana ────────────────────────────────────────────────────────
  {
    id: 'peta-investor', path: '/peta-investor', label: 'Peta Investor', kode: 'MAP', tabLabel: 'Kepemilikan', induk: '/whales-papan', grup: 'bandar',
    ringkas: 'Kepemilikan saham dari data KSEI — asing vs domestik, ritel vs institusi, dan grup konglomerat.',
    ikon: 'M12 5a2 2 0 100 4 2 2 0 000-4zM5 15a2 2 0 100 4 2 2 0 000-4zM19 15a2 2 0 100 4 2 2 0 000-4zM11 8.5L6.3 14.6M13 8.5l4.7 6.1M7 17h10',
  },
  {
    // Aliran Asing (22 Agu 2026, Johan: "aliran asing ini bisa di adaptasi
    // di page apa ya enaknya? daripada ada di stock detail yang jarang
    // dibuka?") — daftar SELURUH emiten diurut net asing, dari
    // screener.json; PanelAliranAsing per-emiten (dulu cuma di Stock Detail)
    // dirender di bawah begitu satu baris dipilih. Kode 'ASG' — 'AGT' dsb.
    // belum dipakai grup ini.
    id: 'aliran-asing', path: '/aliran-asing', label: 'Aliran Asing', kode: 'ASG', induk: '/indeks', tabLabel: 'Asing', grup: 'pasar',
    ringkas: 'Emiten diurut net asing, dengan arus harian per emiten begitu dipilih.',
    ikon: 'M4 12h6M7 9l-3 3 3 3M20 12h-6M17 9l3 3-3 3',
  },
  {
    // Broker Summary v2 (22 Agu 2026) — arus broker PER EMITEN dari arsip
    // harian Stockbit (broker_tahunan/), berdampingan dengan 'broker-summary'
    // (broker level PASAR, dari IDX) yang SENGAJA tidak disentuh — dua sumber
    // beda, Johan ingin membandingkan sebelum memutuskan mana yang bertahan.
    id: 'broker-summary-v2', path: '/broker-summary-v2', label: 'Aliran Dana', kode: 'BS2', induk: '/stock-detail', tabLabel: 'Broker', grup: 'emiten',
    ringkas: 'Siapa menggerakkan harga: broker per emiten & level pasar, aliran asing, jejak whale, dan kepemilikan KSEI.',
    ikon: 'M4 7h16M4 7l2-3h12l2 3M4 7v11a2 2 0 002 2h12a2 2 0 002-2V7M9 12h6',
  },

  // ── Analisa ────────────────────────────────────────────────────────────
  {
    id: 'seasonality', path: '/seasonality', label: 'Musiman', kode: 'SSN', induk: '/screener', grup: 'peluang',
    ringkas: 'Pola bulanan berulang tiap emiten, dan rapor IPO sejak listing.',
    ikon: 'M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1zM4 9.5h16M8 3v4M16 3v4M8 13h2M12 13h2M8 16.5h2M12 16.5h2',
  },
  {
    id: 'radar', path: '/radar', label: 'Radar Watchlist', kode: 'RDR', tabLabel: 'Radar', induk: '/kabar', grup: 'alat',
    ringkas: 'Daftar pantau berbasis aturan — emiten yang memenuhi syarat, bukan tebakan.',
    ikon: 'M12 3a9 9 0 109 9M12 7a5 5 0 105 5M12 12l5.5-5.5M12 12h.01',
  },
  {
    // Watchlist dinamis (backlog C8, 19 Agu 2026) — BEDA dari 'radar' (Radar
    // Watchlist, arsip WDWL berbasis aturan): ini daftar pantau milik
    // pembaca sendiri, disimpan di peranti (localStorage), bergerak
    // mengikuti OHLCV harian + harga milik utk untung-rugi. Ikon dipakai
    // ulang dari IKON_MATA ("mata" = memantau, sudah dipakai makna sama di
    // toggle tampil/sembunyi Grafik Emiten) — bukan ikon baru.
    id: 'watchlist', path: '/watchlist', label: 'Pantau', kode: 'WCH', induk: '/kabar', grup: 'alat',
    ringkas: 'Daftar pantau sendiri, arsip Radar, dan kalkulator posisi.',
    ikon: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 12m-2.6 0a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0',
  },
  {
    id: 'kalkulator', path: '/kalkulator', label: 'Kalkulator', kode: 'KAL', tabLabel: 'Kalkulator', induk: '/kabar', grup: 'alat',
    ringkas: 'Hitung average down, target ARA, risk-reward, dividen, dan titik pulih — plus Kuli Papan: target dari antrean bid/offer dan pita PBV.',
    ikon: 'M6 3h12a1 1 0 011 1v16a1 1 0 01-1 1H6a1 1 0 01-1-1V4a1 1 0 011-1zM8 7h8M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01',
  },
  {
    // Kartu Analisa Emiten (18 Agu 2026) — kartu per emiten dari berkas
    // turunan scripts/riset/kartu_analisa.py: struktur harga, level S/R
    // dengan n sentuhan, ekspektasi waktu first-passage, musiman, fundamental.
    // Kode 'KTA' — 'KAL' Kalkulator, 'RDR' Radar sudah dipakai.
    id: 'kartu', path: '/kartu', label: 'Kartu Analisa', kode: 'KTA', tabLabel: 'Kartu Analisa', induk: '/stock-detail', grup: 'emiten',
    ringkas: 'Kartu per emiten: struktur harga, level dengan n sentuhan, ekspektasi waktu, musiman, dan fundamental — tiap angka membawa asal-usulnya.',
    ikon: 'M4 4h16v16H4zM4 9h16M9 9v11M14 13h3M14 16h3',
  },
  {
    // Winrate PAPAN (8 Sep 2026, #91) — aturan rencana dagang diuji ulang
    // pada riwayat tiap emiten: enam horizon, dua jendela sinyal, saringan
    // teknikal, pembanding pasar. Kode 'WRT'; 'WIN' terbaca seperti seruan.
    id: 'winrate', path: '/winrate', label: 'Winrate PAPAN', kode: 'WRT', tabLabel: 'Winrate', induk: '/stock-detail', grup: 'emiten',
    ringkas: 'Win rate dan ekspektansi aturan rencana dagang per emiten: 5 sampai 200 hari, saringan teknikal, dibandingkan seluruh pasar.',
    ikon: 'M4 20h16M6 16l4-5 3 3 5-7M17 7h2v2',
  },

  {
    // Screener lembar-kerja (B31, 21 Agu 2026) — 921 emiten dalam satu tabel
    // 18 kolom, dibaca dari berkas turunan `data-idx/json/screener.json`
    // supaya halaman tak perlu mengunduh 921 berkas OHLC.
    // Kode 'SCR' — 'SEK' Sektor & 'SRN' Saran sudah dipakai.
    // Dulu 'Sinyal' — satu halaman dua nama (#104): judulnya sendiri, URL-nya,
    // dan seluruh dokumentasi sudah "Screener", jadi menu yang disamakan.
    id: 'screener', path: '/screener', label: 'Screener', kode: 'SCR', grup: 'peluang',
    ringkas: 'Saringan seluruh papan, kartu analisa per emiten, rekap harian, dan preset momentum — berikut win rate-nya.',
    ikon: 'M4 5h16M4 5l6 7v6l4 2v-8l6-7M4 5v0',
  },
  {
    // IPO Papan (spek §G, 27 Agu 2026) — kartu ringkas per tahun listing +
    // tabel IPO + rapor penjamin emisi, dari profil publik emiten.
    // Kode 'IPO' — belum dipakai menu lain.
    id: 'ipo', path: '/ipo', label: 'IPO Papan', kode: 'IPO', tabLabel: 'IPO', induk: '/screener', grup: 'peluang',
    ringkas: 'Return sejak listing per horizon (1D/1W/1M/Kini) dan rapor penjamin emisi — n IPO, win rate, median return.',
    ikon: 'M4 20V10h4v10zM10 20V4h4v16zM16 20v-7h4v7z',
  },

  // ── Baca ───────────────────────────────────────────────────────────────
  {
    id: 'kabar', path: '/kabar', label: 'Kabar Pasar', kode: 'NWS', tabLabel: 'Kabar', grup: 'alat',
    ringkas: 'Berita & pengumuman resmi IDX, IPOT News, dan Kontan dalam satu aliran — PAPAN menautkan, tidak menyalin.',
    ikon: 'M4 5a1 1 0 011-1h11l4 4v11a1 1 0 01-1 1H5a1 1 0 01-1-1zM15 4v4h4M8 11h8M8 14h8M8 17h5',
  },
  {
    id: 'bulletin', path: '/bulletin', label: 'Bulletin Arus Pasar', kode: 'BLT', induk: '/kabar', tabLabel: 'Bulletin', grup: 'alat',
    ringkas: 'Arsip edisi Arus Pasar — tinjauan teknikal dan arus dana, lengkap dengan PDF-nya.',
    ikon: 'M5 4h11l3 3v13a1 1 0 01-1 1H5a1 1 0 01-1-1V5a1 1 0 011-1zM16 4v4h3M8 10h7M8 13h7M8 16h4',
  },
  {
    id: 'feedback', path: '/feedback', label: 'Kritik & Saran', kode: 'SRN', tabLabel: 'Kritik & Saran', induk: '/kabar', grup: 'alat',
    ringkas: 'Sampaikan koreksi data atau usulan fitur langsung ke redaksi.',
    ikon: 'M21 12a8 8 0 01-8 8H4l2.4-2.9A8 8 0 1121 12zM9 11h6M9 14h4',
  },
  {
    // Backlog C6 — glosarium (75 istilah ditambang dari korpus PAPAN sendiri)
    // + metodologi sumber data. Ikon buku terbuka, beda bentuk dari IKON_CATATAN
    // (notepad, dipakai tab Changelog) supaya tak tertukar di flyout yang sama.
    id: 'metodologi', path: '/metodologi', label: 'Metodologi', kode: 'MTD', induk: '/kabar', grup: 'alat',
    ringkas: 'Istilah PAPAN, asal tiap angka dan batasnya, plus pintu kritik & saran.',
    ikon: 'M4 19.5A2.5 2.5 0 016.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z',
  },
  // ── Dev ────────────────────────────────────────────────────────────────
  {
    // Neo Papan (23 Agu 2026) — delapan tab analisis, sibling Kuli Papan.
    // Kode 'NEO' — 'KUL' sudah dipakai Kuli Papan.
    id: 'neo-papan', path: '/neo-papan', label: 'Inventory Broker', kode: 'NEO', tabLabel: 'Inventory Broker', induk: '/whales-papan', grup: 'bandar',
    ringkas: 'Inventory broker satu emiten: grafik transaksi, inventory, perbandingan antar broker, dan pelacak broker lintas emiten.',
    ikon: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 3a9 9 0 019 9h-9z M12 12l4-2',
  },
  {
    // Berkas Emiten (28 Agu 2026) — satu kode, semua yang PAPAN tahu tentang
    // emiten itu. Kode 'BRK'. Tingkat superadmin (permintaan Johan), jadi
    // tak muncul di rail untuk pembaca biasa.
    id: 'berkas-emiten', path: '/berkas-emiten', label: 'Berkas Emiten', kode: 'BKE', tabLabel: 'Berkas', induk: '/stock-detail', grup: 'emiten',
    ringkas: 'Satu emiten, semua yang PAPAN tahu: perilakunya saat pasar naik vs turun, broker penampung, aliran asing, probabilitas, dan bendera risikonya.',
    ikon: 'M4 4h11l5 5v11H4zM15 4v5h5M8 13h8M8 17h5',
  },
  {
    // Whales Papan (25 Agu 2026) — kanvas jejak bandar harian. Kode 'WHL';
    // 'KUL' dan 'NEO' sudah dipakai sibling-nya.
    id: 'whales-papan', path: '/whales-papan', label: 'Whales Papan', kode: 'WHL', tabLabel: 'Whales', grup: 'bandar',
    ringkas: 'Kanvas jejak bandar: seret rentang harga x waktu, lihat broker mana yang menampung dan mana yang melepas.',
    ikon: 'M3 17l5-5 4 3 5-7 4 4M3 21h18',
  },
  {
    // Trader Papan (25 Agu 2026) — posisi broker per emiten. Kode 'TRP';
    // 'TRD' terlalu dekat dengan menu Trading yang sudah ada.
    id: 'trader-papan', path: '/trader-papan', label: 'Trader Papan', kode: 'TRP', tabLabel: 'Trader', induk: '/whales-papan', grup: 'bandar',
    ringkas: 'Posisi tiap broker pada satu emiten: rata-rata harga beli, harga termurah tempat ia menampung, dan arah terakhirnya.',
    ikon: 'M4 19h16M6 16V9m5 7V5m5 11v-6',
  },
  {
    // Bandarmologi (3 Sep 2026) — teori kelas bid-offer bandar & spek
    // order-flow dihitung dari data harian yang sudah dipanen. Kode 'BDM'.
    id: 'bandarmologi', path: '/bandarmologi', label: 'Bandarmologi', kode: 'BDM', tabLabel: 'Bandarmologi', induk: '/whales-papan', grup: 'bandar',
    ringkas: 'Teori jejak pemain besar — ketimpangan antrean, lot per transaksi, konsentrasi sekuritas — dihitung dari rekaman harian, dengan batasnya disebut.',
    ikon: 'M3 17l6-6 4 4 8-8M17 7h4v4',
  },
  {
    // Harian Papan (26 Agu 2026) — kode 'HRP'.
    id: 'harian-papan', path: '/harian-papan', label: 'Harian Papan', kode: 'HRP', tabLabel: 'Harian', induk: '/screener', grup: 'peluang',
    ringkas: 'Rekap harian tiga tab: gainer, net beli asing, net jual asing — plus Skor Papan.',
    ikon: 'M4 6h16M4 12h10M4 18h7',
  },
  {
    // Jago Papan (26 Agu 2026) — kode 'JGO'.
    id: 'jago-papan', path: '/jago-papan', label: 'Jago Papan', kode: 'JGO', tabLabel: 'Momentum', induk: '/screener', grup: 'peluang',
    ringkas: 'Empat saringan momentum siap pakai: Strong Uptrend, Breakout, Early Breakout, Foreign Flow Uptrend.',
    ikon: 'M3 17l6-6 4 4 8-8M14 4h7v7',
  },
  {
    // Rapor Uji (#221 opsi a, 23 Sep 2026) — kode 'RPU'.
    id: 'rapor-uji', path: '/rapor-uji', label: 'Rapor Uji', kode: 'RPU', tabLabel: 'Rapor Uji', induk: '/screener', grup: 'peluang',
    ringkas: 'Pilihan dan sinyal PAPAN dinilai sesudah kejadian, dibandingkan dengan pilihan acak dan IHSG.',
    ikon: 'M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11',
  },
]

/** Menu yang benar-benar tampil di rail & laci — yang ber-`induk` sudah jadi
 *  tab di halaman induknya, jadi tak boleh muncul dua kali. */
// Urutan pintu = urutan MENU_GRUP, bukan urutan penulisan MENU_ITEMS: menu
// utama Jejak bandar (Whales) tertulis paling bawah dan akan jatuh ke ujung rail.
export const MENU_UTAMA: MenuItem[] = MENU_GRUP.flatMap((g) => MENU_ITEMS.filter((m) => !m.induk && m.grup === g.id))

/** Tab satu halaman induk: induknya sendiri lebih dulu, lalu anak-anaknya
 *  menurut urutan `MENU_ITEMS`. Kosong kalau `path` bukan induk siapa pun —
 *  itulah cara komponen tab tahu ia tak perlu menggambar apa-apa. */
export function tabHalaman(path: string): { path: string; label: string }[] {
  const anak = MENU_ITEMS.filter((m) => m.induk === path)
  if (anak.length === 0) return []
  const induk = MENU_ITEMS.find((m) => m.path === path)
  return [
    ...(induk ? [{ path: induk.path, label: induk.tabLabel ?? induk.label }] : []),
    ...anak.map((m) => ({ path: m.path, label: m.tabLabel ?? m.label })),
  ]
}

/** Nama halaman untuk sebuah alamat — SATU sumber nama, yaitu `MENU_ITEMS`.
 *  Dipakai kepala dasbor di ponsel (#103): di bawah 768px judul `h1` halaman
 *  ikut tergulung hilang saat pembaca menggulir, jadi kepala yang tadinya cuma
 *  berisi tombol menu menyebutkan halaman apa yang sedang dibuka.
 *
 *  Cocok persis dulu, baru ruas pertama alamat (`/broker/BBCA` → `/broker`) —
 *  itu yang membuat halaman ber-parameter ikut bernama tanpa mendaftarkan tiap
 *  kemungkinan. Alamat yang tak dikenal balik `null`, dan pemanggil TIDAK boleh
 *  menggantinya dengan tebakan: kepala tanpa nama lebih jujur daripada kepala
 *  yang menyebut halaman yang salah.
 *
 *  Beranda sengaja `null`: di sana kepala sudah berisi pita kurs berjalan.
 */
export function judulHalaman(path: string): string | null {
  if (!path || path === '/') return null
  const bersih = path.length > 1 ? path.replace(/\/+$/, '') : path
  const persis = MENU_ITEMS.find((m) => m.path === bersih)
  if (persis) return persis.label
  const ruas1 = '/' + bersih.split('/')[1]
  const induk = MENU_ITEMS.find((m) => m.path === ruas1)
  if (induk) return induk.label
  if (ruas1 === '/admin') return 'Admin'
  if (ruas1 === '/login') return 'Masuk'
  return null
}

/** Pintu (kelompok) tempat sebuah menu bernaung — rail dan laci menampilkan
 *  nama, kode, dan ikon PINTU untuk menu utamanya (#200 A). */
export function pintuDari(item: MenuItem): MenuGrup {
  return MENU_GRUP.find((g) => g.id === item.grup)!
}

/** Rute induk dari sebuah halaman — dipakai halaman anak untuk menggambar
 *  baris tab yang SAMA dengan induknya. */
export function indukDari(path: string): string | null {
  return MENU_ITEMS.find((m) => m.path === path)?.induk ?? null
}

/** Kelompok beserta isinya — satu sumber untuk rail desktop (flyout) DAN laci
 *  telepon (daftar bertajuk). Diturunkan dari dua daftar di atas, bukan
 *  ditulis ulang, supaya menu baru cukup diberi ruas `grup`.
 *
 *  Memakai `MENU_UTAMA`: halaman yang sudah jadi tab tak lagi muncul sebagai
 *  pintu tersendiri (peleburan 30 → 9, lihat `induk` di atas). Kelompok yang
 *  jadi kosong dibuang, bukan dipajang sebagai judul tanpa isi. */
export const MENU_KELOMPOK: (MenuGrup & { items: MenuItem[] })[] = MENU_GRUP
  .map((g) => ({ ...g, items: MENU_UTAMA.filter((m) => m.grup === g.id) }))
  .filter((g) => g.items.length > 0)
