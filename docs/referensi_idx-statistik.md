# Referensi Sumber — IDX Statistik (PAPAN)

Dibuat: 23 Agustus 2026 · sesi: AI Skill (Fable, atas perintah Johan — *"perlu fable coba kerjakan soal sesi Papan Trading bentuk referensi nya mengingat akan berkembang besar luas dan yang dikhawatirkan semkian tidak terstruktur datanya"*) · aturan: `~/.claude/CLAUDE.md` section "Papan Pekerjaan, Referensi Sumber, Kejujuran Inventaris" · alasan & cara kerja: `kemampuan-workflow.md` §WF-206
Bangun HTML (tiap berkas ini berubah): `python "C:\1-Johan\10. Pengembangan\AI Skill\00 - Dokumentasi\build_html.py" --proyek "C:\1-Johan\10. Pengembangan\IDX Statistik\docs\referensi_idx-statistik.md"`

Berkas ini menjawab tiga pertanyaan yang selama ini tidak punya satu rumah: **dari sumber mana saja data PAPAN berasal, apa yang tersedia di tiap sumber versus yang benar-benar diambil, dan halaman mana memakai apa — termasuk mana yang hasil jahitan**. Rincian teknis per sumber tetap di dokumen lamanya (`sumber-data-harga.md`, `sumber-fundamental-idx.md`, `panen-kabar.md`, `panen-seasonality.md`, `workflow-panen-rombak.md`); status "isi terakhir sampai kapan" tetap di `status-panen.md`. Berkas ini peta dan keputusannya.

Semua bukti `file:baris` dibaca langsung dari kode pada 23 Agustus 2026 (`scripts/*.py`, `app/src/**`), bukan dari ingatan. Berkas ini tidak ikut terbit: `vercel.json` hanya menyalin `app/dist`, `data-idx/json`, `data-idx/radar`, `arus-pasar/keluaran` — folder `docs/` tidak pernah sampai ke pengguna, jadi nama endpoint boleh ditulis di sini (aturan "endpoint tidak boleh tayang" berlaku untuk antarmuka, bukan dokumen internal).

Tanda di kolom "Diambil?": ✅ diambil · ❌ tidak diambil · ⚙️ turunan (dihitung dari yang diambil, dengan bukti angka) · ❓ belum diuji/belum dipastikan.

## Ringkasan

| Sumber | Jenis | Akses | Diambil / tersedia | Berkas lokal | Dipakai untuk | Diverifikasi |
|---|---|---|---|---|---|---|
| IDX `TradingSummary/GetStockSummary` | API tidak resmi (JSON situs idx.co.id) | User-Agent peramban + sesi; **IP datacenter diblokir** (GitHub Actions 403; dasbor SPLE pihak lain lewat Netlify Function juga 403 — PAPAN sendiri dihosting di **Vercel**, bukan Netlify), IP rumahan 200 | 6 ruas dari ±32 (aliran asing) + `ListedShares` (daftar emiten) | `data-idx/json/asing/<KODE>.json` (989), `daftar_emiten.json`, mentah `_arsip-mentah/asing/` (1.729 gz) | Stock Detail, Aliran Asing, Broker Summary (Flow/Nego/AsingEmiten), Grafik Emiten, `aliran_investor.json` | panen 18–21 Agu 2026; batas riwayat 2020-01-02 diuji 18 Agu |
| IDX statistik PDF harian / mingguan / bulanan (`Statistic/GetStatistic` + unduhan PDF) | dataset unduhan (PDF resmi) | rumahan; mingguan ikut `update.yml` | ruas yang diparse `parse_idx_pdf.py` / `parse_idx_weekly.py` / `parse_idx_monthly.py` | `index.json`, `ds_*.json` (146), `index_weekly.json`/`ws_*` (33), `index_monthly.json`/`ms_*` (11) | Beranda, Indeks Dunia, Top Stocks, Top Broker, Sektor & Indeks, Statistik Berkala, Radar, Bulletin | 21 Agu 2026 (harian), 14 Agu (mingguan), Jul 2026 (bulanan) |
| IDX `TradingSummary/GetBrokerSummary` | API tidak resmi | rumahan 200; parameter `code`/`stockCode` **diabaikan** → selalu level pasar | 88 broker/hari × 5 ruas | `data-idx/json/broker/` (756) | Broker Summary (brokerHarian), Top Broker | 22 Agu 2026 |
| IDX `ListedCompany/GetFinancialReport` + XLSX ber-XBRL | API + unduhan XLSX (~300 KB/emiten) | rumahan; UA peramban; tidak terenkripsi | 47 sheet tersedia; diambil ruas utama neraca/laba-rugi/arus kas + kolom pembanding + pengendali (sheet `1000000`); kuartal diskret diturunkan | `keuangan_idx/` (949), `pengendali.json`, mentah `_arsip-mentah/` | Stock Detail (PanelLaporanKeuangan, fundamentalGabungan), `valuasi_historis.json`, `lengkapi_fundamental.py` | 19 Agu 2026 (interim 2024 TW1/TW2), 2019–2025 |
| IDX `ListedCompany/GetCompanyProfiles` / `GetCompanyProfilesDetail` | API tidak resmi | rumahan; jeda 1,5 dtk (`idx_net.get`) | 962 emiten: alamat, BAE, industri, subindustri, email, situs, jenis efek | `profil/` (962), `emiten_sektor.json` | sektorIdx → Stock Detail, Kartu Analisa; **`profil/` belum dipakai halaman mana pun** | 22 Agu 2026 |
| IDX `StockData/GetSecuritiesStock` | API tidak resmi | rumahan 200 (132 KB) | dipakai `fetch_fundamental.py` untuk daftar saham — ruas lain ❓ belum diinventaris | via `daftar_emiten.json` | kamusEmiten | ❓ isi ruas belum dicatat |
| IDX berita & pengumuman (`NewsAnnouncement/GetNewsSearch`, `ListedCompany/GetAnnouncement`, `NewsAnnouncement/GetAllAnnouncement`) | API tidak resmi | rumahan (datacenter 403 → `panen-kabar-rumah.yml`) | judul, tautan, waktu | `kabar.json` (bagian IDX) | Beranda, Kabar Pasar; `GetAllAnnouncement` dipakai `fetch_investor_map.py` | 18 Agu 2026 21:56 WIB |
| Stockbit `exodus.stockbit.com/chartbit/<KODE>` | API tidak resmi, **token login akun** (`stockbit_token.py`) | token + refresh; 963/963 emiten | o/h/l/c/v sejak 2004 + `foreignbuy`/`foreignsell` (rupiah); **foreignbuy/sell belum dipakai halaman mana pun** | `ohlcv_stockbit/` (963) → digabung ke `ohlc/` | Broker Summary v2 (langsung); Grafik Emiten, Tanya PAPAN, Kartu Analisa, Screener, Watchlist, Seasonality Harian (lewat `ohlc/`) | bar terakhir 21 Agu 2026; panen penuh 23 Agu |
| Stockbit `exodus.stockbit.com/marketdetectors/<KODE>` | API tidak resmi, token | token; beban 12 varian × 1.309 hari × 961 emiten ≈ 31 hari paralel 12 | 12 varian (3 papan × ALL/FOREIGN × GROSS/NET); DOMESTIC ⚙️ turunan | `broker_harian/` (145.834 berkas, 22 emiten gelombang 1), `broker_tahunan/` | Broker Summary v2 | 23 Agu 2026 siang |
| Stockbit `exodus.stockbit.com/keystats/<KODE>` | API tidak resmi, token | token; 963/963 | ±94 rasio — dipanen semua | `keystats_stockbit/` | **Kuli Papan** (PBV Band, `kuliPapanData.ts:105`, sejak 23 Agu), **Stock Detail** (rasio tambahan, `rasioTambahanKeystats.ts:134`, sejak 24 Agu), **Berkas Emiten blok F** (94 rasio, `berkasRasio.ts:331`, sejak 29 Agu) | pembaca diverifikasi 30 Agu 2026 |
| Stockbit `exodus.stockbit.com/emitten/<KODE>` (profil & info) | API tidak resmi, token | token; 963/963 | profil: pemegang saham, anak usaha; info: keanggotaan indeks, notasi khusus, UMA | `profil_stockbit/`, `info_stockbit/` | Shareholders (Broker Summary v2) memakai `profil_stockbit/`; `info_stockbit/` dibaca **Neo Papan** (keanggotaan indeks, `neoPapanData.ts:194`, sejak 23 Agu) dan **Berkas Emiten blok G** (notasi khusus & UMA, `BerkasEmiten.tsx:145`, sejak 29 Agu) | pembaca diverifikasi 30 Agu 2026 |
| Stockbit Snips (`snips.stockbit.com` sitemap + `?format=json`) | situs (scrape) | bebas | judul, tautan, waktu | `snips.json` (238) | Beranda, Kabar Pasar | 14 Agu 2026 — langkah CI ditambahkan 18 Agu, **belum pernah jalan** |
| Stockbit endpoint lain (Top Broker pasar, laporan keuangan per periode, aksi korporasi, intraday, orderbook — paywall Pro, fundachart) | ❓ | ❓ parameter belum terpecahkan | ❓ belum diuji | — | — | catatan 23 Agu (`workflow-panen-rombak.md` §4) |
| Yahoo Finance `query1.finance.yahoo.com/v8/finance/chart/` | API tidak resmi | bebas, jeda sopan; **`range=max`+`interval=1d` diturunkan diam-diam ke bulanan** → wajib `period1`/`period2` | OHLC harian (**pengisi** `ohlc/` untuk tanggal yang TIDAK dimiliki Stockbit — sejak #161 A (9 Sep 2026) pemanennya MELEWATI tanggal bertanda `sb`, jadi ia tak lagi bisa menimpa sumber utama), IHSG 1990–1999, `^JKSE` cadangan statistik harian, penutupan bulanan seasonality | `ohlc/` (bagian Yahoo), `_arsip-mentah/ohlc-yahoo-sebelum-ganti-volume/`, `ihsg_harian.json` (cadangan), `seasonality/harga_bulanan.json` | Indeks Dunia, Seasonality, dan semua pemakai `ohlc/` | 20–21 Agu 2026 |
| Yahoo Finance lewat pustaka `yfinance` (`info` + laporan) | pustaka → API Yahoo | bebas; 646 emiten punya laporan | 15 ruas fundamental + rasio turunan (PER, PBV, ROE, Altman Z, F-Score, beta, target analis, median sektor); laporan tahunan/kuartalan | `fundamental/` (965), `keuangan/` (646) | Stock Detail, Sektor & Indeks, Aliran Asing, Watchlist, Kalkulator, Screener, PanelLaporanKeuangan | 17–18 Agu 2026; `update-fundamental.yml` akhir bulan |
| KSEI Balancepos (`web.ksei.co.id/Download/BalanceposEfek<YYYYMMDD>.zip`) | dataset unduhan bulanan, pipe-delimited | bebas (diuji rumahan) | lokal & asing × 9 tipe investor, Jan 2020 → Jul 2026 (79 bulan) | `kepemilikan/` (1.035 emiten) | Shareholders (Broker Summary v2) via `brokerProfilKsei.ts:27` — **`status-panen.md` masih menulis "belum dipakai halaman mana pun": basi** | 23 Agu 2026 |
| KSEI holding composition (`web.ksei.co.id/archive_download/holding_composition/`) | dataset unduhan | bebas | komposisi kepemilikan per emiten | `investor_map.json`, `investor_map.meta.json` | Peta Investor, graphRender, seasonality_bakrie | tak diperbarui rutin |
| IPOT News (`indopremier.com/ipotnews/…`, ajax `ajax_generalNewsPagesMore.php`) | situs (scrape) | bebas; endpoint mengabaikan parameter `halaman` (berhenti kalau halaman kembar persis) | berita saham + arsip | `kabar.json` (bagian IPOT), `ipot_arsip.json` | Kabar Pasar, Beranda | 20 Agu 2026 08:26 WIB |
| Kontan RSS (`investasi.kontan.co.id/rss`) | RSS | lewat runner rumahan | judul, tautan | `kabar.json` | Kabar Pasar | 18 Agu 2026 |
| Google News RSS (`news.google.com/rss/search`, 3 kueri) | RSS publik tanpa kunci | **belum terbukti tembus dari IP datacenter GitHub** | judul, tautan, waktu | `kabar.json` | Kabar Pasar | 20 Agu 2026 08:41 WIB |
| indexalpha (`api.indexalpha.id`, `INDEXALPHA_TOKEN`) | API pihak ketiga, token dari dasbor | ❓ | opsi `--sumber indexalpha` di `panen_broker_emiten.py` — ❓ apakah pernah dipakai nyata | — | ❓ | ❓ belum dipastikan |
| Setoran kontributor (tangkapan layar broker per emiten) + Supabase | unggahan manusia + basis data eksternal | akun admin | gambar + hasil kurasi admin | Supabase (`supabaseSetoran.ts`), `arus-pasar/keluaran/` | Deep Dive, Bulletin, Kartu Analisa (broker per emiten setoran), Admin Kurasi | berjalan |
| Radar (unggahan admin `r_YYMMDD.json`) | unggahan manusia | admin | — | `data-idx/radar/` | Radar Watchlist | berjalan |

Referensi desain (DESIGN.md, situs acuan) tidak ditelusuri dalam audit ini — fokusnya data. Kalau ada, tambahkan sebagai section sendiri.

## Peta halaman → sumber

Satu baris per halaman di `app/src/lib/dasbor/menu.ts` + komponen data di Beranda. "Berkas" = yang benar-benar dibaca kode (`app/src/views/**`, `app/src/lib/**`, grep `data-idx/` 23 Agu 2026). **Jahitan** = deret yang digabung dari lebih dari satu sumber, atau ruas yang ditimpa dari sumber lain — status keputusannya ada di bagian "Jahitan".

| Halaman / fitur | Berkas data yang dibaca | Sumber asal | Jahitan? | Diverifikasi |
|---|---|---|---|---|
| Beranda `/` | `index.json` + `ds_*` (dataHarian), `ihsg_ohlc_ringkas.json` (ihsgOhlc), `kabar.json`, `snips.json`, `arus-pasar/keluaran/index.json` (bulletin) | IDX PDF harian; **IHSG jahitan Yahoo+Stockbit**; IDX berita/pengumuman + IPOT + Kontan + Google News; Stockbit Snips; setoran kontributor | **ya** (grafik IHSG) | 23 Agu 2026 |
| Tanya PAPAN (komponen Beranda, `TanyaPapan.tsx`, `tanyaPapan.ts:35`) | `ohlc/<KODE>.json` | **jahitan Stockbit chartbit + Yahoo** | **ya** | 23 Agu 2026 |
| Panel Aliran Asing (Beranda/Stock Detail, `PanelAliranAsing.tsx:13`) | `asing/<KODE>.json` (lembar) + `ohlcv_stockbit/<KODE>.json` (rupiah, lewat `ohlcvKaya.ts`/`aliranAsingRupiah.ts`) | lembar: IDX GetStockSummary (2020→); rupiah: Stockbit chartbit (2004→) | **ya** (rupiah pra-2020, cuma Stockbit — ditandai jahitan di grafik & teks) | 24 Agu 2026 |
| Panel Diary (Beranda, `PanelDiary.tsx:91`) | `ihsg_harian.json` | IDX PDF harian, **cadangan sementara Yahoo `^JKSE`** bila PDF belum terbit (ditimpa PDF saat terbit) | sementara | 23 Agu 2026 |
| Grup Konglomerat (Beranda, `GrupKonglomerat.tsx:42`) | `grup_konglomerat.json` | ⚙️ turunan `petakan_grup.py` dari profil/pengendali IDX + KSEI | turunan | 23 Agu 2026 |
| Indeks Dunia `/indeks` | `index.json` (dataHarian), `ohlc/IHSG.json` (riwayat IHSG panjang sejak #203 A, J19), `ihsg_ohlc_ringkas.json` | IDX PDF harian; **IHSG: Stockbit utama, Yahoo hanya untuk tanggal yang tak dimilikinya (praktis sebelum Juli 1997)** | **ya — kartu IHSG menyebut bagian cadangan beserta tanggalnya (`CatatanSumberBar`)** | 9 Sep 2026 |
| Sektor & Indeks `/sector` | `index.json`/`ds_*`, `fundamental/` (stockDetailData), `emiten_sektor.json` | IDX PDF; **fundamental campuran yfinance + IDX** (lihat Jahitan); IDX profil | **ya** (fundamental) | 23 Agu 2026 |
| Top Stocks `/stocks` | `index.json`/`ds_*` | IDX PDF harian | tidak | 23 Agu 2026 |
| Statistik Berkala `/statistik` | `index_weekly.json`, `index_monthly.json`, `ws_*`, `ms_*` | IDX PDF mingguan/bulanan | tidak | 23 Agu 2026 |
| Top Broker `/broker` | **utama sejak 7 Sep 2026: `broker/bs_*.json`** (mode hari lewat `brokerHarian.ts:peringkatBroker`, mode rentang lewat `broker_rentang/<preset>.json`); `ds_*` (dataHarian) tinggal **cadangan bertanda** untuk tanggal yang `bs_` -nya belum terpanen | rekap broker resmi bursa (seluruh papan) — cadangan: statistik PDF harian (papan reguler) | tidak (satu sumber; cadangan dipakai utuh, tak dijahit) | 7 Sep 2026 |
| Stock Detail `/stock-detail` | `fundamental/<KODE>.json` + `fundamental/index.json`, `keuangan/<KODE>.json`, `keuangan_idx/<KODE>.json`, `asing/<KODE>.json`, `pengendali.json`, `emiten_sektor.json`, `valuasi_historis.json`, **+ 24 Agu 2026: `keystats_stockbit/<KODE>.json`, `profil_stockbit/<KODE>.json`** (`rasioTambahanKeystats.ts`) | **fundamental: yfinance + `ListedShares` IDX + tambalan dari XBRL IDX**; `keuangan`: yfinance; `keuangan_idx`: IDX XBRL; asing: IDX; pengendali: IDX XBRL sheet 1000000; valuasi: ⚙️ turunan keuangan_idx + `ohlc/`; **keystats/profil: Stockbit, murni TAMBAHAN — rasio bank/multifinance + peringkat peer + profil naratif, tak menimpa ruas fundamental lama mana pun** | **ya** (fundamental lama, lihat Jahitan) — `fundamentalGabungan.ts:198-199` menggabung `keuangan_idx` + `keuangan` saat dibaca; `fundamental/` campuran 3 sumber per ruas. **Tidak** untuk tambahan keystats/profil — berdiri sendiri, tak dijahit ke ruas lain | 24 Agu 2026 |
| Grafik Emiten `/grafik` (`GrafikEmiten.tsx:774,794,1693`) | `ohlc/<KODE>.json`, `asing/<KODE>.json` | **jahitan Stockbit + Yahoo**; IDX | **ya** | 23 Agu 2026 |
| Chart `/chart` (`ChartIndeks.tsx`) | ❓ tidak ada jalur `data-idx/` langsung di berkasnya | ❓ belum ditelusuri (kemungkinan widget/komponen lain) | ❓ | belum |
| Peta Investor `/peta-investor` | `investor_map.json`, `investor_map.meta.json` | KSEI holding composition | tidak | 23 Agu 2026 |
| Broker Summary `/broker-summary` | `broker/index.json` + `broker/<tgl>.json` (brokerHarian), `asing/<KODE>.json` + `ohlcv_stockbit/<KODE>.json` (AsingEmiten tab Flow & Nego, lembar + rupiah), `aliran_investor.json` | IDX GetBrokerSummary (+PDF); IDX GetStockSummary; Stockbit chartbit (rupiah); ⚙️ turunan `bangun_aliran_investor.py` dari asing | **ya** (rupiah AsingEmiten, pra-2020) | 24 Agu 2026 |
| Harian Papan `/harian-papan` | `harian_papan/index.json` + `harian_papan/<tgl>.json` (turunan) · penanda kebasian membaca `index.json` (statistik harian) | ⚙️ turunan `bangun-harian-papan.mjs` dari `ohlcv_stockbit/` (Stockbit chartbit) + `profil/` (IDX) + `daftar_emiten.json` (IDX) + `emiten_sektor.json` (IDX); **tambalan hari terakhir dari `_arsip-mentah/asing/` (IDX GetStockSummary)** | **ya** — tambalan ujung, ditandai di layar; rincian di bagian "Harian Papan" | 29 Agu 2026 |
| Aliran Asing `/aliran-asing` | `asing/<KODE>.json`, `fundamental/`, `screener.json` | IDX GetStockSummary; fundamental campuran; ⚙️ screener turunan | **ya** (lewat fundamental) | 23 Agu 2026 |
| Broker Summary v2 `/broker-summary-v2` (Overview, Inventory, FlowNetGross, Nego, TimelineForeign, VsIhsg, Shareholders) | `ohlcv_stockbit/<KODE>.json` (`brokerEmitenV2.ts:6,50`), `broker_tahunan/` (`:147`), `broker/`, `kepemilikan/<KODE>.json` (`brokerProfilKsei.ts:27`), `profil_stockbit/<KODE>.json` (`:136`) | Stockbit chartbit **murni** (bukan `ohlc/`); ⚙️ `bangun_broker_tahunan.py` dari Stockbit marketdetectors; IDX GetBrokerSummary; KSEI Balancepos; Stockbit profil | tidak — satu-satunya halaman harga yang memakai Stockbit tanpa jahitan Yahoo | 23 Agu 2026 |
| Seasonality `/seasonality` (+ Harian, Komparasi) | `seasonality/harga_bulanan.json`, `ohlc/<KODE>.json` (SeasonalityHarian) | Yahoo bulanan (**bukan sejak IPO** — titik tertua Agu 2000); IDX PDF; **`ohlc/` jahitan** | **ya** (Harian) | 23 Agu 2026 |
| Radar Watchlist `/radar` | `data-idx/radar/*.json`, `index.json` | unggahan admin; IDX PDF | tidak | 23 Agu 2026 |
| Watchlist `/watchlist` | `ohlc/<KODE>.json`, `fundamental/`, `harga_terakhir.json`, `daftar_emiten.json` | **`ohlc/` jahitan**; fundamental campuran; `harga_terakhir` ⚙️ (produsen: dirujuk `petakan_grup.py` — ❓ penulis aslinya belum ditelusuri) | **ya** | 23 Agu 2026 |
| Kalkulator `/kalkulator` (AvgDown, Pemulihan, PosisiBar, …) | `harga_terakhir.json`, `fundamental/` | ⚙️ turunan; fundamental campuran | **ya** (lewat fundamental) | 23 Agu 2026 |
| Kartu Analisa `/kartu` | `kartu/<KODE>.json`, `kartu/index.json`, `kartu/ringkas.json`, `kartu/arsip/`, `seasonality/`, `emiten_sektor.json`, `ihsg_harian.json` | ⚙️ `scripts/riset/kartu_analisa.py` dari `ohlc/` (**jahitan**) + asing + seasonality; IDX profil; IDX PDF | **ya** (lewat `ohlc/`) | 23 Agu 2026 |
| Winrate PAPAN `/winrate` *(baru 8 Sep 2026, #91)* | `winrate/<KODE>.json` (956 emiten), `winrate/index.json`; pencarian dari `stock_index` | ⚙️ `scripts/riset/winrate_emiten.py` — mengimpor aturan `scripts/riset/rencana_saham.py` (tidak menyalin) dan membaca `ohlc/` (**jahitan**, deret yang sama dengan Kartu Analisa), `ohlcv_stockbit/` (`foreignbuy`/`foreignsell` untuk arus asing 5 hari), `rencana_saham.json` (blok rencana berjalan); nol jaringan | **ya** (lewat `ohlc/`) | 8 Sep 2026 |
| Screener `/screener` (tab Tabel, Preset Whale, **Riwayat & Win Rate** — B45, 28 Agu 2026) | `screener.json`, `pola_screener.json`, `kandidat_deepdive.json`, `kartu/ringkas.json` (tab Preset Whale, lewat `keBarisPreset`); **tab Riwayat & Win Rate** (sejak 5 Sep 2026): `nilai_jejak.json` (vonis + ketiga definisi, `nilaiJejak.ts`) + `rekomendasi/<tgl>.json` hanya untuk keterangan sinyal (skor, target, batas rugi) — vonis TIDAK dihitung di peramban lagi; `penilaian/<tgl>.json` (+ `.koreksi.json`) catatan tersegelnya | ⚙️ `app/scripts/bangun-screener.mjs` & `pola-screener.ts` dari `ohlc/` (**jahitan**) + fundamental; **ruas `sektor` sejak 27 Agu 2026 dari `emiten_sektor.json` (IDX-IC resmi, 962/962, keputusan Johan)** — GICS Yahoo di fundamental jadi cadangan, tak dipakai kolom ini; `kandidat_deepdive.json` ❓ produsen belum ditemukan di `scripts/` maupun `app/scripts/`; **`rekomendasi/` ⚙️ turunan `scripts/riset/rekap_preset.py`** dari `kartu/arsip/<tgl>.json` (ruas preset, sudah `ohlc/`-jahitan lewat `kartu_analisa.py`) + `ohlc/<KODE>.json` (low harian, TP/SL fallback ATR) — nol jaringan, ditulis sekali per tanggal, tidak pernah ditimpa | **ya** (lewat `ohlc/`; ruas preset diport manual Python↔TypeScript, lihat `PRESET_DEFS` vs `presetScreener.ts`) | 28 Agu 2026 |

### Divergensi klasifikasi — 8 emiten yang DUA sumber resmi IDX-nya bertentangan (27 Agu 2026)

Uji silang API profil (`GetCompanyProfiles`, **sumber yang PAPAN pakai**) lawan XBRL laporan emiten sendiri (sheet 1000000, 867 berkas TW3-2025): 3.440/3.468 pasang nilai identik; **8 emiten berbeda nyata** — GIAA (XBRL: Mutual Fund ?! vs API: Airlines), TIRT (Logistics vs Timber), CDIA (Construction Machinery vs Electric Utilities), MGNA (Investment Companies vs Hotels), HERO (Specialty Stores vs Supermarkets — HERO mungkin justru XBRL-nya yang lebih mutakhir, Guardian/IKEA), COCO/LMPI/PBRX (beda tingkat sektor saja). **Keputusan: API profil tetap sumber produksi; XBRL = alat uji silang** (aturan 3b — tidak menjahit/memilih per-emiten tanpa Johan). Kedelapannya dilaporkan ke Johan lewat pengawas. Ejaan kanonis EN dikunci uji `sektorIdx.test.ts` (Properties JAMAK, Logistic TUNGGAL).

| Berkas Emiten `/berkas-emiten` (blok A–G; `/bedah-emiten` ⟶ redirect ke sini) | blok A–D: `ohlcv_stockbit/<KODE>.json` (`candleStockbit.ts:18`), `broker_tahunan/` (`brokerTahunanData.ts:38,55`), `kartu/`, `asing/<KODE>.json`; **blok E**: `bt/`, `rekomendasi/`, `prob/<KODE>.json` + `prob/index.json` (`berkasRekam.ts:125,163,249`); **blok F**: `keystats_stockbit/<KODE>.json` (`berkasRasio.ts:331`) + `fundamental/<KODE>.json` sebagai **cadangan tiga ruas** (`BerkasEmiten.tsx:179`); **blok G**: `info_stockbit/<KODE>.json` (`BerkasEmiten.tsx:145`) | Stockbit chartbit (harga apa adanya, bukan `ohlc/`); ⚙️ `bangun_broker_tahunan.py` dari Stockbit marketdetectors; ⚙️ `kartu_analisa.py`; IDX GetStockSummary (asing); ⚙️ `bangun_prob.py` (mesin `arus-pasar/prob.py`); Stockbit keystats & info; Yahoo lewat `fundamental/` | **ya, tapi hanya blok F dan ditandai per angka** — tiga ruas rasio boleh diisi dari cadangan Yahoo bila keystats kosong (J15). Blok A–D, E, G **tidak** dijahit | 30 Agu 2026 |
| Whales Papan `/whales-papan` | `broker_tahunan/` (`brokerTahunanData.ts`), `ohlcv_stockbit/` (`candleStockbit.ts`), **`/api/live-harga` bar hari berjalan selama bursa buka (`hargaLive.ts`, `gabungBarBerjalan`; tidak ditulis ke arsip, 8 Sep 2026)**, `kartu/ringkas.json` (`kartuRingkas.ts`), `intraday_1h/` (`intradayWhales.ts:6,127`) | ⚙️ `bangun_broker_tahunan.py` dari Stockbit marketdetectors **6 varian**; Stockbit chartbit; ⚙️ kartu; Stockbit intraday 1 jam | tidak — harga & volume dua-duanya dari Stockbit, satu konvensi | 30 Agu 2026 |
| Trader Papan `/trader-papan` | `broker_tahunan/`, `ohlcv_stockbit/` lewat `stockDetailData`/`brokerTahunanData` | ⚙️ `bangun_broker_tahunan.py` (Stockbit marketdetectors); Stockbit chartbit | tidak | 30 Agu 2026 |
| Jago Papan `/jago-papan` | `jago_papan/terbaru.json` (`jagoPapan.ts:14,304`) | ⚙️ turunan pembangun Jago Papan dari arsip broker + OHLCV Stockbit | tidak (turunan satu sumber) | 30 Agu 2026 |
| Kuli Papan `/kuli-papan` (Dev) | `bidoffer/` (`kuliPapanData.ts:52`), `broker_harian/` (`:67`), `keystats_stockbit/` (`:105`), `valuasi_historis.json` (`:106`) | IDX GetStockSummary (bid/offer penutupan); Stockbit marketdetectors; Stockbit keystats; ⚙️ `hitung_valuasi_historis.py` dari XBRL IDX × `ohlc/` × `ListedShares` | **ya** (lewat `valuasi_historis` yang berjangkar `ohlc/`) | 30 Agu 2026 |
| Neo Papan `/neo-papan` (Dev) | `ohlcv_stockbit/` (`neoPapanData.ts:38`), `broker_harian/` (`:72`), `daftar_emiten.json` (`:94`), `kepemilikan/<KODE>.json` (`:188`), `info_stockbit/` (`:194`) | Stockbit chartbit; Stockbit marketdetectors; IDX; KSEI Balancepos; Stockbit info (keanggotaan indeks) | tidak | 30 Agu 2026 |
| Analisa IPO `/ipo` | `ipo.json` (`IpoAnalysis.tsx:40`) | ⚙️ pemanen IPO dari IDX | tidak | 30 Agu 2026 |
| Kabar Pasar `/kabar` | `kabar.json`, `snips.json`, `ipot_arsip.json` | IDX berita/pengumuman + IPOT + Kontan + Google News (dedup 2 lapis); Stockbit Snips; IPOT arsip | tidak (sumber berdampingan, tidak ditimpa) | 23 Agu 2026 |
| Bulletin Arus Pasar `/bulletin` | `arus-pasar/keluaran/index.json` + edisi, `index.json` | setoran kontributor + `arus-pasar/build.py`; IDX PDF | tidak | 23 Agu 2026 |
| Deep Dive (bagian Bulletin/Kartu) | setoran broker per emiten (Supabase), `kartu/` | kontributor + kurasi admin; ⚙️ kartu | lewat kartu | 23 Agu 2026 |
| Metodologi `/metodologi`, Kritik & Saran `/feedback`, Forum | tidak membaca `data-idx/` (Forum/Feedback → Supabase) | Supabase (konten pengguna) | tidak | 23 Agu 2026 |
| Admin: Unggah Harian, Radar Unggah, Kurasi Setoran, Bedah Unggah, Rak Terbitan | unggahan manusia → `data-idx/radar/`, Supabase, `arus-pasar/keluaran/` | manusia | tidak | 23 Agu 2026 |

Tiga hal yang terlihat dari peta ini dan belum pernah tertulis di satu tempat: (1) **hampir semua halaman harga emiten memakai `ohlc/` yang adalah jahitan**, kecuali Broker Summary v2 yang membaca Stockbit murni; (2) **`fundamental/` adalah campuran tiga sumber per ruas** dan halaman Stock Detail menggabungkannya lagi dengan `keuangan` yfinance saat dibaca; (3) dua dataset dipanen penuh dan sejak 24 Agu 2026 SUDAH dibaca (`keystats_stockbit/` → Stock Detail via `rasioTambahanKeystats.ts`, dan bagian shareholder/subsidiary/direksi `profil_stockbit/` → Broker Summary v2 Shareholders via `brokerProfilKsei.ts`; bagian alamat/latar belakang/sekretaris/IPO `profil_stockbit/` → Stock Detail juga via `rasioTambahanKeystats.ts`); `info_stockbit/` dan `profil/` IDX masih menganggur; `foreignbuy`/`foreignsell` rupiah chartbit yang sudah ada di berkas tapi belum dipakai, sementara halaman masih menampilkan taksiran rupiah yang meleset 1,33×.

## Jahitan yang ada sekarang — semuanya perlu keputusan ulang Johan

### Tabel jahitan TERUKUR — 5 September 2026 (permintaan Johan: *"nanti buatkan tabel apa saja data yang di jahit yaaaa"*)

Tabel J1–J15 di bawah mencatat **keputusan** tiap jahitan. Tabel ini mencatat **kenyataannya**: berapa yang benar-benar terjahit hari ini, diukur dari berkasnya sendiri — bukan dari ingatan dan bukan dari niat skripnya. Bisa diukur karena tiap berkas harga sekarang membawa penanda sumber per bar (`sumber_bar`), keputusan Johan 5 Sep 2026.

Cara mengulang pengukurannya: baca `sumber_bar` tiap berkas di `ohlc/`, hitung bar yang jatuh di blok berkode `yh`.

**Ringkas: 2.034 dari 3.015.102 bar (0,07%) berasal dari cadangan, tersebar di 6 dari 963 emiten.** Sisanya — 99,93% — dari sumber utama.

| Data | Sumber utama | Cadangan | Terjahit berapa | Rentang | Ditandai di layar |
|---|---|---|---|---|---|
| Harga & volume harian per emiten (`ohlc/`) | Stockbit | Yahoo Finance | 223 bar di 5 emiten | 2016-08-10 s.d. 2020-05-19 | ya — catatan menyebut tanggalnya |
| Harga & volume harian IHSG | Stockbit (1997→) | Yahoo Finance (1990–1997 + hari yang hilang) | 1.811 bar dari 8.870 (20,4%) | 1990-04-06 s.d. 2017-12-01, 13 blok | ya — catatan menyebut tanggalnya |
| Aliran asing rupiah | Stockbit | — (IDX lembar = pembanding, bukan tambalan) | pra-2020 ditandai jahitan | 2004→ | ya (J8) |
| Jumlah saham beredar di `fundamental/` | Yahoo (908 emiten) | Bursa, dipakai saat Yahoo ketinggalan aksi korporasi (50 emiten) | 50 dari 958 emiten | — | ruas `shares_sumber` di berkas |
| Rasio kosong Berkas Emiten blok F | Stockbit keystats | Yahoo, hanya 3 ruas, hanya yang kosong | saat dibaca, tak menimpa | — | ya — per angka (J15) |
| Lima rasio Stock Detail (P/BV, P/S, Asset Turnover, Div Yield, Altman Z) | Stockbit keystats (sejak 8 Sep 2026) | Yahoo, hanya kalau keystats kosong | 70 sel dari 4.835 (1,4%) | — | ya — per angka, lencana `c` (J16) |
| Statistik harian IHSG (`ihsg_harian`) | PDF resmi bursa | Yahoo, sementara, sampai PDF terbit | 0 hari sementara saat ini | — | perlu dicek (J6) |

Rincian per emiten yang terjahit di `ohlc/`:

| Emiten | Bar dari cadangan | Dari total | Rentang | Blok |
|---|---:|---:|---|---:|
| IHSG | 1.811 | 8.870 | 1990-04-06 s.d. 2017-12-01 | 13 |
| GOLD | 202 | 3.331 | 2016-08-15 s.d. 2017-08-04 | 22 |
| INCF | 18 | 2.427 | 2016-08-10 s.d. 2016-09-05 | 1 |
| FILM | 1 | 1.948 | 2018-08-07 | 1 |
| POLA | 1 | 1.878 | 2018-11-16 | 1 |
| RIGS | 1 | 5.492 | 2020-05-19 | 1 |

Yang **tidak** terjahit walau namanya terdengar begitu, dan itu perlu disebut supaya tak dikira jahitan:

- **Laporan keuangan** — `keuangan/` (agregator) dan `keuangan_idx/` (resmi bursa) berkunci periode sama tapi menghitung rentang berbeda: yang satu kuartal diskret, yang lain interim kumulatif. Terukur berbeda ~2× pada ruas arus (pendapatan, laba). **Sengaja belum disambung**; menyambungnya dengan aturan "yang tidak kosong menang" memberi angka hampir dua kali lipat tanpa satu pun galat.
- **Ruas fundamental yang dihitung** — `eps` kosong yang diisi dari laba ÷ jumlah saham di berkas yang sama itu **perhitungan**, bukan jahitan: pembilang dan penyebutnya sudah ada di situ.
- **Volume reguler + non-reguler** — penjumlahan dua papan dari **satu** sumber, bukan dua sumber.

Dua skrip penjahit lama sudah **tidak dipakai** dan tak terpanggil di rantai panen mana pun: `ganti_volume_ohlc.py` (J3) dan `jahit_riwayat_yahoo.py` — terukur 0 berkas membawa ruas `jahitan` yang ditulis skrip kedua. Keduanya tergantikan penggabung tunggal. Dibiarkan ada sebagai riwayat, bukan sebagai jalur aktif.


Johan 23 Agu 2026: *"data yang sempurna pasti itu yang digunakan bukan data jahit menjahit yang belum tentu uji nya betul"*. Aturan lama proyek (`sumber-data-harga.md`): *"mencampur dua sumber tanpa memberitahu adalah cara paling halus kehilangan kepercayaan"*. Daftar ini tidak menyatakan jahitan mana yang salah — ia menyatakan **siapa yang memutuskan dan apa buktinya**, supaya Johan bisa memutuskan ulang dengan dasar yang sama.

| # | Jahitan | Cara | Bukti/uji yang ada | Siapa memutuskan | Status |
|---|---|---|---|---|---|
| J1 | `ohlc/<KODE>.json` = Stockbit chartbit ∪ Yahoo per tanggal | `gabung_ohlc_stockbit.py`: tanggal ada di Stockbit → Stockbit (o/h/l/c/v); tanggal hanya di Yahoo → Yahoo apa adanya | harga Yahoo vs Stockbit terukur 0,00% beda; volume Yahoo 2,66% bar salah vs Stockbit = IDX 100,00%; 30.245 bar hanya-Yahoo "diselamatkan"; satuan volume emiten sama (rasio median 1,0000 atas 345.454 bar) | **tafsir agen** atas kutipan Johan di docstring skrip — *"kalau mau saya yang lengkap saja dari sumber yang lengkap juga"* — yang bisa dibaca sebagai "pakai satu sumber yang lengkap", bukan "gabungkan" | **DIPUTUSKAN 5 Sep 2026** — Johan: *"pakai penanda sumber per bar, riwayat lama jangan dipotong"*. Union DIPERTAHANKAN; tiap berkas kini membawa ruas `sumber_bar` berisi rentang beruntun `[dari, sampai, kode]` (`sb` = Stockbit, `yh` = Yahoo), ditulis `gabung_ohlc_stockbit.py` — penulis union satu-satunya — dan diturunkan dari keputusan penggabungan yang sama, bukan ditebak ulang. Bentuk `d` (6 elemen/bar) TIDAK berubah supaya 7 pembaca frontend & skrip turunan tak perlu disunting. Rentang dipilih karena terukur paling kecil: **37x** lebih kecil daripada satu huruf per bar, **8x** daripada daftar indeks (6 emiten, 38.143 bar: 1.029 vs 38.155 vs 7.956 bita). Antarmuka: komponen bersama `CatatanSumberBar` menyebut bagian cadangan beserta tanggalnya, dan DIAM kalau seluruh rentang dari sumber utama. Terukur 5 Sep 2026: hanya **6 dari 963 emiten** punya bar cadangan, **2.034 dari 3.015.102 bar (0,1%)**, rentang 1990-04-06 s.d. 2020-05-19 — hampir seluruhnya riwayat IHSG 1990-2017. |
| J2 | IHSG `ihsg_ohlc_ringkas.json` / `ihsg_harian` = Yahoo 1990–1999 + Stockbit 2000→ | `jahit_ihsg.py` (commit `d217d247`); Yahoo melapor volume dalam **lot**, Stockbit **lembar** (rasio median tepat 100,00) → disamakan | 8.861 bar; volume 0 tinggal 1.261 (semua pra-2000) | agen, dilaporkan ke Johan | **DIPUTUSKAN 5 Sep 2026** bersama J1 — Johan: *"pakai penanda sumber per bar, riwayat lama jangan dipotong"*. Jawabannya "tampilkan dengan penanda", bukan "potong di 2000". `jahit_ihsg.py` kini memakai fungsi penanda yang sama dengan penggabung emiten biasa (`rentang_sumber`, satu rumah, bukan salinan kedua) dan menulis `sumber_bar` ke berkas IHSG. Terukur sesudahnya: 8.870 bar, **1.811 dari cadangan (20,4%)** tersebar di **13 blok** — jadi jahitannya bukan satu potongan pra-2000 seperti dikira, melainkan berselang sampai 2017-12-01. Angka itu sendiri alasan penanda per bar dipilih: penanda "per periode" akan salah untuk 12 blok dari 13. **DIPERTEGAS 9 Sep 2026 (#161 A, keputusan Johan "161 A").** Union-nya tak berubah; yang berubah ATURAN PENULISNYA. Sampai hari itu `panen_ohlc.py` mode harian menarik Yahoo `range=5d` dan menandai tiap tanggal yang ditulisnya `yh` — menimpa tanggal yang sumber utamanya sudah ada. Terukur dari riwayat commit `ohlc/BBCA.json`: 8 Sep 00:27 CI mengubah 1–7 Sep dari `sb` jadi `yh`, diperbaiki tangan 15:17, lalu 8 Sep 23:09 CI mengubahnya lagi untuk 2–8 Sep. Rancangannya mengandaikan penggabung jalan sesudahnya ("Penggabung akan memperhalusnya lagi"), tetapi penggabung TIDAK ada di CI — panen sumber utama hanya lokal — sehingga cadangan menjadi jawaban akhir. Kerusakan angkanya kecil dan disebut apa adanya: harga tutup 2–8 Sep beda **0,00% di seluruh 15 baris** sampel (BBCA/BBRI/BUMI), volume **sama persis di 12 dari 15**, hanya hari TERTUA di jendela yang meleset (Yahoo 4–7% lebih rendah). Yang rusak terutama PELABELANNYA. Sekarang kedua pemanen memakai satu penolong bersama `scripts/penanda_sumber.py`: Yahoo hanya mengisi tanggal yang belum bertanda `sb`, dan penggabung tetap menaikkan Stockbit saat ia datang. **DIPERTEGAS 9 Sep 2026 (#134 D pilihan A, keputusan Johan: `"saya ikuti rekomendasimu dan kerjakan sampai tuntas"`).** Sampai hari itu berkas ini punya DUA penulis yang tak bisa diurutkan: penjahit dijalankan panen lokal, pemanen Yahoo dijalankan CI di awan — dan pemanen menimpa apa pun di tanggal yang ditariknya, termasuk bar yang baru saja ditulis sumber utama. Terukur pada satu jalan: empat bar berganti penanda `sb` menjadi `yh` dan volumenya bergeser 5%, tanpa satu pun galat. Sekarang `panen_ihsg.py` MELEWATI tanggal yang penandanya bukan `yh` (`milik_sumber_utama()`, berswauji): Stockbit utama, Yahoo hanya mengisi tanggal yang tak dimilikinya — praktis sebelum Juli 1997, ditambah hari berjalan yang panen utamanya belum tiba dan akan dinaikkan penjahit. Ikutannya: `ihsg_harian.json` kini ikut membawa `sumber_bar`, dan kartu IHSG di Indeks Dunia merender `CatatanSumberBar` untuk rentang 5 tahun ke atas — sebelumnya bagian cadangan di grafik itu tampil sama meyakinkannya dengan sisanya. |
| J3 | Volume `ohlc/` Yahoo ditimpa Stockbit (langkah sebelum J1) | `ganti_volume_ohlc.py` | Yahoo 2,66% bar bervolume salah; cadangan asli di `_arsip-mentah/ohlc-yahoo-sebelum-ganti-volume/` | agen (23 Agu) | sudah tercakup J1 — dan skripnya kini **mati**: terukur 5 Sep 2026 tak terpanggil di satu pun rantai panen. Sama untuk `jahit_riwayat_yahoo.py` (0 berkas membawa ruas `jahitan` yang ia tulis). Dibiarkan sebagai riwayat, bukan jalur aktif. |
| J4 | `fundamental/<KODE>.json` = yfinance `info` + `ListedShares` IDX + tambalan ruas kosong dari `keuangan_idx` (mis. `eps` = net income ÷ shares) | `fetch_fundamental.py` → `sinkron_emiten.py` → `lengkapi_fundamental.py` → `segarkan_harga_fundamental.py` (urutan wajib: penambal SESUDAH pemanen, karena pemanen menulis ulang dari nol) | 154 emiten `eps` kosong ditambal dari pembilang/penyebut yang ada | agen (17–18 Agu) | **perlu keputusan**: sumber fundamental resmi PAPAN = yfinance / IDX XBRL / Stockbit keystats (±94 rasio, sudah dipanen, belum dipakai)? Johan: *"dulu dapat data fundamental dari yahoo finance, sekarang pakai API Stockbit, tapi dia bingung dan diam2 memutuskan sendiri, jahit sendiri"* — tabel pembanding tiga sumber (sampel emiten × rasio × nilai) belum pernah dibuat |
| J15 (pasangan J4 — sengaja bersebelahan) | Rasio kosong di **Berkas Emiten blok F** ditambal dari `fundamental/` (Yahoo) untuk **tiga** ruas saja: `Current Book Value Per Share` ← `bv`, `Dividend (TTM)` ← `dividend_ttm`, `Dividend` ← `dividend` (`app/src/lib/dasbor/berkasRasio.ts`, konstanta `TAMBALAN`) | tambalan terjadi **saat dibaca**, bukan di berkas — sumber utama (keystats) selalu menang, cadangan hanya mengisi yang kosong dan **tak pernah menimpa** | tabel pembanding ada di §"Tabel pembanding — fundamental lama vs keystats"; hanya ruas yang terukur setara yang masuk daftar. Angka bertanda sumbernya di layar (`NAMA_CADANGAN` = "Yahoo Finance"; berganti jadi `NAMA_CADANGAN_TURUNAN` = "dihitung dari laporan keuangan" bila arsip menandai ruas itu `asal_turunan`) | agen (29 Agu), tabel pembanding sudah ada sebelum dipasang | **beda sifat dari J4 dan itu yang penting**: J4 **menghitung** ruas kosong dari pembilang & penyebut di berkas yang sama (bukti angka, bukan jahitan); J15 **menyalin** dari sumber lain (jahitan sungguhan, karena itu ditandai per angka di antarmuka). Dua penambal fundamental yang mudah tertukar kalau hanya namanya yang dibaca |
| J5 | Stock Detail menggabung `keuangan_idx` (IDX XBRL) + `keuangan` (yfinance) saat dibaca | `app/src/lib/dasbor/fundamentalGabungan.ts:198-199` | tidak ada tabel pembanding yang tercatat | agen | **perlu keputusan** — bagian dari J4 |
| J6 | `ihsg_harian.json`: cadangan Yahoo `^JKSE` sementara bila PDF IDX belum terbit, ditimpa saat PDF terbit | `panen_ihsg.py` | tercatat di `status-panen.md` 21 Agu | tercatat, Johan tahu | sah sebagai cadangan sementara **asalkan** antarmuka menandai "sementara (Yahoo)" sampai PDF masuk. **Ditutup 9 Sep 2026 bersama J2:** berkasnya membawa `sumber_bar` dan halaman yang menggambar deretnya menyebut bagian cadangan beserta tanggalnya lewat `CatatanSumberBar`; pemanen Yahoo tak lagi boleh menimpa tanggal milik sumber utama |
| J7 | Open riwayat: IDX `GetStockSummary` Open bolong (5–8% terisi pra-2025) → Open dari Yahoo, High/Low/Close/Volume dari IDX | aturan lama `sumber-data-harga.md` "Aturan pakai" | terukur Jan 2020–Agu 2026 | agen (15 Agu), aturannya "wajib disebut di antarmuka" | ❓ apakah masih berlaku setelah `ohlc/` beralih ke Stockbit (Stockbit punya Open penuh sejak 2004) — perlu ditelusuri di `panen_ohlc.py` |
| J8 | ~~Aliran asing rupiah di halaman = **taksiran** lembar × (value ÷ volume), meleset 1,33× kumulatif~~ — **dieksekusi 24 Agu 2026**, lihat §J8 di bawah | `panen_asing.py` sengaja tidak menyimpan rupiah; taksiran diganti rupiah sebenarnya dari Stockbit | `netRupiahPeriode`/`kumulatifRupiah` (`aliranAsingRupiah.ts`) baca `foreignbuy`/`foreignsell` chartbit langsung, taksiran lama dihapus dari `flowNego.ts` | Johan ("apakah data asing yang sudah terpasang bisa pakai data dari stockbit ?" → "ok setuju"), eksekusi agen | **selesai** — riwayat rupiah diperpanjang ke 2004, bagian pra-2020 ditandai jahitan di antarmuka |

### Keputusan arah — Johan, 23 Agu 2026 (sesi AI Skill)

Kutipan: *"kalau ada yang lengkap kenapa tidak di pakai dan harus seperti ini tidak buang saja tapi di update ke lebih baru lagi dan ditulis di referensi html juga"* · *"Fundamental … harus nya juga berpikir untuk di ganti ke data stockbit atau gabungan atau jahit itu yang lengkap pasang, sisanya dari cadangan misal dari yahoo finance atau IDX"* · *"jika data lebih lengkap dari API Stockbit kenapa gak diubah dari sumber API saja, yahoo jadi cadangan atau cuman jahitan jika memang data lampau tidak ada"*.

Prinsip yang mengikat ke depan (Johan 23 Agu, menyetujui matriks kanonik): *"namanya pengembangan terus menerus dan dapat data lebih baru artinya merotasi data yang lebih fresh, lengkap, update dijadikan utama kemudian data yahoo misal jadi cadangan dengan jelas diuji terlebih dahulu"* — rotasi sumber adalah proses berulang, bukan sekali. Arah sudah diputuskan; angkanya belum — aturan 3b tetap berlaku: sebelum data/halaman diubah, sesi Papan Trading membuat tabel pembanding dan menunggu "ya" Johan di sesi itu.

| Jahitan | Arah yang diputuskan | Yang harus ada sebelum diubah | Status |
|---|---|---|---|
| J1 `ohlc/` emiten | Stockbit chartbit = sumber utama harga & volume; Yahoo hanya cadangan/jahitan untuk tanggal yang memang tidak ada di Stockbit (pra-2004, hari yang hilang) — bukan union setara; bar dari cadangan ditandai di berkas dan disebut di antarmuka; Yahoo asli tetap disimpan di `_arsip-mentah/ohlc-yahoo-sebelum-ganti-volume/` | tabel per emiten: jumlah & rentang bar hanya-Yahoo; cara menandai sumber per bar; dampak ke Kartu/Screener/Watchlist | arah diputuskan 23 Agu; eksekusi sesi Papan Trading |
| J2 `ohlc/IHSG` | Stockbit 2000→ utama; Yahoo hanya 1990–1999 (riwayat yang tidak dimiliki Stockbit), ditandai per periode | verifikasi sambungan lot→lembar ×100; penandaan periode di Indeks Dunia/Beranda | arah diputuskan |
| J4/J5 fundamental Stock Detail | keystats Stockbit (94 rasio, per kuartal Q1–Q4 + TTM) = utama rasio/valuasi; IDX XBRL = utama angka laporan resmi; yfinance = cadangan untuk ruas yang kosong di keduanya; tidak ada yang dibuang | tabel pembanding 3 sumber (sampel emiten × rasio × nilai × tanggal); pemetaan 94 rasio → 25 ruas yang dipakai halaman; satuan (B = miliar, %, ×100) | arah diputuskan |
| J8 aliran asing rupiah | `foreignbuy/foreignsell` chartbit (resmi, rupiah) menggantikan taksiran lembar × harga; lembar IDX tetap sumber lembar resmi/pembanding | tabel taksiran vs chartbit per emiten × tanggal (miring +33% kumulatif, lihat §J8) | **dieksekusi 24 Agu 2026** |
| keystats / `info_stockbit` / `profil` IDX menganggur | dipakai atau diusulkan pemakaiannya — tidak dibiarkan | rencana halaman pemakai | diputuskan: tidak boleh menganggur |
| J9 laporan keuangan per periode | IDX XBRL (parsing resmi) = utama; Stockbit = tambalan periode/ruas kosong; yfinance terakhir. Johan: *"seperti ini baru di jahit kan data dari XBRL resmi di parsing, lalu di tambal dari Stockbit itu pun jika stockbit menyediakan 2 tahun saja, belum di uji jika ternyata menyediakan sejak 2019 juga"* | uji kedalaman: keystats terbukti 3 ruas × 2024–2026 (5 emiten); pecahkan parameter `/findata-view/company/financial` (`report_type`/`period_type`/`data_type` dari Network DevTools) — kalau 2019→ tersedia, tabel pembanding XBRL vs Stockbit per periode | arah diputuskan 23 Agu; uji endpoint belum |
| J10 statistik pasar | IDX PDF resmi = utama; dilengkapi turunan chartbit se-pasar (breadth, Σ nilai/volume/frekuensi, top stocks) untuk riwayat pra-2026-01-07 dan ruas yang PDF tak punya. Johan: *"ini wajar memang hasil dari parsing data tapi bisa di lengkapi datanya dengan OHLC dari Stockbit"* | cocokkan definisi tiap statistik PDF vs turunan chartbit pada hari yang sama (selisih harus 0 untuk nilai/volume/frekuensi pasar) | arah diputuskan |
| J11 seasonality | Stockbit penuh — `/seasonality/{kode}?year=N` atau turunan chartbit 2000→; Yahoo bulanan jadi cadangan. Johan: *"seasonality jika melihat ruas-ruas itu mestinya lengkap dari stockbit jadi data nya"* | bandingkan tabel musiman Stockbit vs hitungan sendiri dari chartbit vs Yahoo (sampel emiten × tahun); catat `year≤3` kosong | arah diputuskan |
| Broker level pasar | IDX hanya daftar broker + agregat vol/val/frek (tanpa isi per emiten); isi broker = Stockbit marketdetectors. Johan: *"broker level pasar memang tidak ada tapi IDX menyediakan data broker SAJA tanpa isi"* | — | dicatat |
| J13 valuasi pelapor USD | 100 emiten pelapor USD (BUMI, TPIA, …) yang dilewati `hitung_valuasi_historis.py` **dikonversi ke rupiah**, bukan dilewati. Johan 23 Agu (malam): *"Konversi kurs dong"*. Kurs: ruas `kurs_laporan` XBRL tidak bisa dipakai (kosong untuk pelapor USD; untuk pelapor IDR skalanya tidak konsisten — 13.882,5 di 2019 vs 0,016095 di 2024), jadi perlu sumber kurs per tanggal. Inventaris kandidat: (a) BI JISDOR harian (resmi, 2013→, bi.go.id); (b) Yahoo `IDR=X` harian (gratis, infra panen Yahoo sudah ada); (c) `KURS_USD_IDR` tunggal di `fetch_fundamental.py` (hanya kurs terkini — tidak sah untuk tahun buku lampau). Usulan: ekuitas (BV) × kurs penutupan tanggal neraca; laba bersih (EPS) × kurs rata-rata tahun buku (PSAK 10/IAS 21); baris hasil konversi ditandai `mata_uang: USD` + `kurs` + `sumber_kurs` dan disebut "dikonversi" di antarmuka | tabel pembanding BUMI & TPIA per tahun buku: P/B & P/E hasil konversi (JISDOR vs Yahoo) vs PBV/PE keystats Stockbit kini sebagai uji silang — ditunjukkan ke Johan sebelum `valuasi_historis.json` ditulis ulang; sumber kurs yang dipilih dicatat di referensi | arah diputuskan, eksekusi sesi Papan Trading |
| J14 panen varian NET | NET terbukti turunan eksak GROSS (uji 4 emiten × 4 tanggal + FOREIGN, 0 beda — lihat Kamus ruas 12 varian). Usulan agen: hentikan panen 6 varian NET untuk run berikutnya (2017–2025), panggilan API turun 50%, halaman menghitung NET dari GROSS | backtest 10 emiten × 10 hari × 6 pasangan (5.756 baris, 0 beda) — selesai 22:05; pembaca halaman selalu menghitung NET dari GROSS (berkas NET yang terlanjur ada — 563.591 berkas, 1,40 GB — tidak dibaca; dihapus saat konsolidasi setelah backtest penuh) | **diputuskan Johan 23 Agu 22:25** (*"ok send message ke sesi papan"* atas tabel hemat 2 jam 2026 / 2,5 hari 2017–2025); eksekusi sesi Papan Trading: runner beralih ke 6 varian GROSS dengan `--lanjut` |

Aturan umumnya masuk ke `~/.claude/CLAUDE.md` klausul 3c dan `kemampuan-workflow.md` §WF-206 (cara kerja 3b, kasus 7): sumber terlengkap jadi utama, sumber lama jadi cadangan, tidak dibuang, ditulis di referensi.

### Estimasi panen penuh dari Stockbit — terukur 23 Agu 2026 (bukan taksiran)

Asal: Johan — *"cek API Stockbit, jika semua emiten di tarik datanya dalam tahun 2026 estimasi berapa lama? … untuk membuktikan percakapan kita di atas di inject ke PAPAN … hingga semua emiten sejak IPO dapat datanya dari stockbit"*.

Ukuran yang dipakai (diukur langsung): latensi chartbit riwayat penuh **0,82 s**/panggilan (1,5–1,9 MB, 4.383–5.606 bar); latensi marketdetectors 1 hari 1 varian **0,27 s**; throughput nyata runner `backfill_broker_massal.py --paralel 12` hari ini **23.179 berkas/jam rata-rata (6,44 panggilan/detik), puncak 44.363/jam** — dari mtime 255.163 berkas arsip yang ditulis 23 Agu; berkas marketdetectors rata-rata 4,7 KB; hari bursa 2026 s/d 21 Agu = **149**; emiten = **962**.

| Lapis | Panggilan | Waktu pada throughput terukur | Disk (arsip mentah) | Catatan |
|---|---|---|---|---|
| OHLCV chartbit, riwayat penuh semua emiten + IHSG | 963 (sekali) | **sudah selesai 23 Agu** (963/963); ulang penuh ≈ 37 menit berurutan dengan jeda 1,5 s | 1,3 GB di `ohlcv_stockbit/` | "sejak IPO" = sejauh server Stockbit punya: 2000–2004 untuk emiten (diuji `to=1980`), 1997-07 untuk IHSG; lebih tua dari itu hanya Yahoo (ABDA 2001, IHSG 1990) → jahitan cadangan yang ditandai |
| OHLCV penyegaran harian (`from=hari ini`) | 962/hari | ≈ 13 menit tanpa jeda, ≈ 37 menit dengan jeda 1,5 s | kecil | cukup sekali sehari sesudah tutup bursa |
| Broker 12 varian, **2026 saja** (149 hari × 962 emiten) | 1.720.056 (27 emiten sudah: 48.276) → ≈ 1,67 jt | **≈ 72 jam rata-rata (3 hari) · ≈ 38 jam pada puncak** | ≈ 7,9 GB | di luar git (`_arsip-mentah/` di `.gitignore`); gz akan memangkas ±10× |
| Broker 12 varian, **2017–2025** (±1.160 hari × 962) | ≈ 13,4 jt | **≈ 24 hari** rata-rata (`workflow-panen-rombak.md` menaksir 31 hari untuk 1.309 hari — konsisten) | ≈ 63 GB mentah → ±6 GB gz | gelombang 300-300-sisanya urut likuiditas (keputusan Johan); server mulai 2017 — "sejak IPO" tidak mungkin untuk broker |
| Broker 12 varian, harian ke depan | 11.544/hari | ≈ 30 menit | ≈ 54 MB/hari | langkah 3d `panen-harian-rumah.yml` (masih 3 varian — naikkan ke 12) |
| keystats + profil + info, semua emiten | 2.886 | ≈ 1,8 jam berurutan dengan jeda; keystats dan info HARIAN lewat bat sore (#182 A, keputusan Johan 13 Sep 2026), profil bulanan | ±120 MB | snapshot, jarang berubah |

Yang belum diketahui dan harus dicatat saat runner jalan: batas laju resmi Stockbit tidak terdokumentasi (puncak 12,3 panggilan/detik hari ini tanpa penolakan yang tercatat di arsip — perlu dicek log 429/403); token akses 24 jam + refresh 7 hari berputar (hanya satu runner yang boleh me-refresh); ToS Stockbit untuk penarikan massal lewat token akun.

#### Skala paralel untuk broker 12 varian 2026 (≈ 1,67 jt panggilan) — Johan: *"saat ini kan pakai 12 paralel ya? jika 24 jika 36 estimasi waktunya berapa?"*

Siklus per pekerja di `backfill_broker_massal.py` = `--jeda` 0,8 s (bawaan) + latensi 0,27 s ≈ **1,07 s** → batas teori 12 pekerja ≈ 11,2 panggilan/detik ≈ 40 rb/jam — cocok dengan puncak terukur 44 rb/jam; rata-rata terukur 23 rb/jam lebih rendah karena backoff (`jeda × 2^beruntun`, maks 60 s), jeda 30 s saat 429, dan penulisan berkas. Jadi yang membatasi adalah jeda runner sendiri, bukan server — menambah pekerja (atau memangkas `--jeda`) menaikkan laju **linear sampai Stockbit mulai membatasi** (429) — batas itu belum diketahui; puncak 12,3 panggilan/detik hari ini lolos.

| Paralel | Batas teori (1,07 s/siklus) | Pada rata-rata terukur 23 rb/jam × (n/12) | Pada puncak terukur 44 rb/jam × (n/12) | Catatan |
|---|---|---|---|---|
| 12 (sekarang) | 40 rb/jam → **41 jam** | **72 jam** (3,0 hari) | **38 jam** | terbukti berjalan tanpa 429 yang tercatat |
| 24 | 81 rb/jam → 21 jam | 36 jam | 19 jam | ❓ belum diuji: pantau 429 & latensi 1 jam pertama; tabrakan refresh token makin mungkin (catatan `:62`) |
| 36 | 121 rb/jam → 14 jam | 24 jam | 13 jam | ❓ risiko 429 naik; kalau dibatasi, waktu kembali ke angka 12 paralel + jeda 30 s per 429 |
| 12 dengan `--jeda 0,3` | 0,57 s/siklus → 76 rb/jam → 22 jam | — | — | alternatif tanpa menambah koneksi serentak |

Angka 24/36 adalah batas atas asumsi linear; yang sah adalah mengukur 1 jam pada 24 lebih dulu (hitung berkas/jam dari mtime seperti hari ini) sebelum 36.

**Urutan pembuktian konkret yang diusulkan** (masing-masing menghasilkan angka yang bisa dicek Johan): (1) `ohlc/` kanonik dari `ohlcv_stockbit` + tanda sumber per bar — bukti: jumlah bar bertanda Yahoo per emiten (seharusnya hanya pra-Stockbit + hari hilang) dan halaman menampilkan "Sumber: Stockbit" — nol jaringan, bisa selesai hari ini; (2) broker 12 varian 2026 semua emiten ≈ 3 hari — bukti: `status-panen.md` baris broker per emiten 962/962 untuk 2026 + 11 varian terolah ke JSON halaman; (3) keystats → `fundamental/` kanonik dengan pemetaan 94 → 25 ruas — bukti: tabel pembanding 3 sumber per emiten sampel; (4) backfill 2017–2025 bergelombang ≈ 24 hari — bukti: `status-panen.md` naik per gelombang. Tiap langkah: tabel pembanding dulu, "ya" Johan di sesi Papan Trading, baru ubah (aturan 3b).

## IDX — `TradingSummary/GetStockSummary`

- **URL / endpoint:** `https://www.idx.co.id/primary/TradingSummary/GetStockSummary?date=YYYYMMDD&length=9999&start=0` (parameter dari `panen_asing.py:87`, `sinkron_emiten.py:38`, `idx_net.py:126`)
- **Jenis:** API tidak resmi (JSON yang dipakai halaman idx.co.id sendiri)
- **Akses & batasan:** wajib User-Agent peramban; **IP datacenter ditolak** (GitHub Actions → 403; dasbor SPLE pihak lain lewat Netlify Function → 403; diuji 16 Agu 2026 — catatan: hosting PAPAN adalah Vercel, `vercel.json` di akar repo, bukan Netlify), IP rumahan 200. Satu permintaan = seluruh pasar (963 emiten) untuk satu tanggal. **Arsip mulai 2020-01-02** — tanggal sebelum itu membalas 200 dengan `data: []` (diuji 18 Agu 2026: 2019-12-30, 2019-12-27, 2019-12-02, 2019-09-02, 2018, 2015, 2010 semua 0 baris). Hari libur juga 0 baris, bukan galat.
- **Berkas lokal:** `data-idx/json/asing/<KODE>.json` — 989 emiten, 2020-01-02 → 21 Agu 2026, ruas `tanggal, beli, jual, volume, value, frekuensi`, satuan lembar/lembar/lembar/rupiah/kali (diukur, bukan ditebak: se-pasar 18 Agu ForeignBuy 5,03e9 vs Volume 2,88e10 — sebagai lembar 17% volume, wajar; sebagai rupiah 0,04% nilai, mustahil). Mentah ter-gzip di `_arsip-mentah/asing/<tahun>/<YYYYMMDD>.json.gz` (1.729 berkas, 140 MB) — menambah ruas = `panen_asing.py --dari-arsip`, 29 detik, nol permintaan. `daftar_emiten.json` dari `ListedShares` (`sinkron_emiten.py`).
- **Dipakai untuk:** Stock Detail, Aliran Asing, Broker Summary (Flow, Nego, AsingEmiten), Grafik Emiten (`GrafikEmiten.tsx:1693`), Panel Aliran Asing Beranda, turunan `aliran_investor.json`
- **Hari berjalan yang belum terbit (diukur 15 Sep 2026):** sebelum IDX menerbitkan ringkasan sebuah tanggal, endpoint menjawab 200 dengan `data: []`, sama persis dengan hari libur. Run CI 15 Sep 00:27 WIB mengarsipkan `_arsip-mentah/asing/2026/20260915.json.gz` berisi 0 baris (64 byte). Bat buka laptop sore itu mengunduh ulang dan masih kosong, sehingga `asing/<KODE>.json` berakhir 14 Sep di commit data sore itu. Pukul 19:50 WIB tanggal yang sama menjawab 963 baris (BBCA ForeignBuy 65.949.600 lembar, Volume 95.608.200, cocok persis dengan volume bar 15 Sep di `ohlc/BBCA.json`). `baris_pasar` (`scripts/panen_asing.py:115`) mengunduh ulang arsip kosong yang berumur 7 hari atau kurang dan hanya menimpanya bila hasil baru berisi, jadi panen berikutnya mengisi tanggal itu sendiri. **Cara membacanya:** `asing/` yang tertinggal satu hari bursa pada malam hari yang sama bukan alarm; baru alarm bila masih tertinggal sesudah panen hari bursa berikutnya. **Tanggal akhir bawaan sejak #199** memakai `akhir_tuntas()`: hari ini hanya sesudah 16:30 menurut jam mesin. Jam itu WIB karena CI `panen-harian-rumah` jalan di runner laptop (`runs-on: self-hosted`). Kalau alur itu dipindah ke runner GitHub (jam UTC), antara 16:30 dan 23:30 WIB fungsi itu meminta tanggal kemarin dan asing tertinggal sehari (catatan pengawas, sidik PGW-0915-AUDIT-7e80310ba).
- **Bukti di kode:** `scripts/panen_asing.py:87`, `scripts/sinkron_emiten.py:38`, `scripts/idx_net.py:126`, `scripts/cek_broker_summary.py:10`

| Tersedia (inventaris lengkap) | Diambil? | Alasan / bukti | Keputusan |
|---|---|---|---|
| `ForeignBuy`, `ForeignSell` (lembar) | ✅ | inti aliran asing | Johan (panen 18 Agu) |
| `Volume`, `Value`, `Frequency` | ✅ | penyerta di `asing/`; `Frequency` tidak ada di Yahoo | Johan (panen 18 Agu) |
| `ListedShares` | ✅ | daftar emiten + jumlah saham (`sinkron_emiten.py`) | Johan (21 Agu, "Panen Lagi") |
| `OpenPrice`, `High`, `Low`, `Close`, `Previous`, `Change` | ❌ di `asing/` | Open bolong parah pra-2025 (5–8% terisi); High/Low/Close/Volume sejak 2020 pernah jadi aturan sumber riwayat (`sumber-data-harga.md`), sekarang `ohlc/` berbasis Stockbit | **belum diputuskan** — apakah IDX masih dipakai sebagai pembanding harga atau dilepas |
| `Bid`, `Offer` + volume antrean penutupan | ❌ | tidak ada di Yahoo maupun Stockbit chartbit; belum ada halaman yang butuh | **belum diputuskan** |
| `TradebleShares` | ❌ | bahan turnover = Volume ÷ TradebleShares (`sumber-data-harga.md` "Apa yang bisa dibangun") | **belum diputuskan** |
| `NonRegularVolume`/`Value`/`Frequency` (pasar nego/tunai) | ❌ | pembanding untuk varian NEGO/TUNAI Stockbit | **belum diputuskan** |
| `Remarks` (kode papan & notasi khusus) | ❌ | overlap dengan `info_stockbit/` (notasi, UMA) | **belum diputuskan** |
| `IndexIndividual`, `ListedValue`, `WeightForIndex` dan ±16 ruas lain | ❌ | belum pernah diinventaris satu per satu — total ±32 ruas ada di mentah `_arsip-mentah/asing/` | ❓ inventaris ruas demi ruas belum dibuat; bisa dibuat dari satu berkas gz tanpa jaringan |
| Tanggal < 2020-01-02 | ❌ | sumbernya memang tidak menyajikan (uji 18 Agu) | terbukti — bukan keputusan |

## IDX — statistik PDF harian, mingguan, bulanan

- **URL / endpoint:** `https://www.idx.co.id/primary/Statistic/GetStatistic` (`download_idx.py:62`) untuk daftar + unduhan PDF dari `idx.co.id/id/data-pasar/...`; parser `parse_idx_pdf.py` (harian), `parse_idx_weekly.py`, `parse_idx_monthly.py` (`MS<YYMM>-E`)
- **Jenis:** dataset unduhan (PDF resmi IDX)
- **Akses & batasan:** rumahan (`scripts/jalankan/JALANKAN_OTOMATIS.bat`, `download_idx.py --hari-ini --jenis semua`); PDF harian kadang terbit sore → cadangan Yahoo `^JKSE` sementara (J6). Mingguan ikut `update.yml` (Actions).
- **Berkas lokal:** `data-idx/json/index.json` + `ds_<YYYYMMDD>.json` (146 hari, isi terakhir 21 Agu 2026), `index_weekly.json` + `ws_*` (33 pekan, 14 Agu), `index_monthly.json` + `ms_*` (11 bulan, Sep 2025–Jul 2026)
- **Dipakai untuk:** Beranda, Indeks Dunia, Top Stocks, Top Broker (broker level pasar dari PDF), Sektor & Indeks, Statistik Berkala (chip Bulanan #203), Radar, Bulletin, `tanggalBursa.ts`
- **Bukti di kode:** `scripts/download_idx.py:62`, `app/src/lib/dasbor/dataHarian.ts:4,184`, `statistikBerkala.ts:296-297`, `views/dasbor/TopBroker.tsx`

| Tersedia (inventaris lengkap) | Diambil? | Alasan / bukti | Keputusan |
|---|---|---|---|
| PDF harian: ringkasan indeks, top broker, top stocks, breadth, nilai/volume/frekuensi pasar | ✅ ruas yang diparse `parse_idx_pdf.py` | halaman pasar | Johan (18 Agu, tabel status-panen) |
| PDF mingguan / bulanan | ✅ | Statistik Berkala | Johan (20 Agu #203) |
| Tabel lain di dalam PDF yang TIDAK diparse (daftar lengkap tabel per PDF belum dicatat) | ❓ | parser hanya mengambil tabel yang dipakai halaman; tabel sisanya belum diinventaris | ❓ inventaris tabel per jenis PDF belum dibuat — bisa dibuat dari satu PDF tanpa jaringan |
| Jenis statistik lain di `GetStatistic` (tahunan, fact book, dsb.) | ❓ | belum diuji | **belum diputuskan** |

## IDX — `TradingSummary/GetBrokerSummary`

- **URL / endpoint:** `https://www.idx.co.id/primary/TradingSummary/GetBrokerSummary?date=YYYYMMDD` (`fetch_broker_summary.py:33`, `cek_broker_summary.py:9`)
- **Jenis:** API tidak resmi
- **Akses & batasan:** rumahan 200 (16 Agu 2026); **parameter `code`/`stockCode`/`kodeEmiten` DIABAIKAN** — selalu 88 broker level pasar (diuji ulang 22 Agu 2026: jawaban identik). Broker per emiten tidak tersedia dari IDX — itu yang membuat Stockbit `marketdetectors` dan setoran kontributor dibutuhkan.
- **Berkas lokal:** `data-idx/json/broker/<tgl>.json` + `broker/index.json` (756 berkas, 21 Agu 2026); CI `panen-harian-rumah.yml` langkah 3c sejak 22 Agu
- **Dipakai untuk:** Broker Summary (`brokerHarian.ts:84,104,194`), Broker Summary v2 (Nego, Overview), **Top Broker `/broker` — KEDUA mode sejak 7 Sep 2026**
- **Rotasi sumber 7 Sep 2026 (aturan 3c, keputusan Johan — baris antrean #66 pilihan A):** mode hari Top Broker dulu membaca statistik PDF harian (`ds_*`), mode rentang membaca rekap ini. Satu tabel, dua cakupan papan. Terukur 4 Sep 2026 (juta lembar): XL 12.947 vs 14.159 (1,094×), ZP 4.293 vs 4.551 (1,060×), CC 6.812 vs 6.953 (1,021×), MG 1,022×, YP 1,017×, AK 3.276 vs 3.276 (1,000×) — selisihnya berbeda-beda PER BROKER, jadi ia cakupan papan (reguler vs reguler+negosiasi+tunai), bukan pembulatan; nilai rupiahnya cuma berselisih 1,000–1,008×, konsisten dengan transaksi negosiasi yang menambah banyak lembar berharga kecil. Rekap ini juga lebih lengkap: **765 tanggal vs 155**, dan setiap tanggal `ds_` punya pasangan `bs_` (diperiksa 7 Sep 2026, nol tanggal yatim). **Sumber lama tidak dibuang**: ia cadangan yang dipakai hanya bila `bs_` tanggal itu belum ada, dan halamannya menyatakan di layar bahwa cakupannya papan reguler saja.
- **Bukti di kode:** `scripts/fetch_broker_summary.py:33`

| Tersedia (inventaris lengkap) | Diambil? | Alasan / bukti | Keputusan |
|---|---|---|---|
| `IDFirm`, `FirmName`, `Volume`, `Value`, `Frequency` × 88 broker/hari | ✅ | satu-satunya isi endpoint | Johan (#159) |
| Broker per emiten | ❌ | endpoint tidak menyediakan (parameter diabaikan, diuji 16 & 22 Agu) | terbukti — bukan keputusan; dijawab Stockbit marketdetectors |

## IDX — `ListedCompany/GetFinancialReport` + XLSX ber-XBRL

- **URL / endpoint:** `https://www.idx.co.id/primary/ListedCompany/GetFinancialReport?indexFrom=1&pageSize=1000&year=YYYY&reportType=rdf&EmitenType=s&periode=tw1|tw2|tw3|audit&kodeEmiten=&SortColumn=KodeEmiten&SortOrder=asc` (`panen_keuangan_idx.py:192`); lampiran `Attachments[].File_Path` (spasi → `%20`)
- **Jenis:** API + unduhan XLSX (~300 KB/emiten, 47 sheet, dwibahasa, tidak terenkripsi)
- **Akses & batasan:** rumahan, UA peramban; 777 dari 778 emiten TW2 2026 punya `.xlsx`; panen penuh ≈ 230 MB, hanya perlu saat rilis kuartalan. **Mentah TIDAK dibuang** (Johan 17 Agu: *"jangan asal maen buang data yang sudah di panen"*) — diarsipkan di `_arsip-mentah/`, pemanen membaca arsip lebih dulu. **Penambal wajib jalan SESUDAH pemanen** (pemanen menulis ulang dari nol).
- **Berkas lokal:** `data-idx/json/keuangan_idx/<KODE>.json` (949; 2019–2025 + interim 2024 TW1/TW2 dari kolom pembanding XLSX 2025, 827/949 tanpa jaringan), `pengendali.json` (`panen_pengendali.py`), kuartal diskret ⚙️ (`turunkan_kuartal_diskret.py`: 10.800 periode; pengurangan DITOLAK bila mata uang dua periode beda)
- **Dipakai untuk:** Stock Detail (PanelLaporanKeuangan, KolomLaporan, fundamentalGabungan), `valuasi_historis.json`, `lengkapi_fundamental.py` (J4), `panen_sektor_idx.py`
- **Bukti di kode:** `scripts/panen_keuangan_idx.py:192`, `scripts/panen_pembanding.py`, `scripts/panen_pengendali.py`, `scripts/turunkan_kuartal_diskret.py`

| Tersedia (inventaris lengkap) | Diambil? | Alasan / bukti | Keputusan |
|---|---|---|---|
| Sheet `1000000` informasi umum (sektor/subsektor/industri IDX-IC resmi, standar akuntansi, **pemegang saham pengendali**) | ✅ pengendali (`pengendali.json`); sektor via `emiten_sektor.json` | #157, #158 | Johan (backlog 16 Agu) |
| Sheet `4220000` neraca (238 baris), `4312000`/`4322000` laba rugi, `4410000` ekuitas, `4510000`/`4520000` arus kas | ✅ ruas utama diperas ke `keuangan_idx/` | pos inti + kolom pembanding | Johan (#156) |
| Sheet `4611000`–`4695000` catatan atas laporan keuangan per pos | ❌ | tidak diperas; mentahnya ada di `_arsip-mentah/` jadi menambah ruas tanpa jaringan | **belum diputuskan** |
| `instance.zip` / `inlineXBRL.zip` (XBRL mentah) | ❌ | XLSX sudah ber-tag; parsing XBRL mentah belum dibutuhkan | **belum diputuskan** |
| PDF laporan resmi emiten | ❌ | versi cetak dari data yang sama | **belum diputuskan** |
| Kuartal diskret Q1–Q4 | ⚙️ turunan | Q2 = TW2 − TW1, dst.; neraca tidak dikurangi; mata uang beda → null; 10.800 periode | terbukti turunan (aturan tercatat di status-panen) |
| Tahun buku 2016–2019 | ❌ | IDX tidak menyajikan — panen 2016–2019 habis satu siklus penuh sebelum ketahuan (18 Agu) | terbukti — bukan keputusan |

## IDX — profil, sektor, saham tercatat, berita & pengumuman

- **URL / endpoint:** `ListedCompany/GetCompanyProfilesDetail` (`panen_profil_idx.py:10,49`), `ListedCompany/GetCompanyProfiles?start=0&length=1000&emitenType=s` (`panen_sektor_idx.py:45`, `fetch_fundamental.py:150`), `StockData/GetSecuritiesStock` (`fetch_fundamental.py:146`), `NewsAnnouncement/GetNewsSearch` (`panen_kabar.py:164`), `ListedCompany/GetAnnouncement` (`panen_kabar.py:184`), `NewsAnnouncement/GetAllAnnouncement` (`fetch_investor_map.py:41`)
- **Jenis:** API tidak resmi
- **Akses & batasan:** rumahan; `idx_net.get()` jeda 1,5 dtk (requests polos kena Cloudflare); berita/pengumuman dari datacenter 403 → `panen-kabar-rumah.yml` (PC harus menyala)
- **Berkas lokal:** `profil/` (962 emiten, 22 Agu), `emiten_sektor.json`, `daftar_emiten.json`, `kabar.json` (bagian IDX, 18 Agu 21:56 WIB)
- **Dipakai untuk:** `emiten_sektor.json` → Stock Detail, Kartu Analisa (`sektorIdx.ts:56`); `kabar.json` → Beranda, Kabar Pasar; **`profil/` belum dipakai halaman mana pun** (`status-panen.md`, dikonfirmasi grep `app/src` nol)
- **Bukti di kode:** lihat baris endpoint di atas

| Tersedia (inventaris lengkap) | Diambil? | Alasan / bukti | Keputusan |
|---|---|---|---|
| Profil detail 962 emiten (alamat, BAE, industri, subindustri, email, situs, jenis efek) | ✅ dipanen, ❌ belum dipakai | pelengkap metadata Yahoo | **belum diputuskan** halaman pemakainya |
| Sektor/subsektor IDX-IC | ✅ | menggantikan klasifikasi Yahoo (#157) | Johan |
| `GetSecuritiesStock` — ruas selain daftar saham | ❓ | dipakai `fetch_fundamental.py:146` untuk daftar; isi lain belum dicatat | ❓ inventaris ruas belum dibuat |
| Berita IDX, pengumuman IDX (judul, tautan, waktu) | ✅ | Kabar Pasar | Johan (18 Agu) |
| Isi pengumuman (lampiran PDF keterbukaan informasi, aksi korporasi) | ❌ | hanya judul/tautan yang disimpan | **belum diputuskan** |

## Stockbit — `chartbit/<KODE>` (OHLCV + aliran asing rupiah)

- **URL / endpoint:** `https://exodus.stockbit.com/chartbit/<KODE>?…` (`panen_ohlcv_stockbit.py:49`); token dari `https://exodus.stockbit.com/login/refresh` (`stockbit_token.py:8,71`)
- **Jenis:** API tidak resmi, memakai token login akun Stockbit
- **Akses & batasan:** butuh akun + refresh token; 963/963 emiten berhasil 23 Agu 2026. Riwayat sejak 2004 (BBCA 5.537 bar). Volume terbukti = IDX 100,00%. **Churn git**: berkas ditulis ulang utuh → ±101 MB/hari kalau disegarkan harian → `ohlcv_stockbit/` berkala saja, harian tetap lewat `ohlc/`.
- **Berkas lokal:** `data-idx/json/ohlcv_stockbit/<KODE>.json` (963; bar terakhir 21 Agu 2026) — digabung ke `ohlc/` oleh `gabung_ohlc_stockbit.py` (J1)
- **Dipakai untuk:** Broker Summary v2 langsung (`brokerEmitenV2.ts:6,50`); lewat `ohlc/` → Grafik Emiten, Tanya PAPAN, Watchlist, Kartu Analisa, Screener, Seasonality Harian
- **Bukti di kode:** `scripts/panen_ohlcv_stockbit.py:49`, `scripts/gabung_ohlc_stockbit.py`, `scripts/ganti_volume_ohlc.py`

| Tersedia (inventaris lengkap) | Diambil? | Alasan / bukti | Keputusan |
|---|---|---|---|
| `o h l c v` harian sejak 2004 | ✅ | sumber harga utama sejak 23 Agu | Johan (*"ayolah ambil semua data itu"*) — cara penggabungannya (J1) belum |
| `foreignbuy`, `foreignsell` (rupiah, resmi) | ✅ dipanen, ❌ belum dipakai halaman | menggantikan taksiran 1,33× (J8) | **belum diputuskan** |
| Resolusi selain harian (intraday, mingguan) | ❓ | parameter belum terpecahkan (`workflow-panen-rombak.md` §4) | **belum diputuskan** |
| Ruas lain di balasan chartbit (kalau ada) | ❓ | belum diinventaris ruas demi ruas dari satu balasan mentah | ❓ |

## Stockbit — `chartbit/<KODE>/price/daily?limit=3` lewat proxy server `/api/live-harga` (bar HARI BERJALAN, 8 September 2026)

- **Jalur:** peramban → `GET /api/live-harga?kode=BNBR` (fungsi serverless Vercel `api/live-harga.js`) → Stockbit chartbit daily `limit=3` dengan token **rantai live** (akun kedua Johan) yang hidup hanya di tabel privat Supabase `live_token` (baris id=1; hanya `service_role`; diputar oleh cron `/api/live-refresh` 00:00 UTC, satu-satunya pelaku refresh). Token tidak pernah ke bundel/klien. Keputusan Johan 28 Agu 2026 (jejak #476) + 8 Sep 2026 antrean #97 A: *"di whales juga bisa dong itu datanya realtime pakai OHLCV nya kan ?"*.
- **Cache:** `Cache-Control: s-maxage=30, stale-while-revalidate=30` (8 Sep: stale diturunkan dari 90); 503 (token belum disemai / 401 / bar kosong / galat) juga disinggah 30 s dan fungsi menyinggah negatif token 30 s. Klien menarik tiap 45 s (Whales) / 60 s (Diary IHSG) hanya selama `jamPasarJakarta().status === 'buka'` (09:00–16:15 hari bursa) — umur terburuk ±2 menit, dan itulah label di halaman.
- **Kamus ruas balasan** (`hargaLive.ts` → `HargaLive`): `kode` · `tanggal` (tanggal bar terbaru chartbit, `YYYY-MM-DD`) · `close` · `prev` (close bar sebelumnya) · `pct` (close vs prev, 2 desimal) · **baru 8 Sep:** `open` · `high` · `low` · `volume` (lembar, sama dengan gudang) · `value` (Rp) · `frequency` (kali). Klien menambah `diambilPada` (epoch ms saat tiba di peramban). Ruas null bila sumber tidak mengirim angka sah.
- **Tidak dikirim, sengaja:** `foreignbuy/foreignsell` bar hari berjalan — diukur 24 Agu 2026 BASI (salinan kemarin) sampai tutup; broker summary hari berjalan juga kosong selama bursa buka (diukur 8 Sep 14:5x, antrean #99).
- **Pemakai:** Beranda Diary Pasar & Indeks (chip IHSG hari berjalan), **Whales Papan** (8 Sep): `gabungBarBerjalan(candle, live, hariIni)` di `candleStockbit.ts` menempelkan satu candle + volume hari berjalan ke deret arsip HANYA bila tanggal live = tanggal Jakarta hari ini dan lebih baru dari bar arsip terakhir, OHLC konsisten; ditempel lewat `series.update()` supaya zoom/geser pengguna tidak direset; sesudah 16:15 bar terakhir ditahan berlabel "PENUTUPAN SEMENTARA · menunggu arsip" sampai `ohlcv_stockbit/<KODE>.json` hasil panen memuat tanggal itu (arsip selalu menang). Bar hari berjalan **tidak pernah ditulis ke arsip** (`buang_bar_hari_berjalan` di panen tetap berlaku).
- **Prasyarat yang masih terbuka (Johan):** tabel `live_token` masih **0 baris** (temuan Papan 8 Sep, #92) — selama itu proxy menjawab 503 dan semua halaman diam-diam memakai arsip harian. Bentuk tabelnya kini punya migrasi di repo: `supabase/migrations/20260908_live_token.sql` (satu baris id=1; RLS aktif SENGAJA tanpa policy, jadi hanya `service_role`).
- **SOP menyemai rantai live (lima langkah, hanya Johan — menyentuh kredensial):**
  1. Buka peramban bersih (jendela penyamaran), login **akun KEDUA** Stockbit. Akun utama tetap bebas dipakai Johan di peramban. **Sejak 8 Sep 2026 (#105/#108) rantainya TUNGGAL:** pemutar satu-satunya cron `/api/live-refresh`, dan pemanen MEMBACA access dari tabel yang sama (`token_segar()` tak pernah memutar). Rumusan lama "dua rantai tak pernah bersentuhan" adalah rancangan 28 Agu yang sudah diganti. Catatan margin: access 24 jam dan cron 24 jam, jadi cadangannya praktis nol — menaikkan ke dua kali sehari butuh paket di atas Hobby, keputusan Johan.
  2. Jalankan `scripts/cek_token_console.js` di konsol peramban itu, tempel dua baris hasilnya ke `app/.env.local` **dengan nama kunci rantai live**: `STOCKBIT_LIVE_TOKEN` dan `STOCKBIT_LIVE_REFRESH_TOKEN` — bukan `STOCKBIT_TOKEN`/`STOCKBIT_REFRESH_TOKEN` yang dipakai rantai panen. Menyamakan namanya berarti satu tempelan salah kamar menukar kedua rantai tanpa satu pun galat.
  3. **Tutup semua tab Stockbit akun kedua.** Refresh token sekali pakai: login peramban sesudah ini memutar pasangannya dan mematikan salinan yang dipegang server.
  4. `python scripts/semai_live_token.py` (butuh `SUPABASE_SERVICE_ROLE_KEY` di lingkungan atau `.env.local` — kunci server tak pernah masuk git). Skrip menolak menulis kalau pemilik tokennya sama dengan rantai panen, dan tak pernah mencetak isi token — hanya tanggal terbit/kedaluwarsa, sidik 8 aksara, dan kode HTTP. `--periksa` memeriksa keadaan tanpa menulis apa pun.
  5. Skrip langsung menguji `/api/live-harga?kode=BNBR` di produksi; **200** dengan tanggal bar hari ini berarti rantai hidup. Sesudah itu rotasi milik cron `/api/live-refresh` SAJA — jangan pernah menyemai ulang selagi rantainya masih hidup.
- **Uji:** `app/src/lib/dasbor/candleStockbit.test.ts` (6 kasus: tanggal ≤ arsip ditolak, bukan hari ini ditolak, OHLC cacat ditolak, volume kosong = 0, deret asli utuh).

## PAPAN sendiri — `/api/kunjungan` (penghitung pengunjung, 8 September 2026)

- **Asal perintah:** Johan 8 Sep 2026 (verbatim): *"sudah kmu pasang soal setiap hari pengunjung PAPAN berapa orang ?"* — lanjutan permintaan 26 Agu *"di PAPAN di beri visitor nih harusnya untuk mengukur dan tracking pengguna papan non login"*. Antrean #112 opsi A.
- **Jalur:** peramban → `POST /api/kunjungan` (sekali per tab, `keepalive`) dan `GET /api/kunjungan` (angka untuk kartu). Fungsi serverless `api/kunjungan.js`; penyimpanan tabel Supabase `kunjungan_harian` lewat service role (env server).
- **Yang disimpan, seluruhnya:** `tanggal` (date, WIB) + `sidik` (text). Kunci utama `(tanggal, sidik)`. TIDAK ADA IP, user-agent, cookie, maupun id perangkat — dan tak ada kolom lain sama sekali.
- **Sidik:** `sha256(ip + "|" + user-agent + "|" + tanggal WIB + "|" + garam)`, dihitung di server lalu bahan bakunya dilupakan. Tanggal ikut di-hash, jadi sidik hari ini tak bisa disambungkan ke sidik besok — tabel ini tak bisa dipakai melacak seseorang lintas hari, termasuk oleh kita sendiri.
- **Garam:** env `KUNJUNGAN_GARAM`; bila belum dipasang dipakai turunan `sha256(SUPABASE_SERVICE_ROLE_KEY + "kunjungan")`. Konsekuensi yang dicatat: mengganti kunci server kelak mengganti garam, sehingga sidik hari-hari sebelumnya tak sebanding lagi (hitungan harian yang sudah tercatat tetap benar; yang hilang cuma kesinambungan bila kelak ingin menghitung "pengunjung berulang").
- **Idempoten:** `Prefer: resolution=ignore-duplicates` — memuat ulang halaman di hari yang sama tak menambah baris. Itulah definisi "unik per hari" di sini.
- **Kamus ruas balasan GET:** `tanggal` (hari WIB yang dihitung) · `hari_ini` · `bulan_ini` · `total` — semuanya jumlah SIDIK, bukan orang.
- **Batas yang wajib ikut tayang:** unik per hari = perangkat + jaringan, bukan orang. Satu orang dengan ponsel dan laptop terhitung dua; satu kantor ber-NAT bisa terhitung satu. Kalimatnya tinggal di `lib/dasbor/kunjungan.ts` (`BATAS_KUNJUNGAN`) supaya tak ada dua penjelasan berbeda.
- **Pagar:** sama dengan proxy live — `api/_pagar.js` (asal `Origin`/`Referer` + batas laju 40/menit per IP per instans). GET disinggah CDN 60 detik.
- **RLS:** aktif tanpa satu pun policy (pola `live_token`): anon dan authenticated tak bisa membaca maupun menulis; hanya service role dari fungsi server.
- **Migrasi:** `supabase/migrations/20260908_kunjungan.sql` (diterapkan 8 Sep 2026).
- **Kalau endpointnya diam:** kartu di layar HILANG, bukan menampilkan nol — nol yang dikarang lebih buruk daripada tak ada angka.

## Stockbit — `chartbit/<KODE>/price/intraday` (bar 1 MENIT) — sumber resmi baru 26 Agu 2026

- **URL / endpoint:** `https://exodus.stockbit.com/chartbit/<KODE>/price/intraday?from=<epoch TERBARU>&to=<epoch TERLAMA>&limit=0` — konvensi `from`/`to` TERBALIK seperti daily (teruji 25 Agu, sesi AI Skill)
- **Jenis:** API tidak resmi, token akun Stockbit (access dibaca apa adanya — runner DILARANG memicu refresh)
- **Asal perintah:** Johan 26 Agu 2026 (verbatim): *"jadikan kewajib panen endpoint dari 1 menit sampai 4H ini meskipun maksimal 90 hari gak masalah berharga sekali ini"* — **WAJIB rutin**, bukan opsional
- **Akses & batasan:** server hanya menyimpan **±90 hari** (−14/−30/−90 → 200; −180/−365 → HTTP 400). Hari yang tidak dipanen di jendela itu **hilang permanen** — karena itu panen rutin. Jam bar 08:58–16:14 WIB (08:58 & pasca-15:50 = lelang pembuka/penutup)
- **Tanggal mulai panen:** **26 Agu 2026** (run perdana, jendela penuh 90 hari): 962/962 emiten, **6.386.455 bar**, 111 MB gz, rentang **2026-05-29 → 2026-08-24** (BBCA 18.974 bar = persis angka acuan inventaris); 874 emiten berisi, sisanya nol transaksi di jendela (emiten tidur/suspensi)
- **Berkas lokal:** `_arsip-mentah/intraday/<KODE>/<YYYY-MM>.json.gz` — bar 1 menit MENTAH = kanon, satu berkas per emiten-bulan, di luar git. 5m/15m/30m/1H/2H/4H **diagregasi saat baca**, tidak pernah disimpan berlipat. Penanda resume: `_arsip-mentah/intraday/_beres/<KODE>.json`
- **Pemanen:** `scripts/panen_intraday_stockbit.py` — resumable per emiten; 401 = berhenti bersih (TANPA refresh); rutin `--hari 7` (tumpang-tindih menutup hari terlewat, dedup per `unix_timestamp`); **bar hari berjalan TIDAK PERNAH ditulis ke arsip** (parsial selamanya + ruas asing basi)
- **Dipakai untuk:** mode Intraday 4H/1H Whales Papan (spek `spek_whales_papan.md` §1B), pola RBS/Gap intraday (spek `spek_rbs_gap_intraday.md`), statistik intraday BT Papan (setelah arsip ≥60 hari)

Kamus ruas (12 ruas per bar, semuanya diarsipkan mentah):

| Ruas | Arti (dibuktikan dari nilai) | Catatan |
|---|---|---|
| `datetime` | 'yyyy-mm-dd HH:MM:SS' WIB | jangan dipakai sendirian — pemilah hari memakai `unix_timestamp` |
| `unix_timestamp` | epoch detik (STRING di balasan) | kunci dedup; di-int-kan saat olah |
| `symbol` | kode emiten | — |
| `open/high/low/close` | harga bar 1 menit | konvensi tersesuaikan (sama dengan chartbit daily) |
| `volume` | lembar (STRING) | Σ volume menit = volume harian chartbit (uji agregasi wajib saat lib agregasi dibangun) |
| `lot` | lot | = volume ÷ 100 |
| `value` | rupiah | — |
| `frequency` | jumlah transaksi (STRING) | — |
| `foreign_buy` / `foreign_sell` | rupiah asing | ❌ **TERUKUR KOSONG di tingkat menit** (26 Agu 2026, builder 1H atas SELURUH arsip: nol di 874/874 emiten termasuk hari yang sudah tutup) — ruasnya ada, isinya tak pernah diisi server. Aliran asing intraday **TIDAK BISA** dari sumber ini; klaim "asing per 1H/4H bisa" di spek Whales §0 GUGUR. Asing tetap tersedia HARIAN (chartbit daily / bursa) |

| Tersedia | Diambil? | Alasan | Keputusan |
|---|---|---|---|
| Seluruh 12 ruas bar 1 menit | ✅ mentah utuh | butir terkecil — semua kerangka waktu bisa dibentuk darinya, sebaliknya tidak | Johan 26 Agu (verbatim di atas) |
| Bar hari berjalan | ❌ sengaja | parsial + `foreign_*` basi; dipungut run besok lewat tumpang-tindih 7 hari | aturan integritas arsip |

## Stockbit — `marketdetectors/<KODE>` (broker per emiten, 12 varian)

- **URL / endpoint:** `https://exodus.stockbit.com/marketdetectors/<KODE>` dengan parameter papan (`REGULER`/`NEGO`/`TUNAI`), tipe investor (`ALL`/`FOREIGN`/`DOMESTIC`), transaksi (`GROSS`/`NET`), rentang tanggal (`panen_broker_harian.py:66`)
- **Jenis:** API tidak resmi, token akun
- **Akses & batasan:** beban 12 varian × 1.309 hari × 961 emiten ≈ 31 hari paralel 12 → **keputusan Johan: 300 — 300 — sisanya** urut likuiditas (`backfill_broker_massal.py --paralel 12`, resume otomatis dari arsip). CI harian masih 3 varian — belum dinaikkan ke 12.
- **Berkas lokal:** `data-idx/json/broker_harian/` (145.834 berkas, 22 emiten per 23 Agu siang), `broker_tahunan/` (⚙️ `bangun_broker_tahunan.py`)
- **Dipakai untuk:** Broker Summary v2 (Overview, Inventory, FlowNetGross, Nego, TimelineForeign, VsIhsg)
- **Bukti di kode:** `scripts/panen_broker_harian.py:66`, `scripts/backfill_broker_massal.py`, `scripts/bangun_broker_tahunan.py`

| Tersedia (inventaris lengkap) | Diambil? | Alasan / bukti | Keputusan |
|---|---|---|---|
| REGULER × ALL × GROSS/NET, REGULER × FOREIGN × GROSS/NET | ✅ | inti | Johan (23 Agu) |
| NEGO × (ALL/FOREIGN) × (GROSS/NET) | ✅ | transaksi nego nyata | Johan (23 Agu) |
| TUNAI × (ALL/FOREIGN) × (GROSS/NET) | ✅ | **hampir dilewatkan** — "kelihatan kosong"; uji 4 emiten × 3 tanggal: 3 dari 12 berisi (BUMI 15 Jul 2 broker, TPIA 21 Agu 3, TPIA 15 Jul 2) | Johan (23 Agu) |
| DOMESTIC (× papan × transaksi) | ⚙️ turunan | BUMI 21 Agu 2026: ALL − FOREIGN = DOMESTIC cocok persis, beli (997.576.688.400) dan jual (48.185.368); diulang lewat API langsung 23 Agu 2026: ANTM & TLKM pada 21 Agu dan 14 Agu 2026 — 406 baris broker (beli + jual), **0 beda**, Σ lot dan Σ rupiah ALL − FOREIGN = DOMESTIC persis di keempat kasus | terbukti turunan (3 emiten × 2 tanggal) — hemat sepertiga beban |
| NET diturunkan dari GROSS | ❌ (NET dipanen) | dua percobaan gagal: `padatkan()` khusus GROSS; memakai `bvalv`/`svalv` cocok sebagian (BUMI 9/80, BBCA 19/69, TPIA 19/74) | dipanen sampai aturannya terbaca — bukan ditebak |
| Emiten 301–963 | ❌ sementara | gelombang 2–3 | Johan (300-300-sisanya) |
| Riwayat sebelum 2017 | ❓ | endpoint mulai 2017 menurut `workflow-panen-rombak.md` — batas sumber, belum diuji ulang | ❓ |

### Kamus ruas per baris broker — apa yang disimpan, apa yang tidak (8 September 2026)

Balasan sumber membawa sepuluh ruas per baris broker. Yang disimpan ke gudang
hanya yang tak bisa dihitung ulang dari ruas lain:

| Ruas sumber | Arti (dibuktikan dari nilainya) | Disimpan? | Bukti |
|---|---|---|---|
| kode broker | identitas anggota bursa | ✅ kolom 0 | — |
| lot beli / lot jual | lot (1 lot = 100 lembar) | ✅ kolom 1 & 3 | — |
| nilai beli / nilai jual | rupiah | ✅ kolom 2 & 4 | — |
| frekuensi, sisi beli | jumlah transaksi sisi beli | ✅ kolom 5 `freq_beli` (baru) | dua sisi berbeda di 1.574 dari 1.606 pasangan (98%) |
| frekuensi, sisi jual | jumlah transaksi sisi jual | ✅ kolom 6 `freq_jual` (baru) | idem — satu angka gabungan akan salah di 98% baris |
| jenis broker | Asing · Lokal · **Pemerintah** | ✅ kolom 7 `jenis` (baru): `A` = Asing, `L` = Lokal, `P` = Pemerintah | 2026 penuh sesudah dibangun ulang: L 2.000.629 · A 1.209.006 · P 405.937 |
| harga rata-rata beli | rupiah per lembar | ❌ turunan | = nilai ÷ (lot × 100), simpangan maks 2,2e-16 atas 4.044 baris beli & 3.829 baris jual |
| harga rata-rata jual | rupiah per lembar | ❌ turunan | idem |
| lot dalam lembar | lot × 100 | ❌ turunan | median 100,000 atas 2.004 baris |
| nilai (salinan kedua) | sama dengan nilai | ❌ duplikat | 2.004 dari 2.004 baris identik |

**Kolom 5–7 hanya ada di hari yang dibangun ulang sesudah 8 Sep 2026.** Larik
yang lebih pendek berarti "belum dibangun ulang", BUKAN nol dan bukan lokal —
pembacanya (`jenisBaris` di `app/src/lib/dasbor/brokerEmiten.ts`) mengembalikan
null untuk itu, dan layar jatuh ke kurasi tangan.

**Kepala tiap berkas menyebut nama kolomnya sendiri** di ruas `kolom`, dan sejak
8 Sep 2026 isinya delapan nama untuk berkas 2026. Sempat ketinggalan satu jalan —
881 berkas tayang menyatakan lima kolom padahal barisnya delapan, tanpa satu pun
galat. Sekarang ada penjaga di dua bahasa yang menahan pengulangannya: uji bawaan
pemanen membandingkan `len(KOLOM)` dengan panjang baris hasil, dan uji sisi layar
membandingkan `KOLOM_BROKER.length` dengan panjang tuple `BarisBroker`. Berkas
tahun 2016–2025 masih lima kolom, dan kepala lima nama di situ **masih pernyataan
yang benar** — bukan ketinggalan.

**Jenis broker mengganti kurasi tangan sebagai sumber utama (#82).** Terukur
2026-08-03 atas 962 emiten: sumber menyebut 23 kode asing, daftar tangan
menyebut 17. Daftar tangan tetap ada sebagai cadangan untuk kode yang tak
muncul di rentang yang sedang dibaca. Kategori "Pemerintah" dibaca lokal di
layar yang cuma punya dua sisi, tapi nilainya disimpan apa adanya supaya
keputusan itu bisa diubah tanpa panen ulang.

## Stockbit — `keystats`, `emitten` (profil & info), Snips, dan endpoint yang belum terpecahkan

- **URL / endpoint:** `https://exodus.stockbit.com/keystats/<KODE>` (`panen_keystats_stockbit.py:49`); `https://exodus.stockbit.com/emitten/<KODE>` (`panen_profil_stockbit.py:45`, `panen_info_stockbit.py:52`); `https://snips.stockbit.com/sitemap.xml`, `/snips-terbaru`, `?format=json` (`panen_snips.py:13,44,116`)
- **Jenis:** API tidak resmi (token) · Snips: situs publik (Squarespace JSON)
- **Akses & batasan:** token akun. Keystats dan info dipanen **harian** lewat bat sore (keputusan Johan 13 Sep 2026, #182 A: rasio yang bergerak mengikuti harga dibaca dari keystats; log sore 11–12 Sep nol penolakan); profil tetap bulanan. Snips ikut `panen-kabar.yml` yang **belum pernah jalan sekalipun** sejak langkahnya ditambahkan 18 Agu.
- **Berkas lokal:** `keystats_stockbit/` (963), `profil_stockbit/` (963), `info_stockbit/` (963), `snips.json` (238, 14 Agu)
- **Dipakai untuk:** `profil_stockbit/` → Shareholders v2 (`brokerProfilKsei.ts:5,136`); `snips.json` → Beranda, Kabar Pasar; `keystats_stockbit/` → **tiga** halaman (Kuli Papan `kuliPapanData.ts:105` · Stock Detail `rasioTambahanKeystats.ts:134` · Berkas Emiten blok F `berkasRasio.ts:331`); `info_stockbit/` → **dua** halaman (Neo Papan `neoPapanData.ts:194` · Berkas Emiten blok G `BerkasEmiten.tsx:145`)
- **Catatan atas klaim lama bahwa keystats & info belum dibaca satu halaman pun.** Kalimat itu benar **saat ditulis** (commit `1baa42477`, 23 Agu **16:28**) dan berhenti benar **empat jam kemudian**: `kuliPapanData.ts` masuk 20:44 dan `neoPapanData.ts` 20:58 hari yang sama. Yang membuatnya bertahan sepekan bukan grep yang salah, melainkan **hasil grep yang dibekukan jadi fakta** — bukti "(grep `app/src` 23 Agu nol)" ikut tercetak di sebelahnya dan justru membuat kalimatnya terbaca sudah terverifikasi. Klaim "belum dipakai" berumur pendek di repo yang aktif; tulis tanggal pemeriksaannya, dan periksa ulang sebelum mengutipnya.
- **Bukti di kode:** baris di atas; inventaris endpoint lengkap + jebakan parameter: `docs/riset/stockbit-inventaris-endpoint.md` (22 Agu) dan `docs/riset/stockbit-chartbit-ohlcv.md`

| Tersedia (inventaris lengkap) | Diambil? | Alasan / bukti | Keputusan |
|---|---|---|---|
| keystats ±94 rasio (valuasi, profitabilitas, solvabilitas, per-saham, dividen) | ✅ dipanen, ✅ dipakai 3 halaman | Berkas Emiten blok F memajang keseluruhan 94-nya; Stock Detail & Kuli Papan mengambil sebagian | **masih belum diputuskan** — siapa sumber rasio *resmi*. Yang sudah jalan itu pemakaian **berdampingan**, bukan penggantian: yfinance tetap mengisi ruas ringkas `fundamental/`, keystats berdiri sendiri di halamannya |
| profil: pemegang saham, anak usaha | ✅ | Shareholders v2 | Johan (23 Agu) |
| info: keanggotaan indeks, notasi khusus, UMA | ✅ dipanen, ✅ dipakai 2 halaman | Neo Papan (indeks), Berkas Emiten blok G (notasi & UMA — dua bendera paling berbobot karena datang dari otoritas, bukan hitungan kita) | overlap `Remarks` IDX **masih belum diputuskan** |
| Snips: judul, tautan, waktu | ✅ | Kabar Pasar | Johan (14 Agu) |
| Top Broker level pasar (Stockbit) | ❓ | parameter belum terpecahkan | **belum diputuskan** |
| Laporan keuangan per periode (Stockbit) | ❓ | parameter belum terpecahkan; tumpang tindih XBRL IDX | **belum diputuskan** |
| Aksi korporasi | ❓ | parameter belum terpecahkan | **belum diputuskan** |
| Intraday | ❓ | parameter belum terpecahkan | **belum diputuskan** |
| Orderbook | ❌ | paywall Stockbit Pro | **belum diputuskan** (berbayar) |
| Fundachart | ❓ | parameter belum terpecahkan | **belum diputuskan** |
| `GET /seasonality/{kode}?year=N` — tabel musiman per bulan per tahun (up/down, rata-rata, probabilitas) | ❌ tidak diambil | terbukti hidup (`docs/riset/stockbit-inventaris-endpoint.md` 22 Agu); `year≤3` kosong | **belum diputuskan** — kandidat pengganti Yahoo bulanan di Seasonality |
| `GET /chartbit/initial/{kode}` (nama, bursa, zona waktu), `GET /search?keyword=&type=company` | ❌ | terbukti hidup, belum dibutuhkan | **belum diputuskan** |
| Endpoint yang 404 "Unrecognized Command" | — | daftar di `docs/riset/stockbit-inventaris-endpoint.md` | terbukti tidak ada |

## Yahoo Finance — `v8/finance/chart` dan pustaka `yfinance`

- **URL / endpoint:** `https://query1.finance.yahoo.com/v8/finance/chart/<KODE>.JK` (`panen_ohlc.py:99`, `panen_seasonality.py:83`, `seasonality_bakrie.py:74`, `lonjakan_bakrie.py:77`); `yfinance` (`fetch_fundamental.py`, `fetch_keuangan.py`)
- **Jenis:** API tidak resmi (chart) · pustaka pihak ketiga (yfinance) ke API yang sama
- **Akses & batasan:** bebas, jeda sopan, satu emiten = satu permintaan (962 permintaan untuk satu hari, vs IDX satu permintaan untuk semua). **`range=max` dengan `interval=1d` diturunkan diam-diam ke bulanan** → selalu `period1`/`period2`. Riwayat IDX di Yahoo praktis mulai ±2000, awal seri tiap emiten berbeda tanpa pola (ASII Okt 2000 padahal IPO 1990; ANTM kehilangan 8 tahun) — **kalimat "sejak IPO" dilarang di antarmuka**. Volume emiten 2,66% bar salah (terukur vs IDX); volume indeks dilaporkan dalam **lot**.
- **Berkas lokal:** `ohlc/` bagian Yahoo (tanggal tanpa Stockbit; cadangan asli `_arsip-mentah/ohlc-yahoo-sebelum-ganti-volume/`), `ihsg_harian.json` cadangan `^JKSE`, `seasonality/harga_bulanan.json` (titik tertua Agu 2000), `fundamental/` (965), `keuangan/` (646)
- **Dipakai untuk:** Seasonality (bulanan), Indeks Dunia (IHSG pra-2000 lewat J2), dan semua pemakai `ohlc/` (J1), Stock Detail/Sektor/Watchlist/Kalkulator/Aliran Asing lewat `fundamental/` (J4), PanelLaporanKeuangan lewat `keuangan/` (J5)
- **Bukti di kode:** baris di atas; `app/src/lib/seasonalityData.ts:26`, `stockDetailData.ts:7,217-239`

| Tersedia (inventaris lengkap) | Diambil? | Alasan / bukti | Keputusan |
|---|---|---|---|
| OHLCV harian (chart) | ✅ sebagai pengisi `ohlc/` | dulu utama; sekarang hanya tanggal tanpa Stockbit (J1) | **perlu keputusan ulang** (J1) |
| IHSG 1990–1999 | ✅ | Stockbit tidak punya pra-2000 (J2) | **perlu konfirmasi** (J2) |
| Penutupan bulanan (seasonality) | ✅ | `panen_seasonality.py` | Johan (15 Agu) — dengan catatan "bukan sejak IPO" |
| `info`: 15 ruas fundamental + rasio turunan (PER, PBV, ROE, Altman Z, F-Score, beta, target analis, median sektor) | ✅ | `fetch_fundamental.py`; rasio turunan inilah keunggulan Yahoo vs XBRL mentah | Johan (rencana 16 Agu: IDX untuk angka mentah, Yahoo untuk turunan) — **tapi sekarang tersaingi keystats Stockbit (J4)** |
| Laporan keuangan yfinance (646 emiten; `operating_cf` 80% kosong, `eps` 71% kosong) | ✅ | `fetch_keuangan.py` | **perlu keputusan**: masih dipakai atau diganti XBRL IDX sepenuhnya (J5) |
| `range=max` harian | ❌ | diturunkan ke bulanan diam-diam | terbukti — bukan keputusan |

## KSEI — Balancepos bulanan dan holding composition

- **URL / endpoint:** `https://web.ksei.co.id/Download/BalanceposEfek<YYYYMMDD>.zip` (`panen_ksei_balancepos.py:10`); `https://web.ksei.co.id/archive_download/holding_composition/` (`panen_ksei_balancepos.py:9`, `fetch_investor_map.py`)
- **Jenis:** dataset unduhan resmi (ZIP pipe-delimited bulanan; arsip komposisi)
- **Akses & batasan:** bebas (diuji rumahan); bulanan, bukan harian
- **Berkas lokal:** `kepemilikan/` (1.035 emiten, Jan 2020 → Jul 2026, 79 bulan, lokal & asing × 9 tipe investor), `investor_map.json` + `.meta.json`
- **Dipakai untuk:** Shareholders v2 (`brokerProfilKsei.ts:3,27`), Peta Investor (`petaInvestorData.ts:7,11,63`, `PetaInvestor.tsx:56`), `graphRender.ts:669`, `seasonality_bakrie.py`, `petakan_grup.py`
- **Bukti di kode:** baris di atas

| Tersedia (inventaris lengkap) | Diambil? | Alasan / bukti | Keputusan |
|---|---|---|---|
| Balancepos: lokal & asing × 9 tipe investor per emiten per bulan | ✅ | Shareholders v2 | Johan (21 Agu "Panen Lagi") — **`status-panen.md` perlu dikoreksi**: menulis "belum dipakai halaman mana pun" padahal dibaca `brokerProfilKsei.ts:27` |
| Holding composition | ✅ | Peta Investor | Johan |
| Arsip KSEI sebelum Jan 2020 | ❓ | belum diuji apakah tersedia | **belum diputuskan** |
| Berkas KSEI lain di halaman unduhan (mis. daftar efek, statistik investor) | ❓ | belum diinventaris | ❓ |

## Kabar — IPOT, Kontan, Google News

- **URL / endpoint:** IPOT `https://www.indopremier.com/ipotnews/nw-saham.php?level4=…` (`panen_kabar.py:281`, `panen_ipot_arsip.py:84`), `https://www.indopremier.com/module/newsresearch/ajax/ajax_generalNewsPagesMore.php` (`panen_kabar.py:245`); Kontan `https://investasi.kontan.co.id/rss` (`panen_kabar.py:452`); Google News `https://news.google.com/rss/search?q=…` dengan 3 kueri `saham IHSG when:1d`, `"Bursa Efek Indonesia" when:1d`, `emiten saham when:1d` (`panen_kabar.py:414`)
- **Jenis:** situs (scrape) · RSS · RSS publik
- **Akses & batasan:** IPOT mengabaikan parameter `halaman` (halaman 0/1/5/50 membalas 200 item yang sama) → pemanen berhenti kalau halaman **kembar persis**, bukan kalau "tak ada item baru" (tanpa ini: 1.000 permintaan 20 menit untuk nol hasil). Google News: kueri longgar (`bursa when:1d`, `saham`) sengaja TIDAK dipakai — menyeret bursa kerja/kripto/saham AS; **belum terbukti tembus dari IP datacenter GitHub**. Dedup dua lapis (dalam-sumber tautan+judul+waktu; lintas-sumber judul).
- **Berkas lokal:** `kabar.json` (1.487 item pada 6 Sep 2026 — jendela geser 7 hari, retensi khusus 60 hari untuk siaran pers BEI), `snips.json` (238 item, arsip 365 hari), `kabar-sumber-awan.json` (catatan sumber mana yang tembus dari awan), `ipot_arsip.json`
- **Dipakai untuk:** Kabar Pasar (`kabar.ts:94-100`), Beranda
- **Bukti di kode:** baris di atas

| Tersedia (inventaris lengkap) | Diambil? | Alasan / bukti | Keputusan |
|---|---|---|---|
| IPOT: judul, tautan, waktu, arsip lama | ✅ | Kabar Pasar | Johan |
| IPOT: isi artikel penuh | ❌ | hanya judul/tautan | **belum diputuskan** |
| Kontan RSS | ✅ | — | Johan |
| Google News 3 kueri | ✅ | 45 mentah → 40 unik (20 Agu) | Johan (20 Agu) |
| Google News per emiten (960 kueri) | ❌ | 960 permintaan/hari tak masuk akal | Johan (20 Agu, tercatat `panen-kabar.md`) |
| Sumber kabar lain (CNBC Indonesia, Bisnis, Investor Daily, emitennews) | ❓ | belum diuji | **belum diputuskan** |

### Jadwal panen — dan kapan kabarnya benar-benar TAMPIL (6 Sep 2026, antrean #9)

Asal: Johan — *"bukan aturan setiap panen langsung push"*, lalu keputusan
*"kerjakan #9 B"*.

| Jalur | Jadwal (WIB) | Jalan/hari |
|---|---|---|
| Awan `panen-kabar.yml` | 08:45 · 12:45 · 16:45 · 20:45 · 00:45 · 04:45 | **6** (dulu 12) |
| Rumahan `panen-kabar-rumah.yml` | 18:15 · 19:15 · 20:15, Sen–Sab | 3 (tidak diubah) |

**Panen = tampil.** Tiap jalan yang membawa perubahan langsung commit dan
push, dan halaman membaca berkas dari hasil deploy — jadi jeda panen adalah
jeda tampil. Sesudah keputusan B, kabar baru tertunda **paling lama 4 jam**
(dulu 2), dan commit kabar turun kira-kira separuh.

Yang **tidak** berubah, dan sempat disalahpahami sebagai masalahnya: penjaga
"commit cuma kalau berubah" sudah ada sejak awal di kedua alur
(`git diff --quiet` sebelum commit). Commit kabar yang ramai bukan commit
kosong — terukur 11–17 item kabar baru tiap jalan, dan 10 dari 53 commit pada
hari teramai (5 Sep). Karena itu yang disetel kepadatan panennya, bukan
penjaganya.

Mekanisme alternatif yang sempat dibangun (panen tetap 2 jam, dorong dijeda
2×/hari lewat simpanan cache antar-jalan) **tidak dipakai** — keputusan Johan
B. Ia menukar kebisingan git dengan kabar basi sampai 12 jam, dan menambah
satu tempat penyimpanan antar-jalan yang bisa hilang.

## indexalpha (`api.indexalpha.id`) — ❓ belum dipastikan

- **URL / endpoint:** `https://api.indexalpha.id` (`panen_broker_emiten.py:86`), token `INDEXALPHA_TOKEN=ia_live_…` dari dasbor indexalpha.id (`panen_broker_emiten.py:50`), dipilih lewat `--sumber indexalpha` (`:63`)
- **Jenis:** API pihak ketiga (kemungkinan berbayar — belum dipastikan)
- **Akses & batasan:** ❓ — skripnya menyediakan jalur ini sebagai alternatif `stockbit` untuk broker per emiten; tidak ada berkas keluaran yang bisa dilacak ke sumber ini
- **Berkas lokal:** tidak ditemukan
- **Dipakai untuk:** ❓ tidak ada halaman yang terlacak memakainya
- **Bukti di kode:** `scripts/panen_broker_emiten.py:22,50,63,86`

| Tersedia (inventaris lengkap) | Diambil? | Alasan / bukti | Keputusan |
|---|---|---|---|
| Broker per emiten (menurut tabel di kepala skrip) | ❓ | jalur ada di kode, pemakaian nyata tidak terlacak | **belum diputuskan** — perlu Johan konfirmasi apakah akun/token pernah ada |

## Tesis kontributor — tabel Supabase `tesis` (6 Sep 2026, antrean #3)

- **Sumber:** basis data Supabase proyek PAPAN, tabel `public.tesis`. Ditarik ke cakram oleh `scripts/tarik_tesis.py` (satu-satunya langkah berjaringan di rantai ini), dinilai `scripts/riset/nilai_tesis.py` (nol jaringan).
- **Akses & batasan:** kebijakan baca **publik** (keputusan Johan #1, 5 Sep 2026 — "halaman publik boleh membaca isi tesis"), jadi kunci anon sudah cukup dan **service key tidak pernah dipakai** pemanennya. Tulis hanya oleh pemiliknya sendiri, dan hanya kalau akunnya aktif + kuota harian belum habis.
- **Berkas lokal:** `tesis_masuk.json` (salinan mentah, **tidak dilacak git** — perantara yang bisa ditarik ulang; menyimpannya di riwayat publik berarti mengabadikan uuid penyetor tanpa alasan), `tesis_vonis.json` (ringkasan, ditulis ulang tiap jalan), `penilaian_tesis/<tgl>.json` (**sekali tulis**).
- **Dipakai untuk:** tab Tesis di `/admin`, tombol "Setor tesis" di Berkas Emiten; kelak jenjang kontributor.
- **Diverifikasi:** 6 Sep 2026 — rantainya jalan sampai ke ujung yang tersedia: `tarik_tesis.py` menjawab exit 2 dengan pesan "tabel belum ada" selama migrasinya belum diterapkan.

### Kamus ruas `tesis`

| Ruas | Arti | Kenapa begitu |
|---|---|---|
| `arah` | `naik` / `turun` | `turun` dinilai sebagai **cermin** (harga dibalik tanda), bukan lewat cabang perbandingan kedua — dua aturan yang harus dijaga tetap sama selamanya adalah dua aturan yang akan menyimpang |
| `tanggal_sinyal` | hari bursa yang barnya sudah final saat setor | hari sinyal **tidak** ikut dinilai; sebelum 16:45 WIB dipakai hari bursa sebelumnya, supaya tesis tak pernah bersandar pada bar yang masih bergerak |
| `masuk_bawah` · `masuk_atas` | area masuk (boleh sama = satu harga) | harga yang tak pernah masuk area = `tak_masuk`, dan itu **tetap** jadi penyebut akurasi — tanpanya asal-tembak jadi gratis |
| `target` · `stop` | target dan batas rugi | ditegakkan CHECK: `naik` → target di atas area, stop di bawahnya; `turun` sebaliknya |
| `horizon_hari` | 5 / 10 / 20 hari bursa | keputusan Johan #4 |
| `status` | `menunggu` → `menang`/`kalah`/`tak_masuk`/`menggantung`, atau `batal` | vonis ditulis hakim; `batal` hanya oleh penyetor dan hanya sebelum bursa berikutnya buka |
| `ambigu` | target DAN stop tersentuh di hari yang sama | dihitung **kalah**, ditandai di sini supaya besarnya pilihan itu kelihatan |
| `dinilai_pada` · `harga_akhir` · `hari_terpakai` | jejak penilaian | sekali tulis |

**Tiga penjaga yang tidak ada di tabel lain,** dan alasan masing-masing:

1. **Sekali tulis lewat pemicu, bukan cuma RLS.** RLS membatasi *siapa* yang menyunting, bukan *apa* yang boleh berubah — tanpa pemicu, pembatalan yang sah bisa dipakai menyelundupkan target baru ke baris yang sudah jadi rekam jejak.
2. **Batas pembatalan `batas_batal_tesis()`** = 09:00 WIB hari kerja berikutnya. Kalender libur bursa tak ada di basis data; memakai hari kerja membuat jendelanya lebih **pendek** dari kenyataan saat ada libur — arah yang aman, karena yang salah paling banter menolak pembatalan lebih awal, bukan membukanya sesudah harganya diketahui.
3. **Kuota ditegakkan basis data** (`sisa_kuota_tesis()` di policy INSERT), bukan cuma di layar. Yang cuma dijaga layar tidak dijaga.

**Penyebut akurasi** = tesis yang horizonnya sudah lewat (menang + kalah + tak masuk). Yang masih berjalan tidak dihitung — keputusan Johan #3: penyebut yang memuatnya menghukum penyetor yang rajin, bukan yang meleset.

## Setoran kontributor, Supabase, dan unggahan admin

- **URL / endpoint:** Supabase (`app/src/lib/supabaseSetoran.ts`; URL/kunci lewat env, tidak ditulis di sini); unggahan lewat halaman `/admin`
- **Jenis:** unggahan manusia (tangkapan layar broker summary per emiten dari aplikasi sekuritas) + basis data eksternal + kurasi admin
- **Akses & batasan:** akun admin; kualitas bergantung kontributor; IDX `GetBrokerSummary` tidak bisa menggantikannya (parameter emiten diabaikan) — sejak 23 Agu sebagian tergantikan Stockbit marketdetectors untuk 22 emiten gelombang 1
- **Berkas lokal:** Supabase (tabel setoran), `arus-pasar/keluaran/` (hasil `arus-pasar/build.py`), `data-idx/radar/r_YYMMDD.json` (Radar Unggah), `data-idx/radar/rbu/`
- **Dipakai untuk:** Deep Dive, Bulletin Arus Pasar, Kartu Analisa, Radar Watchlist, Forum/Feedback (konten pengguna)
- **Bukti di kode:** `app/src/lib/supabaseSetoran.ts:9`, `views/admin/KurasiSetoran.tsx:202,621`, `views/admin/RadarUnggah.tsx:83`, `views/dasbor/Bulletin.tsx:112-115`

| Tersedia (inventaris lengkap) | Diambil? | Alasan / bukti | Keputusan |
|---|---|---|---|
| Tangkapan layar broker per emiten + hasil kurasi | ✅ | satu-satunya sumber broker per emiten sebelum 23 Agu | Johan |
| Radar harian (unggahan admin) | ✅ | — | Johan |
| Penggantian setoran oleh Stockbit marketdetectors untuk emiten yang sudah dipanen | ❓ | belum diputuskan apakah setoran masih diperlukan untuk 22 emiten gelombang 1 | **belum diputuskan** |

## Keputusan "tidak diambil" / ganti sumber / jahit

| Sumber · ruas | Jenis keputusan | Alasan | Bukti (tabel pembanding / angka) | Diputuskan oleh | Tanggal |
|---|---|---|---|---|---|
| Stockbit marketdetectors · DOMESTIC | tidak diambil (turunan) | ALL − FOREIGN | BUMI 21 Agu 2026: beli 1.227.466.284.000 − 229.889.595.600 = 997.576.688.400 = DOMESTIC; jual 62.432.794 − 14.247.426 = 48.185.368 = DOMESTIC; diulang lewat API langsung 23 Agu 2026: ANTM & TLKM pada 21 Agu dan 14 Agu 2026 — 406 baris broker (beli + jual), **0 beda**, Σ lot dan Σ rupiah ALL − FOREIGN = DOMESTIC persis di keempat kasus (Johan: *"tidak hanya di BUMI coba test 2 emiten lagi"*) | terbukti turunan | 23 Agu 2026 |
| Stockbit marketdetectors · NET | diambil (bukan diturunkan) | dua percobaan turunan gagal | BUMI 9/80, BBCA 19/69, TPIA 19/74 broker cocok | agen, dicatat | 23 Agu 2026 |
| Stockbit marketdetectors · emiten 301–963 | ditunda | beban ≈ 31 hari | 12 × 1.309 × 961 | Johan | 23 Agu 2026 |
| IDX GetStockSummary · rupiah aliran asing | tidak disimpan | IDX tidak melaporkan rupiah; taksiran bukan data | — | agen, dicatat `sumber-data-harga.md` | 18 Agu 2026 |
| IDX GetStockSummary · `net` | tidak disimpan (turunan) | `beli − jual`, +15% berat tanpa informasi baru | — | terbukti turunan | 18 Agu 2026 |
| `ohlc/` · gabung Stockbit ∪ Yahoo (J1) | jahit | "lengkap" | harga 0,00% beda; volume Yahoo 2,66% salah; 30.245 bar hanya-Yahoo | **tafsir agen** atas kutipan Johan | 23 Agu 2026 — **perlu keputusan ulang Johan** |
| IHSG · Yahoo 1990–1999 + Stockbit 2000→ (J2) | jahit | Stockbit tidak punya pra-2000 | lot vs lembar rasio 100,00; 8.861 bar | agen, dilaporkan | 23 Agu 2026 — **perlu konfirmasi Johan** |
| `ohlc/` · volume Yahoo → Stockbit (J3) | timpa | volume Yahoo salah 2,66% | = IDX 100,00% | agen | 23 Agu 2026 — tercakup J1 |
| `fundamental/` · yfinance + IDX ListedShares + tambalan XBRL (J4) | jahit per ruas | ruas kosong ditambal | 154 emiten `eps` | agen | 17–18 Agu 2026 — **perlu keputusan Johan: sumber rasio resmi** |
| Stock Detail · gabung `keuangan_idx` + `keuangan` (J5) | jahit saat baca | — | tidak ada tabel pembanding | agen | — **perlu keputusan Johan** |
| `ihsg_harian` · cadangan Yahoo sementara (J6) | timpa sementara | PDF terbit sore | — | tercatat status-panen | 21 Agu 2026 — sah kalau ditandai di antarmuka |
| Kalender bursa + IHSG Seasonality Harian + riwayat IHSG Indeks Dunia · `ihsg_harian.json` → `ohlc/IHSG.json` (J19) | **rotasi pembaca** | `ihsg_harian.json` tertinggal sehari dari arsip harga IHSG | 8.876 lawan 8.876 tanggal identik 1990-04-06 s.d. 2026-09-14, selisih tutup maks 0,000046% | **Johan** (*"setujui #203 A dan ya #200 A susunan lima pintu"*, 15 Sep 2026 21:12 WIB, diteruskan pengawas) | 15 Sep 2026 |
| Semua pemilih rentang waktu · satu definisi hitungan dan satu daftar (J20) | **definisi tunggal** | kata yang sama dihitung enam cara berbeda di 23 pemilih | enumerasi `scratchpad/u209/enumerasi.md`; tabel angka lama → baru di jejak #569 | **Johan** (*"sesuai rekomendasimu saja, jika 5 hari di anggap 1 minggu ya 1 minggu saja"*, 15 Sep 2026 ~22:3x WIB, sesi Papan) | 15 Sep 2026 |
| Aliran asing rupiah · taksiran vs chartbit (J8) | **diganti 24 Agu 2026** | angka resmi sudah ada di `ohlcv_stockbit/` | taksiran meleset 1,33× kumulatif | Johan ("ok setuju") | selesai |
| Konvensi harga & volume · tersesuaikan vs apa adanya (J12) | **batas ditetapkan** | dua konvensi, dua-duanya benar; yang salah menyilangkannya | 936 emiten: 129.723/1.173.805 bar beda (11,05%), 167 emiten >5%; rasio pembeda BULAT (250·25·5·4·2); DSSA volume ×25 & harga ÷25 sampai Mar 2026 lalu 1,00 (pecah saham 1:25) | **Johan** (*"ok tulis"*) | 23 Agu 2026 |


## J8 · Aliran asing rupiah — Stockbit utama, IDX lembar dipertahankan (eksekusi 24 Agu 2026)

Asal: Johan 24 Agu 2026 — *"apakah data asing yang sudah terpasang bisa pakai data dari stockbit ? atau lebih lengkap dari IDX ?"* → *"ok setuju"*.

### Tiga sumber, tiga peran — jangan tertukar

| Sumber | Satuan | Cakupan waktu | Peran |
|---|---|---|---|
| IDX `GetStockSummary` → `asing/<KODE>.json` | **lembar** (`beli`/`jual`/`volume`), rupiah `value` = nilai transaksi pasar hari itu (BUKAN aliran asing) | 2020-01-02 → kini, 989 emiten | sumber LEMBAR resmi + pembanding silang — dipertahankan, tidak dibuang |
| Stockbit chartbit → `ohlcv_stockbit/<KODE>.json` (`foreignbuy`/`foreignsell`) | **rupiah**, langsung (bukan taksiran) | 2004-01-02 → kini, 963 emiten | sumber RUPIAH utama + riwayat sebelum 2020 |
| ~~taksiran lama (`flowNego.ts` `taksiranNetAsing`)~~ | rupiah, dihitung `net lembar × (value ÷ volume)` | — | **dihapus 24 Agu 2026** — miring +33% kumulatif atas 138 hari (galat searah, menumpuk), diganti angka Stockbit sebenarnya |

`foreignflow` (kolom ke-12 chartbit) itu **kumulatif** sejak awal deret, bukan net harian — selisih hariannya sama persis dengan `foreignbuy − foreignsell` (diverifikasi 621/621 hari BBCA 2024–2026 sebelum eksekusi ini). Dipakai: `foreignbuy − foreignsell` langsung; `foreignflow` tidak dibaca sama sekali.

### Bukti uji silang (sebelum eksekusi, dicatat sesi lain)

Cocok dengan bursa: uji silang 778 pasangan dari 30 emiten acak, median rasio Stockbit rupiah ÷ (lembar bursa × harga penutupan) = **0,9999**. Cakupan papan sama: median 1,0000 pada hari nego <10% (1.349 pasangan), 0,9996 pada hari nego >10% (105 pasangan) — kalau Stockbit reguler-saja, hari nego besar akan jatuh sistematis; tidak terjadi.

### Yang berubah di kode (24 Agu 2026)

- `app/src/lib/dasbor/aliranAsingRupiah.ts` (baru) — `netRupiahPeriode()` (net rupiah jendela N-hari) dan `kumulatifRupiah()` (running sum + penanda `jahitan`), murni dari `OhlcvKaya` (`ohlcvKaya.ts`, sudah ada, dipakai bareng Grafik Emiten — tidak diduplikasi).
- `app/src/lib/dasbor/flowNego.ts` — `taksiranNetAsing()`/`TaksiranAsing` **dihapus**.
- `app/src/components/dasbor/PanelAliranAsing.tsx` (Stock Detail) — kartu ringkas Rupiah 1/5/20 hari (baru, real), toggle grafik kumulatif Lembar/Rupiah, kolom "Net Rp" di tabel 15 hari, riwayat rupiah diperpanjang ke cakupan Stockbit (±2004 tergantung emiten) untuk preset "Semua".
- `app/src/views/dasbor/broker-summary/AsingEmiten.tsx` (Broker Summary tab Flow & Nego) — kartu Rupiah 5/10 hari real menggantikan taksiran; kosong (bukan taksiran) kalau harinya belum terpanen Stockbit.

### Penandaan jahitan di antarmuka

Bagian rupiah **sebelum tanggal awal cakupan bursa emiten itu** (`asing/<KODE>.json`, per-ticker — bukan tanggal global) tidak punya pembanding sumber kedua. Ditandai dua cara sekaligus di Panel Aliran Asing: garis kumulatif digambar **putus-putus** untuk titik di rentang itu (Chart.js `segment.borderDash`), dan teks di bawah grafik: *"Garis putus-putus (sebelum {tanggal} cuma dari satu sumber — belum ada pembanding resmi bursa untuk periode itu."* Kartu ringkas 5/10 hari (AsingEmiten) dan 1/5/20 hari (PanelAliranAsing) nyaris selalu berada di rentang terverifikasi (hari-hari terbaru), jadi jahitan praktis hanya relevan di grafik riwayat panjang.

### Kamus ruas baru

| Ruas kode | Sumber | Arti | Dibaca oleh |
|---|---|---|---|
| `NetRupiahPeriode.net/beli/jual` | `ohlcv_stockbit/<KODE>.json` kolom 9/10 (`foreignbuy`/`foreignsell`) | net/beli/jual asing rupiah jendela N hari TERSEDIA Stockbit s.d. tanggal tertentu | `AsingEmiten.tsx`, `PanelAliranAsing.tsx` |
| `TitikRupiah.kumulatif` | idem, running sum | net rupiah kumulatif dalam rentang preset grafik | `PanelAliranAsing.tsx` (chart) |
| `TitikRupiah.jahitan` | `bursaMulai` (`AsingData.mulai`, dari `asing/<KODE>.json`) dibandingkan tanggal titik | `true` = hari ini sebelum cakupan bursa emiten ybs → cuma satu sumber | dipakai untuk garis putus-putus + catatan teks |

Sapuan kebocoran (`grep -rniE 'getstocksummary|chartbit|foreignbuy|foreignsell|foreignflow|ohlcv_stockbit|data-idx/json'` atas berkas yang disentuh) — nol string endpoint/ruas mentah/jalur berkas di teks yang dirender; istilah di atas cuma di komentar kode dan dokumen ini (`docs/` tidak ikut terbit).

## J12 · Dua konvensi harga & volume — tersesuaikan vs apa adanya (ketetapan Johan, 23 Agu 2026)

Asal: Johan *"artinya data yang valid pakai data marketdetector yaa ?"* → *"ok tulis"* → *"masukkan di referensi proyek juga"*.

Jawabannya **bukan** "marketdetectors yang valid". Dua endpoint memakai konvensi berbeda dan **dua-duanya benar**; yang salah adalah memakai satu untuk pertanyaan milik yang lain.

| Endpoint / berkas | Konvensi | Cocok dengan bursa? |
|---|---|---|
| Stockbit chartbit → `ohlcv_stockbit/`, `ohlc/` | **tersesuaikan** ke aksi korporasi (harga dibagi, volume dikali faktor) | tidak, di emiten ber-aksi-korporasi |
| Stockbit marketdetectors → `_arsip-mentah/broker-harian/` | **apa adanya** saat itu | ya, 1,0000 persis |
| IDX `GetStockSummary` → `asing/` | **apa adanya** saat itu | ya (ia sendiri sumbernya) |

### Terukur 23 Agu 2026

Sapuan 936 emiten, chartbit vs angka bursa: **129.723 dari 1.173.805 bar berbeda >1% (11,05%)**, **167 emiten** dengan >5% barnya berbeda. Rasio pembedanya BULAT — 250,00 · 25,00 · 5,00 · 4,00 · 2,00 — karena itu faktor pemecahan saham, bukan sebaran galat.

Bukti telak pada DSSA (rasio per bulan, chartbit ÷ bursa):

| Bulan | Volume | Harga |
|---|---|---|
| 2025-05 … 2026-03 | ×25,00 | ÷25,00 (0,0400) |
| 2026-04 … 2026-08 | 1,00 | 1,00 |

Pecah saham 1:25 efektif April 2026. Chartbit menyesuaikan **keduanya**, jadi deretnya konsisten di dalam dirinya sendiri.

### Batas yang ditetapkan

- **`ohlc/` tetap tersesuaikan.** Memaksanya jadi angka apa adanya membuat DSSA terbaca **jatuh 96% dalam sehari** padahal cuma pecah saham — dan merusak tiap hitungan return lintas tahun di 167 emiten.
- **Perhitungan broker seluruhnya dari arsip broker.** Pembilang dan penyebut satu rumah, tak pernah bersilang.
- **`asing/` tetap angka bursa, dan JANGAN dibagi dengan volume `ohlc/`.**

### Gejala kalau dilanggar

Rasio yang **seragam**, bukan sebaran acak. BNBR terbaca 0,8511 selama 1.554 hari — di sisi beli DAN jual, pada hari dengan 65 broker maupun 2 broker. Daftar broker yang terpotong akan memberi gejala berbeda: kedua sisi tak sama, dan rasionya ikut jumlah broker.

### Tiga dugaan yang sudah gugur — jangan diulang dari nol

1. **Reguler vs nego** — gugur: reguler saja sudah cocok persis di 6 emiten pada 21 Agu 2026; menambah nego malah membuat BNBR 3,03×.
2. **Volume berasal dari Yahoo** — gugur: 6.333 dari 6.389 bar BNBR sama persis dengan Stockbit, hanya 30 dengan Yahoo.
3. **Aksi korporasi di jumlah saham** — gugur: `shareoutstanding` tetap 173.416.832.509 di kedua sisi tanggal patah.

Yang akhirnya memutuskan: wasit independen. Angka bursa di `asing/` cocok **1,0000** dengan endpoint broker, tidak dengan endpoint harga.

### Belum dikerjakan

Berkas faktor penyesuaian per emiten per tanggal (bisa dihitung dari rasio chartbit ÷ bursa, **nol jaringan**) supaya kedua konvensi bisa disandingkan kalau suatu saat perlu. Belum ada keputusan Johan untuk membuatnya.

## J16 · Lima rasio Stock Detail dirotasi ke Stockbit, Yahoo jadi cadangan bertanda (8 September 2026)

Asal: keputusan Johan 8 Sep 2026 atas tabel pembanding 12 ruas × 15 emiten (aturan 3c —
sumber terlengkap jadi utama, yang lama jadi cadangan bertanda, bukan dibuang).

### Yang dirotasi, dan kenapa hanya lima

Diukur ulang sebelum dipasang, 962 emiten, rasio nilai baru ÷ nilai lama:

| Rasio di layar | Median | p10 | p90 | Emiten dibanding |
|---|---:|---:|---:|---:|
| P/BV | 1,0084 | 0,9450 | 1,1680 | 954 |
| P/S (TTM) | 0,9998 | 0,8788 | 1,0692 | 867 |
| Asset Turnover | 1,0160 | 0,9396 | 1,2266 | 620 |
| Div Yield | 0,9823 | 0,8333 | 1,0500 | 409 |
| Altman Z-Score | 1,0016 | 0,6905 | 1,1042 | 571 |

Enam rasio lain (P/E, EPS, ROE, DER kuartalan, P/FCF, F-Score) **tidak** ikut dan tetap
memakai sumber lama: keduanya memakai laba TTM yang berbeda (satu emiten sampel berselisih
2,26× di EPS) dan F-Score berselisih sistematis — itu perbedaan definisi, bukan perbedaan
kesegaran, jadi menukarnya akan menggandakan laba di layar tanpa satu pun galat. Kelompok itu
menunggu keputusan definisi tersendiri. **Sejak 13 September 2026 P/E, EPS, ROE, dan earnings yield ikut dirotasi** sesudah definisi laba TTM diputuskan: lihat J17. DER kuartalan, P/FCF, dan F-Score tetap memakai sumber lama.

### Cakupan sesudah rotasi — 967 emiten

| Rasio di layar | Dari sumber utama | Dari cadangan | Kosong di dua-duanya | **Terisi berkat rotasi** |
|---|---:|---:|---:|---:|
| P/BV | 960 | 3 | 4 | 6 |
| P/S (TTM) | 908 | 50 | 9 | 41 |
| Asset Turnover | 898 | 17 | 52 | 278 |
| Div Yield | 411 | 0 | 556 | 2 |
| Altman Z-Score | 961 | 0 | 6 | 390 |

**717 sel yang sebelumnya kosong kini terisi**, dan 70 sel tetap hidup karena cadangan lama
dipertahankan. Altman Z-Score contoh paling terang: 390 emiten sebelumnya menampilkan "—".

### Penandaan di antarmuka

Angka yang jatuh ke cadangan diberi lencana `c` di sebelah kanannya, dengan keterangan hover
yang menyebut bahwa penyedia utama tidak memuat rasio itu untuk emiten tersebut. Angka dari
sumber utama **tidak** diberi tanda: memasang tanda di hampir tiap baris membuat tanda itu
berhenti dibaca, dan yang perlu dibedakan pembaca justru yang menyimpang. Lencana lama
("dihitung ulang dari ruas lain") tetap ikut tampil kalau angka lamanya yang tayang — merotasi
sebuah rasio tidak boleh diam-diam menghapus keterangan yang sudah terpasang di baris itu.

Pemilihan sumber ada di satu tempat (`app/src/lib/dasbor/rasioUtamaKeystats.ts`) dan dipakai
lewat satu komponen (`NilaiRotasi`) oleh keempat panel yang memuat kelima rasio ini. Menyalin
aturannya per panel akan melahirkan empat aturan yang bisa berbeda diam-diam.

### Batas yang tetap berlaku

Nol dari sumber utama dihitung sebagai nilai yang sah — rasio memang bisa nol, dan membuangnya
akan diam-diam memilih sumber lama untuk emiten yang angkanya justru benar-benar nol. Sumber
lama tidak dihapus dari berkas mana pun; ia tetap ada dan tetap dipakai untuk sepuluh ruas lain
di halaman yang sama.

## J17 · P/E, EPS, ROE, dan earnings yield dirotasi ke Stockbit, Yahoo jadi cadangan bertanda (13 September 2026)

Asal: keputusan Johan 13 Sep 2026 atas antrean #36 opsi 1, dikutip pengawas (sidik
PGW-0913-KERJAKAN-SEMUA): *"kerjakan semua sampai beres"*. Aturan 3c: sumber terlengkap jadi
utama, yang lama jadi cadangan bertanda. Kode: commit `1e7104424`.

### Kenapa keystats, dan wasitnya siapa

Wasitnya laporan keuangan resmi bursa (XBRL IDX): laba yang diatribusikan ke induk dibagi jumlah
saham tercatat di bursa. Diukur 13 Sep 2026 atas emiten yang TTM resminya lengkap (antrean #36):
EPS TTM keystats berada dalam ±5% dari angka resmi di 636 dari 725 emiten (87,7%), sumber lama di
479 dari 715 (67,0%). Beda keduanya soal definisi: keystats mengikuti laba yang diatribusikan,
termasuk pos yang tak berulang. Contoh UNVR (TTM s.d. 30 Jun 2026): EPS keystats 221,63, resmi
222,62, sumber lama 96,50. P/E UNVR karena itu 7,35 di keystats dan 16,89 di sumber lama. Risiko
yang diterima: emiten dengan laba tak berulang tampil murah.

### Nama rasio dan satuannya

| Rasio di layar | Nama di berkas keystats | Satuan keystats | Ruas lama (cadangan) | Satuan ruas lama |
|---|---|---|---|---|
| P/E (TTM) | `Current PE Ratio (TTM)` | kali | `pe` | kali |
| EPS (TTM) | `Current EPS (TTM)` | rupiah per saham | `eps` | rupiah per saham |
| ROE (TTM) | `Return on Equity (TTM)` | persen | `roe` | **rasio** (0,218 = 21,8%) |
| Earnings Yield | `Earnings Yield (TTM)` | persen | `earn_yield` | persen |

### Sebaran nilai keystats ÷ nilai lama

Diukur 13 Sep 2026 atas 968 emiten, hanya pasangan yang keduanya bukan nol dan bertanda sama:

| Rasio | Median | p10 | p90 | Emiten dibanding |
|---|---:|---:|---:|---:|
| P/E | 1,0006 | 0,8976 | 1,1737 | 605 |
| EPS | 1,0000 | 0,7696 | 1,3036 | 849 |
| ROE (lama × 100) | 0,9836 | 0,8160 | 1,2198 | 880 |
| Earnings Yield | 1,0000 | 0,8506 | 1,0808 | 601 |

Sebaran EPS lebih lebar daripada lima rasio J16. Sebabnya beda definisi laba di atas, bukan panen
yang rusak.

### Tiga aturan khusus, diukur sebelum dipasang

1. **ROE lama dikali 100** saat dipakai sebagai cadangan, di satu tempat (`pilihRasio`), supaya
   satuannya sama dengan keystats.
2. **ROE keystats 0,00% dibaca kosong.** Ada 49 emiten, semuanya tanpa EPS keystats dan ber-ROA
   keystats 0; 48 di antaranya punya ROE lama bukan nol. Nol di sini berarti "tak dihitung", jadi
   angka lama yang tayang, bertanda cadangan.
3. **P/E keystats nol atau negatif tampil kosong, tanpa jatuh ke sumber lama.** Ada 290 emiten ber-P/E
   keystats negatif: 289 ber-EPS negatif, satu (NASA) EPS keystats-nya kosong. Sumber lama tidak
   dipakai sebagai gantinya karena 42
   dari 290 masih memegang P/E positif yang basi (AKKU: P/E lama 336,28 padahal EPS keystats −4,07).
   Sumber lama sendiri juga tak pernah mengisi P/E saat EPS negatif.

### Cakupan sesudah rotasi — 968 emiten

| Rasio | Dari sumber utama | Kosong karena P/E negatif | Dari cadangan | Kosong di dua-duanya | Terisi berkat rotasi |
|---|---:|---:|---:|---:|---:|
| P/E | 622 | 290 | 31 | 25 | 17 |
| EPS | 910 | — | 53 | 5 | 5 |
| ROE | 913 | — | 49 (48 karena ROE keystats 0,00%) | 6 | 5 |
| Earnings Yield | 909 | — | 30 | 29 | 262 |

### Pembaca yang dirotasi

- **Stock Detail:** strip atas (P/E, Earnings Yield beserta EPS di bawahnya; P/S yang tertinggal dari
  J16; warna Div Yield), panel Valuasi, Per Saham, dan Efektivitas Manajemen; tab Valuasi (EPS
  bawaan kalkulator Graham, baris P/E dan ROE di Relative Valuation); Lima Langkah Uang (EPS dan
  rasio payout); tab Banding (baris ROE dan pilar Profitabilitas).
- **Tanya PAPAN:** jawaban valuasi (PER, ROE).
- **Kartu Analisa:** PER dan ROE. Kartu menyalin angka keystats saat dibangun
  (`scripts/riset/kartu_analisa.py`), jadi kartu yang dibangun sebelum 13 Sep 2026 menampilkan
  angka lama bertanda cadangan sampai pembangunan berikutnya.

Penandaan cadangan: lencana `c` (komponen `NilaiRotasi`), tanda `c` di Relative Valuation, penanda
di Lima Langkah Uang dan tab Banding, dan kalimat *"(PER, PBV, ROE dari sumber cadangan …)"* di
Tanya PAPAN. Gambar PNG tab Banding tidak ditandai.

### Sengaja tidak dirotasi

- **Median sektor dan P/E terhadap median sektor**: dihitung dari sumber lama atas seluruh emiten
  sektor. Membandingkan P/E keystats emiten dengan median sumber lama adalah batas yang diketahui;
  batas yang sama berlaku untuk P/B sejak J16.
- **P/E per tahun buku** (Valuasi Historis, "P/E sekarang" di tab Banding): harga dibagi EPS dasar
  tahun buku terakhir, definisi yang berbeda.
- **EPS per kuartal dan per tahun** (Kuartalan, Laporan Keuangan): angka per periode, bukan TTM.
- **P/E (Annualised), Forward P/E, EPS Forward**: bertanda sumber lama sejak #185; dua P/E dirotasi di J18
  (#189), EPS Forward tetap sumber lama.

### Temuan yang ikut diperbaiki

`pb_keystats` di berkas kartu tersimpan sebagai teks (`"2.88"`), sehingga P/BV Kartu Analisa selalu
jatuh ke cadangan sejak #143. Pembaca kini mengurai teks, dan pembangun kartu menulis angka.

## J18 · P/E (Annualised) dan Forward P/E dirotasi ke Stockbit; EPS Forward tetap sumber lama (14 September 2026)

Asal: keputusan Johan 14 Sep 2026 di sesi Papan atas antrean #189 opsi A: *"kerjakan semuanya"*. Aturan
3b dan 3c: tabel pembanding dulu (antrean #189), lalu sumber terlengkap jadi utama. Commit kodenya
dicatat di Papan Pekerjaan.

### Temuan yang menentukan bentuk rotasinya

Ruas lama `pe_annualised` bukan P/E annualised: nilainya identik dengan P/E TTM sumber lama di 596 dari
600 emiten (diukur 13 Sep 2026). Karena itu ruas ini dirotasi **tanpa cadangan**. Memakai angka lama
sebagai cadangan akan menampilkan P/E TTM di bawah label annualised. Forward P/E sumber lama memang
angka forward (yfinance `forwardPE`), jadi ia tetap dipakai sebagai cadangan bertanda. Keystats tidak
memuat EPS forward; yang ada `Current EPS (Annualised)`, konsep lain. EPS Forward karena itu tetap
sumber lama untuk semua emiten, bertanda `c` dengan keterangan "penyedia utama tidak memuat rasio ini".

### Nama rasio dan peran ruas lama

| Rasio di layar | Nama di berkas keystats | Satuan | Ruas lama | Peran ruas lama |
|---|---|---|---|---|
| P/E (Annualised) | `Current PE Ratio (Annualised)` | kali | `pe_annualised` | tidak dipakai (isinya P/E TTM) |
| Forward P/E | `Forward PE Ratio` | kali | `forward_pe` | cadangan bertanda |
| EPS Forward | tidak ada padanan | rupiah per saham | `eps_fwd` | satu-satunya sumber, bertanda |

### Sebaran nilai keystats ÷ nilai lama (13 Sep 2026)

| Rasio | Median | p10 | p90 | Emiten dibanding |
|---|---:|---:|---:|---:|
| P/E (Annualised) | 0,9635 | 0,4722 | 2,1053 | 532 |
| Forward P/E | 0,9814 | 0,3805 | 1,4301 | 106 |

Contoh: UNVR annualised keystats 10,47 lawan 16,89 (sama dengan P/E TTM lama); ANTM Forward P/E
keystats 7,13 lawan 23,08; SMGR 16,34 lawan 5,27.

### Aturan P/E negatif diperluas

P/E dari laba negatif tidak bermakna (J17 aturan 3). Sejak J18 aturan itu berlaku untuk ketiga P/E,
termasuk angka cadangan:

- P/E (Annualised) keystats nol atau negatif di 290 emiten: tampil kosong.
- Forward P/E sumber lama negatif di 4 emiten: BANK −216,67; GOTO −9,40; SMCB −33,33; WIKA −1,52. GOTO
  punya angka keystats, jadi angka itu yang tayang. Tiga lainnya kini tampil kosong tanpa tanda.
- Efek samping di P/E (TTM): CNTB, satu-satunya emiten ber-P/E lama ≤ 0 tanpa P/E keystats, kini tampil
  kosong, bukan angka cadangan.

### Cakupan sesudah rotasi — 966 emiten (14 Sep 2026)

| Rasio | Dari sumber utama | Kosong karena P/E negatif | Dari cadangan | Kosong di dua-duanya | Emiten yang menampilkan angka, sebelum → sesudah |
|---|---:|---:|---:|---:|---:|
| P/E (Annualised) | 671 | 290 | — | 5 | 600 → 671 |
| Forward P/E | 110 | 3 (angka cadangan) | 67 | 786 | 177 → 177 |

P/E (Annualised) hilang di 68 emiten yang dulu menampilkan angka lama: yang rugi menurut keystats,
ditambah TRAM dan CNTB yang tak punya angka keystats. Ruas itu muncul di 139 emiten yang dulu kosong.
Forward P/E hilang di 3 emiten (cadangan negatif) dan muncul di 3 (ALII, INET, MARK, hanya punya
keystats).

### Pembaca yang dirotasi

- **Stock Detail:** panel Valuasi, baris P/E (Annualised) dan Forward P/E (komponen `NilaiRotasi`),
  dan sub-baris *fwd* di sel P/E (TTM) strip atas. Baris EPS Forward di panel Per Saham tetap sumber
  lama bertanda `c`.

Sapuan `git grep -n -o -E ".{0,60}(forward_pe|pe_annualised|eps_fwd).{0,40}" -- app/src api` di luar
berkas uji menemukan tipe di `stockDetailData.ts`, tiga baris `KolomValuasi.tsx`, dan satu baris
`StockDetail.tsx` (strip atas). Sapuan pertama melewatkan baris strip itu karena keluarannya dipotong
170 karakter dan `forward_pe` ada di ujung baris; Pemeriksa Akhir yang menemukannya.

## J19 · Kalender bursa dan dua pembaca IHSG pindah ke arsip harga IHSG (15 September 2026)

**Keputusan Johan**, 15 Sep 2026 sekitar 21:12 WIB di sesi pengawas, diteruskan dengan sidik PGW-0915-JOHAN-203A-200A: *"setujui #203 A dan ya #200 A susunan lima pintu"*. Antrean #203.

**Sebab.** Sesudah panen 15 Sep, kalender bursa (`app/src/lib/tanggalBursa.ts`, diimpor 18 berkas), Seasonality Harian IHSG, dan riwayat IHSG panjang di Indeks Dunia masih berhenti di 14 Sep. Ketiganya membaca `ihsg_harian.json`: segmen Stockbit sampai 11 Sep, 14 Sep dari Yahoo, 15 Sep belum ada. `ohlc/IHSG.json` sudah sampai 15 Sep.

**Tabel pembanding** (Papan, 15 Sep 2026 malam, seluruh rentang yang dimiliki keduanya):

| Periode | Tanggal di `ihsg_harian.json` | Tanggal di `ohlc/IHSG.json` | Hanya di satu berkas | Hari selisih tutup > 0,01% | Selisih tutup maksimum |
|---|---:|---:|---:|---:|---:|
| 1990-04-06 – 1997-06-30 | 1.773 | 1.773 | 0 | 0 | 0% |
| 1997-07-01 – 2017-11-30 | 4.988 | 4.988 | 0 | 0 | 0% |
| 2017-12-01 – 2026-09-14 | 2.115 | 2.115 | 0 | 0 | 0,000046% |
| **Seluruhnya** | **8.876** | **8.876** | **0** | **0** | **0,000046%** |

`ohlc/IHSG.json` memuat satu hari lebih (15 Sep). Keduanya deret yang sama: Stockbit dengan kerangka Yahoo untuk tanggal yang tidak dimiliki Stockbit. Ukuran 486 KB lawan 362 KB; berkas yang sama sudah diunduh Panel Diary di Beranda.

**Yang berubah.** `tanggalBursa.ts` `muatDaftarHariBursa()` mengambil tanggal dari larik `d`; `SeasonalityHarian.tsx` membaca `ohlc/<KODE>.json` untuk IHSG juga; `IndeksDunia.tsx` riwayat panjang dari kolom tutup larik `d`. `ihsg_harian.json` **tidak dihapus** dan tetap ditulis `panen_ihsg.py` sebagai cadangan; pembacanya di skrip Python (mis. Kartu Analisa) tidak diubah.


## J20 · Satu definisi rentang waktu untuk semua pemilih (15 September 2026)

**Keputusan Johan**, 15 Sep 2026 sekitar 22:3x WIB di sesi Papan: *"sesuai rekomendasimu saja, jika 5 hari di anggap 1 minggu ya 1 minggu saja"*, menjawab lima pertanyaan antrean #209. Permintaan asalnya (sesi pengawas, ~21:50): *"sweep semua rentang waktu itu pakai dropdown, samakan semua mulai dari 1 hari, 5 hari, 2 minggu, 1 bulan, 3 bulan, 6 bulan, Year to Date, 1 tahun, 2 tahun"* dan (~21:55) *"beri opsi ekstra Semua"*.

**Sebab.** Enumerasi 15 Sep 2026 menemukan 23 pemilih rentang mundur dengan enam cara menghitung kata yang sama. "1 Bulan" berarti: 30 hari kalender lalu digeser ke hari bursa terakhir (`periode.ts`: Sektor, Top Stocks, Broker Dominan); 21 hari bursa terakhir (`rentang.ts`: Neo, Pantau); 30 hari kalender mentah (Aliran Asing, Broker Summary, Aliran Dana); 31 hari kalender dari bar terakhir (Grafik, Compare); satu bulan kalender (Aliran Investor); dan "3 Bulan" 90 hari di Screener lawan 91 di tempat lain.

**Daftar baku:** 1 Hari, 1 Minggu, 2 Minggu, 1 Bulan, 3 Bulan, 6 Bulan, YTD, 1 Tahun, 2 Tahun, ditambah Semua. "Hari Ini" dieja "1 Hari". MTD, WTD, 5 Hari, dan 3/5/10/20 Tahun dibuang. Opsi yang datanya tidak cukup tampil nonaktif. Kata dieja hanya di `LABEL_RENTANG`; daftar dan penyusunnya `RENTANG_BAKU` dan `opsiRentangBaku()`.

**Definisi tunggal** (`jendelaBaku()` di `app/src/lib/dasbor/periode.ts`):

| Label | Batas | Pembanding | Jendela |
|---|---|---|---|
| 1 Hari | sehari sebelum hari aktif | hari berdata sebelumnya | hari aktif saja |
| 1 Minggu · 2 Minggu | 7 · 14 hari kalender mundur | hari berdata terakhir pada atau sebelum batas | hari berdata sesudah pembanding sampai hari aktif |
| 1 · 3 · 6 Bulan | 30 · 91 · 182 hari kalender mundur | sama | sama |
| 1 · 2 Tahun | 365 · 730 hari kalender mundur | sama | sama |
| YTD | 31 Desember tahun lalu | hari berdata terakhir tahun lalu | sejak hari berdata pertama tahun berjalan |
| Semua | tidak ada | tidak ada | sejak hari berdata pertama |

Return dan perubahan persen memakai harga tutup **pembanding**. Penjumlahan (aliran asing, net broker), rata-rata, dan grafik memakai hari di **jendela**. Contoh: "1 Minggu" dari Selasa 15 Sep 2026 → pembanding Selasa 8 Sep, jendela Rabu 9 s.d. Selasa 15 Sep (lima hari bursa pergerakan).

**Pengecualian yang tidak disamakan** (bukan rentang mundur, keputusan yang sama butir 5): tahun awal Musiman, jenis edisi Statistik Berkala, jendela pekan Rotasi, tahun histori Neo Seasonality, jendela 2/3/10/20 hari Broker Stalker, dan Panel Diary pasar di Beranda (sembilan baris performa 1D sampai 5Y ditampilkan sekaligus dari ruas sumbernya, bukan pemilih yang bisa diklik; labelnya dari `LABEL_RENTANG`). **Perluasan 16 Sep 2026** (antrean #210 B dan #211 A atas KERJAKAN pengawas): Top Broker dan Rincian Broker membaca rentang pra-hitung yang kini ditulis dengan definisi yang sama lewat `scripts/jendela_baku.py` (cermin Python `jendelaBaku`); Top Broker punya kesembilan rentang plus Semua, Rincian Broker sembilan rentang tanpa Semua (pivot seluruh arsip terlalu berat tiap sore). Preset panjang Broker Stalker (3 Bulan, 6 Bulan, YTD, 1 Tahun, 2 Tahun, Semua) dihitung J20 lewat `batasKalenderBaku`; jendela 1-20 hari tetap. Definisi lama rollup Top Broker ternyata sudah setara, jadi angkanya tidak bergeser; 1 Tahun Stalker bergeser dari 252 hari bursa ke 239 hari.


## Inventaris ruas per berkas — jawaban untuk Johan 23 Agu 2026 (Stock Detail, OHLC/OHLCV, Broker Summary, metode panen)

Asal: Johan, 23 Agu 2026 — *"Data Fundamental yang ada di page stock detail dapat darimana mana saja? … Data OHLC … OHLCV … Broker Summary dapat darimana dan isinya apa saja? … metode panen apa saja darimana mana saja"*. Dibaca langsung dari berkas (`data-idx/json/*`, `_arsip-mentah/*`) dan kode (`app/src/**`) pada 23 Agu 2026 — bukan dari dokumen. "17 ruas reguler" = 17 kolom chartbit Stockbit; "12" = 12 kelompok keystats Stockbit (atau 12 varian broker).

### Fundamental di Stock Detail — berkas yang dibaca halaman

| Berkas | Sumber asal | Isi (ruas) | Rentang waktu | Dipakai Stock Detail untuk |
|---|---|---|---|---|
| `fundamental/<KODE>.json` (967) | **Yahoo `yfinance.info`** + turunan lokal + **IDX `ListedShares`** (`sinkron_emiten.py`) + tambalan dari `keuangan_idx` (`lengkapi_fundamental.py`, ruas turunan dicatat di `asal_turunan`, mis. `der`) + harga disegarkan dari `ohlc/` | 151 ruas: identitas, harga/52w/MA, valuasi (`pe pb ps peg ev_ebitda…`), per-saham (`eps bv fcf_ps`), solvabilitas, margin, growth, dividen (`div_history`), TTM (`ttm_*`), neraca terakhir (`lq_*`), kuartal `q_*`, tahunan `hist_*`, `price_perf` 28, turunan (`altman_z f_score roic roce`), median sektor | snapshot `updated` 2026-08-17; `hist_*` 2022–2025; `q_*` 2025–2026; `div_history` 2021–2026; harga 2026-08-21 | header, KolomValuasi, PanelValuasiInteraktif — 25 ruas dipakai: `shares pe eps roe pb payout_ratio npm dividend_yield bv roic roa ps opm market_cap gpm ev_ebitda sector_pe_median peg interest_coverage free_float_pct f_score der current_ratio beta altman_z` |
| `keuangan/<KODE>.json` (646) | **Yahoo `yfinance`** laporan keuangan | 15 ruas: `revenue cogs gross_profit operating_income net_income eps operating_cf investing_cf financing_cf free_cf total_assets total_liabilities equity total_debt cash` | kuartal 2024-12-31 → 2026-06-30 (6, diskret); tahunan 2021–2025 (5); `diperbarui` 2026-08-16 | PanelLaporanKeuangan (lewat `fundamentalGabungan.ts`) |
| `keuangan_idx/<KODE>.json` (949) | **IDX `GetFinancialReport` XLSX-XBRL** (`sumber: idx-xbrl`) | 15 ruas yang sama + `mata_uang`/`kurs_laporan` per periode | tahunan 2019–2025 (7); kuartal interim 2024-03-31 → 2026-06-30 (7, **kumulatif YTD**, didiskretkan saat dibaca); `diperbarui` 2026-08-20 | PanelLaporanKeuangan, `valuasi_historis` |
| `pengendali.json` | IDX XBRL sheet `1000000` | pemegang saham pengendali per emiten | panen 19–22 Agu | blok pengendali |
| `valuasi_historis.json` | ⚙️ turunan `keuangan_idx` + `ohlc/` | P/E & P/B per tahun buku, basis jumlah saham hari ini | 2019 → | PanelValuasiHistoris |
| `asing/<KODE>.json` (989) | **IDX `GetStockSummary`** | `tanggal beli jual volume value frekuensi` (lembar/rupiah) | 2020-01-02 → 2026-08-21 | panel asing |
| `emiten_sektor.json` | IDX `GetCompanyProfiles` | sektor/subsektor IDX-IC | 22 Agu | label sektor |

Stock Detail = **Yahoo + IDX**, dengan tambahan Stockbit sejak 24 Agu (`rasioTambahanKeystats.ts`). KSEI tidak dipakai di halaman ini. Isi tiap berkas Stockbit:

| Berkas Stockbit | Isi | Rentang |
|---|---|---|
| `keystats_stockbit/<KODE>.json` (963) | **94 rasio** dalam 12 kelompok: Current Valuation, Per Share, Solvency, Management Effectiveness, Profitability, Growth, Dividend, Market Rank, Income Statement, Balance Sheet, Cash Flow Statement, Price Performance; `financial_year_groups` per tahun Q1–Q4 + annualised + TTM; `most_recent_quarter` | snapshot 23 Agu 2026, Q2 2026 (30 Jun); riwayat per tahun di `financial_year_groups` |
| `profil_stockbit/<KODE>.json` (963) — Shareholders v2 | `shareholder` (13 ruas: percentage name value type nationality scripless scrip classification…), `subsidiary`, `key_executive`, `shareholder_one_percent`, `beneficiary`, `listing_information`, `history`, `background` | 23 Agu (dipakai hanya Shareholders v2) |
| `info_stockbit/<KODE>.json` (964) — Neo Papan, Berkas Emiten blok G | `indexes` (keanggotaan indeks), `notation`, `uma`, `corp_action`, `sector/sub_sector/industry`, `trading_limit_info`, `margin_info`, `day_trade_info` | 23 Agu |
| `profil/<KODE>.json` IDX (963) | `pemegang_saham` (+ flag `pengendali`), `anak_usaha`, `direksi`, `komisaris`, `komite_audit`, `kap`, `dividen`, `obligasi`, `papan`, `tanggal_tercatat` | 22 Agu |

Cara halaman menggabung (`fundamentalGabungan.ts`, aturan tertulis di kode): `keuangan` (Yahoo) menang kalau ada → padanan periode sama dari `fundamental` → TTM hanya di periode terbaru → IDX XBRL didiskretkan dulu (interim kumulatif: TLKM 1,96×, ASII 1,99× kalau tidak) → tiap angka bertanda asal (`keuangan / fundamental-kuartal / -tahunan / -ttm / -kini / idx / idx-kumulatif / yahoo`) dengan superscript + tooltip di `KolomLaporan.tsx`. Jahitan fundamental **ditandai per angka di antarmuka** — beda dari `ohlc/` yang tidak (J1).

### OHLC dan OHLCV — emiten + IHSG dua-duanya

| Berkas | Sumber | Kolom | Cakupan | Rentang | Pemakai |
|---|---|---|---|---|---|
| `ohlc/<KODE>.json` (963 emiten) | **Stockbit chartbit utama ∪ Yahoo** untuk tanggal tanpa Stockbit (`gabung_ohlc_stockbit.py`; volume Stockbit) | 6: `tanggal o h l c v` | emiten | BBCA 2004-01-02 → 2026-08-21: 5.537 bar = 5.483 Stockbit + 54 hanya-Yahoo | Grafik Emiten, Tanya PAPAN, Watchlist, Kartu, Screener, Seasonality Harian |
| `ohlc/IHSG.json` | **Yahoo 1990–1999 + Stockbit 2000→** (`jahit_ihsg.py`) | 6 | IHSG | 1990-04-06 → 2026-08-21, 8.861 bar | lewat `ihsg_ohlc_ringkas` |
| `ihsg_ohlc_ringkas.json` | potongan 250 hari terakhir dari `ohlc/IHSG` | 6 | IHSG | 2025-08-06 → 2026-08-21 | Beranda, Indeks Dunia |
| `ihsg_harian.json` | **Yahoo `^JKSE` saja** (potongan 5 tahun, `period1/2`) | `tutup`, `buka` per tanggal | IHSG | 1990-04-06 → 2026-08-21, 8.853 | Diary, Indeks Dunia, Seasonality Harian, `tanggalBursa`, Kartu |
| `ohlcv_stockbit/<KODE>.json` (963) + `ohlcv_stockbit/IHSG.json` | **Stockbit chartbit murni** | **17**: `tanggal unixdate open high low close volume value frequency foreignbuy foreignsell foreignflow dividend shareoutstanding soxclose freq_analyzer lot` | emiten + IHSG | 2004-01-02 → 2026-08-21 (BBCA 5.483 bar), dipanen 23 Agu | hanya Broker Summary v2; bahan `ohlc/` |
| `_arsip-mentah/ohlc-yahoo-sebelum-ganti-volume/` (964) | Yahoo asli sebelum ditimpa | 6 | emiten + IHSG | cadangan untuk membatalkan jahitan | — |

`foreignbuy/foreignsell` rupiah di 17 kolom itu **dibaca sejak 24 Agu 2026** (`ohlcvKaya.ts` → `aliranAsingRupiah.ts`) oleh Panel Aliran Asing Stock Detail dan tab Flow & Nego Broker Summary — taksiran lembar×harga (J8) dihapus. `foreignflow` (kumulatif) tetap tidak dipakai langsung — turunannya (`foreignbuy − foreignsell`) sudah identik dengan selisih harian `foreignflow`, jadi tak perlu dua sumber.

### Broker Summary — dari mana, isinya apa

| Berkas | Sumber | Isi | Cakupan & rentang | Pemakai |
|---|---|---|---|---|
| `broker/bs_YYMMDD.json` (757) | **IDX `GetBrokerSummary`** | 88 broker × 5 ruas `kode nama vol val frek` — **level pasar** (parameter emiten diabaikan) | 2023-06-15 → 2026-08-21 | Broker Summary v1, Top Broker, v2 Nego/Overview |
| `_arsip-mentah/broker-harian/<KODE>/<tgl>.<varian>.json` | **Stockbit `marketdetectors`**, mentah | per berkas: `broker_summary.brokers_buy/brokers_sell` **10 ruas** (`blot blotv bval bvalv netbs_broker_code netbs_buy_avg_price netbs_date netbs_stock_code type freq`) + `bandar_detector` **13 ruas** (`average avg avg5 broker_accdist number_broker_buysell top1 top3 top5 top10 total_buyer total_seller value volume`) | **27 emiten, 220.923 berkas, 12 varian/hari** — akhiran: `.json` (REGULER·ALL·GROSS), `.asing`, `.nego`, `.nego-asing`, `.tunai`, `.tunai-asing`, `.net`, `.net-asing`, `.net-nego`, `.net-nego-asing`, `.net-tunai`, `.net-tunai-asing`; AMMN 2023-07-07 →, BBCA ±1.026 hari | **belum ada halaman** — baru arsip |
| `broker_harian/<KODE>.json` (27) | olahan Stockbit, **hanya varian GROSS·reguler·ALL** | 5 kolom `broker beli_lot beli_nilai jual_lot jual_nilai` + `ringkas` 10 metrik (`n_beli n_jual total_lot total_nilai avg top1_pct top3_pct top5_pct accdist cocok_volume`) | jendela 20 hari: 2026-07-24 → 08-21 | bahan `broker_tahunan` |
| `broker_tahunan/<KODE>/<tahun>.json` | olahan Stockbit (`bangun_broker_tahunan.py`) | 5 kolom yang sama per hari + `ringkas` | **hanya BUMI**, 2017 → (11 berkas) | Broker Summary v2 (`brokerEmitenV2.ts:147`) |
| `kepemilikan/<KODE>.json` (1.036) | **KSEI Balancepos** bulanan | 22 kolom: `lembar_tercatat harga` + lokal × 9 tipe (IS CP PF IB ID MF SC FD OT) + total + asing × 9 + total | 2020-01-31 → 2026-07-31 (79 bulan; emiten baru lebih pendek) | Shareholders v2 |
| `profil_stockbit` → `shareholder` | Stockbit | 13 ruas per pemegang | 23 Agu | Shareholders v2 |
| setoran kontributor (Supabase) | tangkapan layar aplikasi sekuritas | broker per emiten hasil kurasi | berjalan | Deep Dive, Kartu |
| `_arsip-mentah/broker-emiten/stockbit/` (38) | `panen_broker_emiten.py` per rentang tanggal | mentah `bandar_detector` + `broker_summary` | ARCI dkk, Agu 2026 | — |

Temuan: 11 dari 12 varian (NEGO, TUNAI, FOREIGN, NET) **baru di arsip mentah**, belum diolah ke JSON yang dibaca halaman; `broker_tahunan` baru BUMI, jadi riwayat v2 efektif satu emiten; `broker_harian` jendela 20 hari, bukan riwayat.

### Metode panen

| Metode | Sumber | Skrip | Pemicu / jadwal | Jalan di |
|---|---|---|---|---|
| API JSON situs dengan User-Agent peramban + jeda (`idx_net.get`) | IDX `GetStockSummary`, `GetBrokerSummary`, `GetFinancialReport`+XLSX, `GetCompanyProfiles(Detail)`, berita/pengumuman | `panen_asing.py`, `sinkron_emiten.py`, `fetch_broker_summary.py`, `panen_keuangan_idx.py`, `panen_profil_idx.py`, `panen_sektor_idx.py`, `panen_kabar.py` | `panen-harian-rumah.yml` (self-hosted, Sen–Jum 18:30 WIB: daftar emiten → OHLC → asing → segarkan harga → broker pasar → broker per emiten 12 varian → kartu → kandidat deep dive → valuasi → seasonality); `panen-kabar-rumah.yml` tiap 2 jam; `scripts/jalankan/JALANKAN_OTOMATIS.bat` [1–8]; manual "Panen Lagi" | IP rumahan wajib — datacenter 403 |
| Unduh PDF resmi + parse | IDX statistik harian/mingguan/bulanan | `download_idx.py`, `parse_idx_pdf.py`, `parse_idx_weekly.py`, `parse_idx_monthly.py` | `update.yml` (ubuntu, 21:00/23:00/01:00 WIB, + cadangan IHSG Yahoo), `update-rumah.yml` (22:00/02:00), bat [1–3] | awan + rumahan |
| API dengan token login akun (`stockbit_token.py` refresh) | Stockbit `chartbit`, `marketdetectors`, `keystats`, `emitten` | `panen_ohlcv_stockbit.py`, `panen_broker_harian.py` / `backfill_broker_massal.py --paralel 12`, `panen_keystats_stockbit.py`, `panen_profil_stockbit.py`, `panen_info_stockbit.py` | "Panen Lagi"; langkah 3d CI rumahan (harian); ohlcv/keystats/profil/info berkala, bukan harian (churn git ±101 MB/hari) | rumahan |
| Scrape HTML / JSON situs | IPOT (HTML + ajax), Stockbit Snips (Squarespace `?format=json`, sitemap) | `panen_kabar.py`, `panen_ipot_arsip.py`, `panen_snips.py` | `panen-kabar.yml` (ubuntu, tiap 2 jam) — Snips belum pernah jalan | awan |
| RSS | Kontan, Google News (3 kueri, dedup 2 lapis) | `panen_kabar.py` | tiap 2 jam | awan/rumahan |
| API Yahoo chart (`period1/period2`, potongan 5 tahun) | OHLC emiten (pengisi), IHSG 1990–1999, `^JKSE`, bulanan | `panen_ohlc.py`, `panen_ihsg.py`, `panen_seasonality.py` | bat [5/8], `update.yml` cadangan | bebas |
| Pustaka `yfinance` | `info` + laporan keuangan | `fetch_fundamental.py`, `fetch_keuangan.py`, lalu `lengkapi_fundamental.py` | `update-fundamental.yml` (ubuntu, akhir bulan) | awan |
| Unduh ZIP bulanan | KSEI Balancepos, holding composition | `panen_ksei_balancepos.py`, `fetch_investor_map.py` | manual | bebas |
| Turunan lokal, nol jaringan | gabung/jahit/diskret/valuasi/kartu/screener | `gabung_ohlc_stockbit.py`, `ganti_volume_ohlc.py`, `jahit_ihsg.py`, `turunkan_kuartal_diskret.py`, `panen_pembanding.py --semua-arsip`, `bangun_broker_tahunan.py`, `bangun_aliran_investor.py`, `hitung_valuasi_historis.py`, `kartu_analisa.py`, `bangun-screener.mjs`, `pola-screener.ts`, `petakan_grup.py` | sesudah pemanen | lokal |
| Unggahan manusia | setoran tangkapan layar, Radar `r_YYMMDD.json`, unggah PDF harian | halaman `/admin` → Supabase / `data-idx/radar/` | kapan pun | — |
| Arsip mentah dibaca dulu | `_arsip-mentah/` 20 folder (±240 rb berkas: asing 1.732 gz, broker-harian 220.923, keuangan_idx 9.786, ksei 79 zip, ohlc-yahoo 964, …) | semua pemanen (`--dari-arsip`) | menambah ruas tanpa jaringan | lokal |


## Matriks sumber — Stockbit menang di mana, duplikasi per halaman, dan usulan kanonik (23 Agu 2026)

Asal: Johan, 23 Agu 2026 — *"menurut kmu data stockbit menang dimana saja? dibanding Yahoo Finance, IDX, dan KSEI — supaya proyek PAPAN ini jelas data-datanya tidak setiap page inject dari data yang berbeda padahal itu 1 data jadi 2 sumber"* · *"bisa jadi campur aduk yang nanti nya cuman panen data lengkap tapi tidak di inject ke halaman yang tepat"*.

Verifikasi riwayat (bar pertama, dibaca dari berkas): ASII Stockbit 2000-10-17 = Yahoo Okt 2000; AALI 2001-04-05 = Yahoo Apr 2001; ANTM Stockbit 2004-01-02 vs Yahoo Sep 2005; BBCA 2004-01-02 vs Jun 2004; **ABDA Yahoo Okt 2001 lebih tua dari Stockbit 2003-01-01**; IHSG Stockbit 1997-07-01 (7.050 bar) vs Yahoo 1990-04-06 (8.853). Arsip Yahoo harian lokal hanya 2016-08-10→ (2.471 bar). **Diuji langsung ke API Stockbit 23 Agu 2026** (token akun, `to=1980-01-01`, `limit=0`, dari sesi AI Skill): ABDA 5.744 bar pertama 2003-01-01, IHSG 7.050 bar pertama 1997-07-01, ASII 6.320 bar pertama 2000-10-17 — **identik dengan arsip**, jadi kedalaman itu batas server Stockbit, bukan sisa panen. Jebakan lama sudah ditutup: lantai `to=2000-01-01` pernah memotong IHSG 7.050 → 6.426 bar (624 bar hilang karena parameter sendiri), lantai sekarang 1980-01-01 (`panen_ohlcv_stockbit.py:50-56`). Kesimpulan: Stockbit menang karena ISI (17 kolom, volume = IDX 100,00%, rupiah asing, saham beredar per hari), bukan karena selalu lebih panjang — Yahoo tetap sah sebagai jahitan pra-Stockbit per emiten yang memang butuh.

### A. Pemenang per jenis data

| Data | Stockbit | Yahoo Finance | IDX | KSEI | Pemenang → cadangan |
|---|---|---|---|---|---|
| OHLCV emiten harian | chartbit **17 kolom** (o h l c v, value, frequency, foreignbuy/sell/flow rupiah, dividend, shareoutstanding, soxclose, lot); riwayat 2000–2004→; volume = IDX 100,00% | 6 kolom; arsip kita 2016→; volume 2,66% bar salah; sebagian emiten lebih tua (ABDA 2001) | `GetStockSummary` ±32 ruas resmi, tapi 2020→, Open bolong, satu permintaan = seluruh pasar | — | **Stockbit** → Yahoo hanya hari/periode yang tidak ada di Stockbit (ditandai); IDX untuk ruas yang Stockbit tak punya (bid/offer, nonregular, tradeable shares) + pembanding resmi |
| IHSG harian | 1997-07-01→, 7.050 bar, volume lembar | 1990-04-06→, 8.853 bar, volume lot, 0 pra-1997 | PDF harian: penutupan resmi, arsip 2026-01-07→ (146 hari) | — | **Stockbit 1997→** → Yahoo hanya 1990–Jun 1997; IDX PDF angka resmi penutupan. ⚠️ jahitan sekarang memakai Yahoo sampai 1999 padahal Stockbit mulai 1997 — alasannya perlu dicek |
| Aliran asing | `foreignbuy/foreignsell/foreignflow` **rupiah** per bar, 2004→ | — | lembar, 2020→, resmi | — | **Stockbit** → IDX lembar pembanding/porsi volume |
| Broker per emiten | `marketdetectors` **12 varian**, 10 ruas broker + 13 ruas bandar_detector, 2017→ | — | tidak ada (parameter emiten diabaikan) | — | **Stockbit satu-satunya** → setoran kontributor |
| Broker level pasar | Top Broker belum terpecahkan | — | `GetBrokerSummary`: **daftar broker + agregat saja** (88 broker × vol/val/frek, 2023-06→) — tanpa isi per emiten | — | **IDX** untuk agregat pasar; **isi broker = Stockbit** (Johan 23 Agu: *"IDX menyediakan data broker SAJA tanpa isi"*) |
| Rasio fundamental siap pakai | keystats **94 rasio** per kuartal + TTM + annualised: valuasi, per-saham, solvabilitas, **bank (NPL, CAR, LDR, CASA, NIM, cost of credit)**, efektivitas, growth, dividen, **rank pasar & median IHSG**, price returns 1W–10Y | ±60 ruas (sebagian dihitung lokal), berlubang; unik: target analis, rekomendasi, beta, insider/institusi | bukan rasio — angka mentah | — | **Stockbit** → Yahoo hanya ruas yang Stockbit tak punya |
| Laporan keuangan per periode | Income/Balance/Cash Flow per kuartal **diskret** + TTM | 2021→ tahunan, 6 kuartal, 646 emiten, berlubang | XBRL **resmi**, 2019→, 777 emiten, ratusan pos, mata uang per periode, interim kumulatif | — | **IDX XBRL** (parsing resmi) = utama → **ditambal Stockbit** untuk periode/ruas yang kosong; kedalaman Stockbit lewat keystats **hanya 3 ruas (Net Income, EPS, Revenue) × 2024–2026** (diuji 5 emiten) — 2019→ hanya mungkin lewat `/findata-view/company/financial` yang parameternya belum terpecahkan; Yahoo terakhir (Johan 23 Agu) |
| Pemegang saham & anak usaha | profil: shareholder 13 ruas, >1%, beneficiary, subsidiary, key_executive | — | profil: pengendali resmi, direksi, komisaris, komite audit, KAP, dividen, obligasi, papan, tanggal tercatat; XBRL sheet 1000000 | — | **Stockbit** detail → **IDX** status resmi & tata kelola |
| Kepemilikan per tipe investor | — | — | — | Balancepos 22 kolom, 9 tipe × lokal/asing, bulanan 2020→ | **KSEI satu-satunya** |
| Indeks, notasi, UMA, aksi korporasi | info: `indexes`, `notation`, `uma`, `corp_action`, margin/day-trade | — | `Remarks` (tidak diambil) | — | **Stockbit** → IDX Remarks |
| Saham beredar | per hari (`shareoutstanding`) 2004→ | snapshot | `ListedShares` resmi harian 2020→ | — | **IDX** hari ini → **Stockbit** riwayat harian |
| Statistik pasar (breadth, nilai/frekuensi, top stocks, mingguan/bulanan) | chartbit se-pasar bisa diturunkan: breadth (naik/turun), Σ value/volume/frequency, top stocks by value — sejak 2004 | — | PDF resmi, arsip 2026-01-07→ | — | **IDX PDF resmi** = utama → **dilengkapi turunan Stockbit** untuk riwayat pra-2026 dan ruas yang PDF tak punya (Johan 23 Agu: *"bisa di lengkapi datanya dengan OHLC dari Stockbit"*) |
| Seasonality | endpoint `/seasonality/{kode}?year=N` (tabel musiman per bulan per tahun, up/down, rata-rata, probabilitas) **atau** turunan chartbit harian 2000→ | bulanan `range=max` (mulai ±2000, jebakan resolusi) | — | — | **Stockbit penuh** (Johan 23 Agu: *"mestinya lengkap dari stockbit jadi data nya"*); Yahoo bulanan dilepas jadi cadangan |
| Dividen | `dividend` per bar + grup Dividend keystats | `div_history` 2021→ | profil `dividen` | — | ❓ belum diuji — IDX resmi, Stockbit/Yahoo pembanding |
| Kabar | Snips saja | — | berita + pengumuman resmi | — | IDX + IPOT/Kontan/Google — bukan ranah Stockbit |

### B. "Satu data, dua sumber" yang sekarang terjadi di halaman

| Data | Rumah sekarang (sumber) | Halaman yang membacanya | Akibat |
|---|---|---|---|
| Harga terakhir | `fundamental.last_price` (Yahoo, disegarkan dari ohlc) · `harga_terakhir.json` · bar terakhir `ohlc/` · `ohlcv_stockbit` · `info_stockbit.price` · `kartu.harga` | Stock Detail · Watchlist/Kalkulator · Grafik · v2 · — · Kartu | 6 rumah untuk satu angka |
| IHSG | `ihsg_harian.json` (Yahoo murni) · `ohlc/IHSG` → `ihsg_ohlc_ringkas` (jahitan) · `index.json` (IDX PDF) | Diary, Seasonality Harian, `tanggalBursa`, Kartu · Beranda, Indeks Dunia · Statistik, Radar, Bulletin | tiga IHSG berbeda di tiga halaman |
| Saham beredar | `fundamental.shares` · `daftar_emiten` (IDX) · `ohlcv.shareoutstanding` · keystats | Stock Detail · kamusEmiten · v2 · — | market cap bisa beda antar halaman |
| Sektor | `fundamental.sector` (Yahoo) · `emiten_sektor` (IDX-IC) · `info_stockbit.sector` | Stock Detail header · Stock Detail/Kartu label · — | dua taksonomi di satu halaman |
| Pemegang saham | `pengendali.json` (XBRL) · `profil_stockbit` · `profil` IDX · `kepemilikan` KSEI | Stock Detail · Shareholders v2 · — · Shareholders v2 | Stock Detail dan v2 memakai sumber berbeda |
| Aliran asing | ~~`asing/` lembar IDX (taksiran rupiah meleset 1,33×)~~ **selesai 24 Agu 2026** — lembar `asing/` + rupiah `ohlcv_stockbit` dibaca bareng, lihat §J8 | Stock Detail (Panel Aliran Asing), Broker Summary (AsingEmiten) — sudah pakai angka resmi; Aliran Asing `/aliran-asing` & Grafik belum disentuh (di luar lingkup eksekusi ini) | — |
| Laporan keuangan | `keuangan` Yahoo + `keuangan_idx` XBRL digabung · keystats | Stock Detail · — | gabungan ditandai per angka (baik), sumber ketiga menganggur |
| Broker per emiten | setoran kontributor · `broker_tahunan` Stockbit (BUMI) · arsip 12 varian 27 emiten | Deep Dive/Kartu · v2 · — | v2 hanya BUMI; arsip 220.923 berkas belum diolah |

### C. Usulan matriks kanonik — satu data, satu berkas, satu sumber utama, semua halaman membaca itu

| Dataset | Berkas kanonik (usulan) | Sumber utama | Cadangan (ditandai) | Halaman yang dialihkan |
|---|---|---|---|---|
| OHLCV emiten | `ohlc/<KODE>.json` dibangun dari `ohlcv_stockbit` (6 kolom + tanda sumber per bar; ruas tambahan tetap di `ohlcv_stockbit`) | Stockbit | Yahoo hanya tanggal tanpa Stockbit | semua pemakai `ohlc/`; v2 tetap baca ohlcv |
| IHSG | `ohlc/IHSG.json` (Stockbit 1997→ + Yahoo 1990–1997) → `ihsg_harian.json` diturunkan dari sini | Stockbit | Yahoo pra-1997; IDX PDF penutupan resmi | Diary, Seasonality Harian, tanggalBursa, Kartu |
| Harga terakhir | `harga_terakhir.json` diturunkan dari bar terakhir kanonik | Stockbit (lewat ohlc) | — | Stock Detail header, Watchlist, Kalkulator, Kartu |
| Aliran asing | **sebagian selesai 24 Agu 2026** (Stock Detail + AsingEmiten, lihat §J8) — dibaca bareng saat render (`asing/` + `ohlcv_stockbit/`), bukan digabung jadi satu berkas fisik; `/aliran-asing` & Grafik Emiten belum dialihkan | Stockbit rupiah | IDX lembar (tetap disimpan) | Stock Detail, Broker Summary — Aliran Asing & Grafik masih lama |
| Rasio fundamental | `fundamental/<KODE>.json` dipetakan dari keystats (94 → ruas halaman) | Stockbit | Yahoo untuk target/rekomendasi/beta/insider; IDX ListedShares | Stock Detail, Sektor, Aliran Asing, Watchlist, Kalkulator, Screener, Kartu |
| Laporan keuangan | `keuangan_idx/` (XBRL resmi diparsing) | IDX | **Stockbit** menambal periode/ruas kosong (keystats: 3 ruas × 2024–2026; lebih dalam hanya kalau `/findata-view` terpecahkan); Yahoo terakhir | Stock Detail PanelLaporanKeuangan |
| Saham beredar & sektor | `daftar_emiten.json` (IDX ListedShares + sektor IDX-IC) | IDX | Stockbit riwayat harian | Stock Detail header |
| Pemegang saham | satu berkas gabungan per emiten: pengendali (IDX resmi) + daftar Stockbit + KSEI per tipe | IDX resmi + Stockbit detail | — | Stock Detail, Shareholders v2 |
| Broker per emiten | `broker_harian/<KODE>.json` diolah dari arsip **12 varian**, semua emiten yang sudah dipanen | Stockbit | setoran kontributor | Broker Summary v2, Deep Dive, Kartu |
| Broker pasar | `broker/` | IDX | PDF | Broker Summary, Top Broker |
| Statistik pasar | `index.json`, `ds_*`, `ws_*`, `ms_*` | IDX PDF | turunan Stockbit chartbit se-pasar (breadth, Σ nilai/volume/frekuensi, top stocks) untuk riwayat pra-2026 & ruas tambahan | tetap |
| Seasonality | `seasonality/` dibangun dari Stockbit (`/seasonality` atau turunan chartbit 2000→) | Stockbit | Yahoo bulanan | Seasonality, Seasonality Harian, Komparasi |
| Kepemilikan tipe investor | `kepemilikan/` | KSEI | — | Shareholders v2 (+ Stock Detail kalau diputuskan) |
| Info/notasi/UMA/indeks | `info_stockbit/` → dipakai halaman | Stockbit | IDX Remarks | Stock Detail, Screener (belum ada) |

Prinsip: satu berkas kanonik per dataset, semua halaman membaca itu; sumber utama = yang terlengkap; cadangan hanya mengisi lubang dan selalu ditandai di berkas dan di antarmuka. Ini analisa dan usulan dari sesi AI Skill — eksekusinya (tabel pembanding angka, pemetaan 94 rasio → ruas halaman, pengalihan halaman) milik sesi Papan Trading setelah Johan menyetujui di sesi itu.


## Kamus ruas — arti tiap ruas dan data apa yang dihasilkannya (23 Agu 2026)

Asal: Johan, 23 Agu 2026 — *"saya gak dapat detail nya 12 varian itu apa saja, 10 ruas apa saja, 13 ruas apa, ada yang 17 ruas apa saja? dari ruas-ruas itu menghasilkan data apa saja itu yang belum terjelaskan detil"*. Semua arti di bawah dibuktikan dari nilai di berkas mentah (`_arsip-mentah/broker-harian/BBCA/2024-08-27*.json`, `2026-08-21*.json`; `ohlcv_stockbit/BBCA.json` bar 21 Agu 2026; `keystats_stockbit/BBCA.json`; `_arsip-mentah/asing/2026/20260821.json.gz`) — yang belum terbaca ditandai ❓, bukan ditebak.

### 12 varian broker per emiten — Stockbit `marketdetectors`

Tiga parameter permintaan: papan `market_board` (REGULER / NEGO / TUNAI) × investor `investor_type` (ALL / FOREIGN; DOMESTIC tidak dipanen karena = ALL − FOREIGN, terbukti) × transaksi `transaction_type` (GROSS / NET). Tiap hari-emiten = 12 berkas di `_arsip-mentah/broker-harian/<KODE>/<tanggal><akhiran>.json`.

| # | Papan | Investor | Transaksi | Akhiran arsip | Artinya & yang dihasilkan (contoh BBCA 27 Agu 2024) |
|---|---|---|---|---|---|
| 1 | REGULER | ALL | GROSS | `.json` | pasar reguler, semua investor, beli & jual dihitung terpisah — broker bisa di dua sisi (62 beli / 40 jual, 39 di keduanya). Σ beli_lot × 100 = Volume IDX tepat (`cocok_volume` 1,0000). Satu-satunya varian yang sudah diolah ke `broker_harian/` dan halaman |
| 2 | REGULER | FOREIGN | GROSS | `.asing.json` | transaksi investor asing saja → aliran asing per broker |
| 3 | NEGO | ALL | GROSS | `.nego.json` | pasar negosiasi (blok/crossing; 7 beli / 7 jual, `freq` 1) → transaksi besar di luar antrean |
| 4 | NEGO | FOREIGN | GROSS | `.nego-asing.json` | negosiasi oleh asing |
| 5 | TUNAI | ALL | GROSS | `.tunai.json` | pasar tunai (T+0); sering kosong (BBCA 27 Agu 2024: 0 baris) tapi TPIA/BUMI kadang berisi — alasan tetap dipanen |
| 6 | TUNAI | FOREIGN | GROSS | `.tunai-asing.json` | tunai oleh asing |
| 7 | REGULER | ALL | NET | `.net.json` | beli dikurangi jual per broker; broker hanya di satu sisi (55 net buyer / 8 net seller, 0 di keduanya) → daftar akumulator/distributor |
| 8 | REGULER | FOREIGN | NET | `.net-asing.json` | net asing per broker |
| 9 | NEGO | ALL | NET | `.net-nego.json` | net di pasar negosiasi |
| 10 | NEGO | FOREIGN | NET | `.net-nego-asing.json` | net asing di negosiasi |
| 11 | TUNAI | ALL | NET | `.net-tunai.json` | net di pasar tunai |
| 12 | TUNAI | FOREIGN | NET | `.net-tunai-asing.json` | net asing di tunai |

**Arsip hari-H bisa berisi 5 varian, bukan 6 (diukur pengawas 15 Sep 2026 atas 962 folder):** 14 Sep lengkap 962 emiten × 6 varian; 15 Sep 830 lengkap dan 132 emiten hanya 5 varian, semuanya tanpa REGULER dan bervolume 0 hari itu. Pola yang sama muncul 8 dan 9 Sep, yaitu hari yang dipanen pada hari itu juga, sedangkan 10, 11, dan 14 Sep yang dipanen ulang keesokan harinya lengkap 962. Sebabnya `scripts/panen_broker_harian.py` sekitar baris 670-681: REGULER kosong sengaja tidak disimpan karena ia wasit "sumber sudah siap", sedangkan varian lain yang kosong pada emiten tanpa volume tetap disimpan. Ini bukan data hilang. Pemeriksa kelengkapan yang menghitung "6 varian per emiten" wajib mengecualikan emiten bervolume 0, atau ia menandai sekitar 130 emiten sepi sebagai bolong. `scripts/tgl_broker_lubang.py` (#194) aman karena hanya menilai BBCA.
| ⚙️ | semua | DOMESTIC | semua | tidak dipanen | = ALL − FOREIGN, cocok persis — BUMI 21 Agu 2026, diulang lewat API langsung 23 Agu 2026: ANTM & TLKM pada 21 Agu dan 14 Agu 2026 — 406 baris broker (beli + jual), **0 beda**, Σ lot dan Σ rupiah ALL − FOREIGN = DOMESTIC persis di keempat kasus |

NET belum bisa diturunkan dari GROSS (dua percobaan gagal: BUMI 9/80, BBCA 19/69, TPIA 19/74 broker cocok) — karena itu NET dipanen sendiri.

**Uji isi berkas (23 Agu 2026 21:00, sesi AI Skill, dari arsip 2026):** tiap berkas varian = respons API mentah (`data.broker_summary.brokers_buy/sell`, `data.bandar_detector`, `from`, `to`); **10 ruas per broker dan 13 ruas bandar_detector ada di semua 12 varian**, daftar broker penuh (BBCA REGULER 56 beli / 63 jual per hari, bukan top-N). Varian yang kosong pada hari tertentu itu kosong di sumbernya, bukan salah panen: TUNAI BBCA terisi 24/153 hari, TUNAI-asing 1/153; **NET-NEGO kosong walau NEGO terisi** (BBCA 15/153 vs 149/153) karena di papan nego tiap broker membeli dan menjual jumlah yang sama persis (crossing sendiri — BBCA 21 Agu: AK, BB, BK, CD, HP, RX, SQ, XL, ZP semua bval = sval) sehingga NET = 0 dan broker dibuang. Lot di NEGO bisa pecahan (`blot` 2,47) — odd lot, satuan tetap lot. 153 berkas/tahun memuat 4 hari libur (respons kosong), hari bursa nyata 149.

**Uji turunan NET dari GROSS — backtest 10 emiten × 10 hari bursa (23 Agu 2026 22:05, sesi AI Skill; permintaan Johan *"coba backtesting 10 emiten di 10 hari bursa supaya yakin"*):** BBCA, BUMI, ANTM, TLKM, GOTO, PEGE, TOOL, NANO, RMKO, TMAS × 2026-08-07→08-21 × 6 pasangan (REGULER/NEGO/TUNAI × ALL/FOREIGN) = **5.756 baris broker dicek, 0 beda, 0 broker ekstra, 0 kasus NET kosong padahal turunan berisi** (`.net` 4.522, `.net-asing` 956, `.net-nego` 179, `.net-nego-asing` 86, `.net-tunai` 13, `.net-tunai-asing` 0 — asing di papan tunai memang tidak ada transaksi). Uji awal 4 emiten × 4 tanggal (1.277 baris) juga 0 beda.

**Kamus ruas varian NET (dibuktikan 3.133 baris beli + 2.623 baris jual, semua 100% cocok):**

| Ruas NET | Arti | Bukti |
|---|---|---|
| `brokers_buy[].bval`, `.blot` | **net beli** broker = GROSS `bval − sval`, `blot − slot` (hanya broker yang net-nya positif) | 0 beda 10×10 |
| `brokers_sell[].sval`, `.slot` | **net jual** broker (ditulis negatif) = GROSS `bval − sval` yang negatif | 0 beda 10×10 |
| `bvalv` / `svalv` | nilai **GROSS** broker itu di sisi yang sama (beli untuk net buyer, jual untuk net seller) — bukan ruas misterius | 3.133/3.133 · 2.623/2.623 |
| `blotv` / `slotv` | lembar GROSS sisi itu (= lot GROSS × 100), sama dengan `blotv/slotv` di berkas GROSS | 100% |
| `netbs_buy_avg_price` / `netbs_sell_avg_price` | harga rata-rata GROSS sisi itu (bukan rata-rata net) | 100% |
| `freq` | frekuensi GROSS sisi itu | 100% |
| `type` | tipe broker (Asing/Lokal/Pemerintah), sama dengan GROSS | 100% |
| `bandar_detector` (13 ruas) versi NET | **bukan** salinan GROSS — dihitung dari tabel net: `volume` = Σ net `blot` pembeli, `value` = Σ net `bval`, `average` = value ÷ (volume × 100), `total_buyer/seller`, `number_broker_buysell`, `top-N` = Σ N net buyer terbesar + Σ N net seller paling negatif, `percent` = vol ÷ volume, `amount` = vol × 100 × average | rekonstruksi 10 emiten × 12 hari: volume/value/total/number 360/360, average 237/237, top-N vol 347–355/360, percent 358–360/360; label `accdist` belum (ambang ❓) |

Kesimpulan: berkas NET **tidak memuat satu angka pun yang tidak bisa dihitung dari GROSS** — ia hanya tabel GROSS yang dipisah menjadi net buyer/net seller dengan selisihnya. Varian yang kosong pada hari tertentu kosong di sumbernya (TUNAI BBCA 24/153 hari; NET-NEGO kosong bila tiap broker beli = jual persis, crossing sendiri — BBCA 21 Agu: AK, BB, BK, CD, HP, RX, SQ, XL, ZP semua `bval = sval`). Lot di NEGO bisa pecahan (`blot` 2,47). 153 berkas/tahun memuat 4 hari libur (respons kosong), hari bursa nyata 149.

### 10 ruas per broker — `broker_summary.brokers_buy` (sisi jual `brokers_sell` cermin: `slot slotv sval svalv netbs_sell_avg_price`)

| Ruas | Arti (terbukti dari nilai) | Data yang dihasilkan |
|---|---|---|
| `netbs_broker_code` | kode broker 2 huruf (CC, RX, KZ, BB, …) | identitas broker |
| `type` | golongan broker: **Lokal / Asing / Pemerintah** (BBCA 21 Agu 2026: 58 / 36 / 8 entri) | komposisi lokal vs asing vs BUMN per hari |
| `blot` | beli dalam **lot** | kolom `beli_lot` |
| `blotv` | = `blot` × 100 → **lembar** (213.569 → 21.356.900) | volume lembar, cek silang ke Volume IDX |
| `bval` | nilai beli **rupiah** | kolom `beli_nilai` |
| `bvalv` | = `bval` di GROSS; **berbeda di NET** — definisi belum terbaca ❓ (`workflow-panen-rombak.md` §2) | — |
| `netbs_buy_avg_price` | harga rata-rata beli broker itu | avg beli per broker vs harga pasar |
| `freq` | jumlah transaksi broker itu | ukuran order rata-rata = lot ÷ freq |
| `netbs_date` | tanggal `YYYYMMDD` | kunci |
| `netbs_stock_code` | kode emiten | kunci |

Olahan lokal (`panen_broker_harian.py`): satu baris per broker 7 kolom (`broker beli_lot beli_nilai avg_beli jual_lot jual_nilai avg_jual`; tanda negatif sisi jual dibuang), disimpan 5 kolom `broker beli_lot beli_nilai jual_lot jual_nilai`, diurutkan net nilai (`bval − sval`). Dari sini: net per broker, peringkat, top-N, "bandar" (broker dominan), komposisi Lokal/Asing/Pemerintah, avg broker vs rata-rata pasar.

### 13 ruas `bandar_detector`


**Per varian, bukan satu per hari:** tiap berkas varian membawa `bandar_detector`-nya sendiri, dihitung dari tabel broker varian itu (BBCA 21 Agu — REGULER volume 1.006.843, FOREIGN 799.208, NEGO 21.246, NET 544.153 = Σ net beli). Dengan J14, enam `bandar_detector` GROSS tetap dipanen; enam versi NET tidak dipanen lagi — angkanya dapat dihitung ulang dengan rumus di bawah (`volume` = Σ lot beli, `top-N` = Σ N terbesar dua sisi, `percent`, `amount`), kecuali **label `accdist`** yang ambang batasnya belum terbaca ❓ (berkas NET 2026 yang terlanjur ada untuk 517 emiten menjadi himpunan uji untuk menebaknya).
| Ruas | Arti (uji silang) | Data yang dihasilkan |
|---|---|---|
| `average` | harga rata-rata hari itu = value ÷ volume (6.444,61 — sama persis dengan chartbit) | `avg` di ringkas |
| `avg` | {`accdist`, `amount`, `percent`, `vol`} — `vol` adalah rata-rata jendela N hari dari metrik yang sama (BBCA 21 Agu: 1.093.153,2; `percent` = `vol` ÷ volume hari itu = 108,57% ✓; `amount` = `vol` × 100 × `average` ✓); **N belum terbaca ❓** — bukan rata-rata 5/10/20/30 hari `lot` chartbit (diuji, tidak cocok) | label **Big Acc / Acc / Normal / Dist / Big Dist** |
| `avg5` | sama, angka lain (941.082,8) — **masih ❓**. Yang sudah dicoba dan TIDAK cocok (jangan diulang): rata-rata 2–60 hari bursa maupun 2–60 hari kalender (÷W atau ÷hari bursa) dari `volume`, `value`, `top1/3/5/10.vol`, termasuk/tanpa hari ini; statistik satu hari (Σmax(beli,jual), Σ\|beli−jual\|, rata-rata top-k dua sisi). Bukan penghalang: halaman PAPAN tidak memakai `avg`/`avg5` | — |
| `broker_accdist` | label akumulasi/distribusi keseluruhan | `accdist` di ringkas |
| label `accdist` (di `avg`, `avg5`, `top1..top10`) | **terpecahkan 23 Agu 22:55** (15 emiten × 40 hari, 2.230 blok): fungsi murni dari `percent` bertanda — **Big Acc** ≥ 20 · **Normal Acc** 12,5–20 · **Small Acc** 6–12,5 · **Neutral** −6…6 · **Small Dist** −12,5…−6 · **Normal Dist** −20…−12,5 · **Big Dist** ≤ −20 (tujuh tingkat, bukan lima). Karena `percent` di berkas GROSS selalu positif dan ≥ 20 (dua sisi dijumlah), label di GROSS **selalu "Big Acc"** (1.115/1.115) — tidak bermakna; label hanya bermakna di varian NET, dan `percent` NET dapat dihitung dari GROSS (≥96%), jadi labelnya ikut terhitung | label Acc/Dist 7 tingkat |
| `number_broker_buysell` | = `total_buyer` − `total_seller` (56 − 63 = −7 ✓) | lebar partisipasi |
| `top1`, `top3`, `top5`, `top10` | {`accdist`, `amount`, `percent`, `vol`} — **terpecahkan 23 Agu 22:40** (uji 10 emiten × 12 hari): `vol` = Σ lot beli N pembeli terbesar **+** Σ lot jual N penjual terbesar (BBCA 21 Agu: CC 213.569 + RX 200.803 = 414.372 ✓; top3 = 599.012 + 402.925 = 1.001.937 ✓), cocok 110/120 REGULER, 116/118 FOREIGN (sisanya peringkat menurut nilai, bukan lot); `percent` = `vol` ÷ `volume` hari itu (120/120) — **dua sisi dijumlahkan, jadi maksimum 200%, >100% bukan galat**; `amount` = `vol` × 100 × `average` (120/120) — bukan nilai transaksi nyata broker itu. Di berkas varian NET rumus yang sama dipakai pada tabel net (beli = net buyer terbesar, jual = net seller paling negatif; 98/120 dan 111/117 cocok) | konsentrasi `top1_pct top3_pct top5_pct` (skala 0–200%) |
| `total_buyer` | jumlah broker sisi beli | `n_beli` |
| `total_seller` | jumlah broker sisi jual | `n_jual` |
| `value` | nilai transaksi rupiah hari itu | cek silang ke chartbit `value` |
| `volume` | volume lot hari itu (1.006.843 = chartbit `lot` ✓) | `cocok_volume` |

Ringkas turunan lokal (10): `n_beli n_jual total_lot total_nilai avg top1_pct top3_pct top5_pct accdist cocok_volume` — `cocok_volume` = Σ beli_lot × 100 ÷ Volume OHLC tanggal itu, wajib 1,0000 ± 1%.

### 17 kolom chartbit — OHLCV Stockbit (`ohlcv_stockbit/<KODE>.json` → `kolom`)

| Kolom | Arti | Bukti (BBCA 21 Agu 2026) | Data yang dihasilkan |
|---|---|---|---|
| `tanggal` | tanggal bursa | — | kunci |
| `unixdate` | epoch detik | 1787245200 | — |
| `open`, `high`, `low`, `close` | harga; deret sudah disesuaikan pemecahan saham (catatan `valuasi_historis.json`) | 6.400 / 6.475 / 6.400 / 6.450 | candle, MA20/50/200, RSI, ATR, support/resistance (Kartu Analisa), pola chart |
| `volume` | lembar | 100.684.300; `lot` = volume ÷ 100 ✓ | turnover, lonjakan volume |
| `value` | rupiah | value ÷ volume = 6.444,61 = `average` bandar ✓ | harga rata-rata; nilai per transaksi = value ÷ frequency (27,8 jt) |
| `frequency` | jumlah transaksi | 23.357 | ukuran order rata-rata = lot ÷ frequency (43,1 lot) |
| `foreignbuy`, `foreignsell` | rupiah asing beli / jual | 515,0 M / 246,0 M | net asing rupiah harian; porsi asing = (fb + fs) ÷ value |
| `foreignflow` | **kumulatif** (fb − fs) sejak awal deret | selisih harian = fb − fs = 269.093.402.500 ✓ | akumulasi asing n-hari tanpa menjumlah ulang |
| `dividend` | rupiah per saham pada tanggal ex-date; 0 di hari lain | 38 bar ≠ 0 di BBCA; 30 Mar 2026 = 281, 17 Jun 2026 = 20 | dividend yield historis, penyesuaian return |
| `shareoutstanding` | saham beredar **per hari** (lembar) | 123.275.050.000 | turnover = volume ÷ SO; PE/PB historis pada saham hari itu |
| `soxclose` | = `shareoutstanding` × `close` = **kapitalisasi pasar** ✓ | 795.124.072.500.000 | market cap harian |
| `freq_analyzer` | ❓ 7,90 — bukan value ÷ freq (27,8 jt), bukan lot ÷ freq (43,1); definisi belum terbaca | — | — |
| `lot` | volume ÷ 100 | 1.006.843 ✓ | tampilan lot |

### 94 rasio keystats Stockbit — 12 kelompok (`closure_fin_items_results`)

| Kelompok | Jumlah | Isi |
|---|---|---|
| Current Valuation | 14 | PE (annualised, TTM, forward), IHSG PE TTM median, earnings yield, P/S, P/BV, P/Cashflow, P/FCF, EV/EBIT, EV/EBITDA, PEG, PEG 3yr, PEG forward |
| Per Share | 6 | EPS TTM & annualised, revenue/share, cash/share (kuartal), book value/share, FCF/share |
| Solvency | 14 | **NPL gross, NPL coverage, CAR, LDR** (bank), current & quick ratio, DER, LT debt/equity, liabilities/equity, debt/assets, financial leverage, interest coverage, FCF kuartal, Altman Z (modified) |
| Management Effectiveness | 13 | ROA, ROE, ROCE, ROIC, **CASA, cost of credit**, DSO, days inventory, DPO, cash conversion cycle, receivables/asset/inventory turnover |
| Profitability | 4 | **NIM**, GPM, OPM, NPM (kuartal) |
| Growth | 3 | revenue / gross profit / net income YoY kuartal |
| Dividend | 5 | dividen, dividen TTM, payout ratio, yield, ex-date terakhir |
| Market Rank | 9 | Piotroski F-Score, EPS rating, relative strength rating, rank market cap / PE TTM / earnings yield / P/S / P/B / dekat 52w high |
| Income Statement | 4 | revenue, gross profit, EBITDA, net income (TTM) |
| Balance Sheet | 6 | cash, total assets, total liabilities, working capital (kuartal), common equity, total equity |
| Cash Flow Statement | 5 | CFO, CFI, CFF, capex, FCF (TTM) |
| Price Performance | 11 | return 1W, 1M, 3M, 6M, 1Y, 3Y, 5Y, 10Y, YTD; 52w high/low |

Ditambah `financial_year_groups` (revenue dkk per tahun, Q1–Q4 **diskret** + annualised + TTM) dan `most_recent_quarter` (tanggal kuartal, saham beredar, market cap, EV, free float). Dihasilkan: Stock Detail bagian valuasi/solvabilitas/efektivitas tanpa menghitung sendiri; rasio khusus bank yang tidak ada di yfinance; peringkat relatif terhadap pasar.

### Kamus ruas `winrate/<KODE>.json` dan `winrate/index.json` (8 September 2026, #91)

Dibangun `scripts/riset/winrate_emiten.py` (nol jaringan, ±40 detik untuk 956 emiten) sesudah `rencana_saham.py` di PanenSore dan BukaLaptop; gerbang `cek_kesegaran.py` membaca ruas `akhir` di `index.json`. Dipakai satu halaman: **Winrate PAPAN** `/winrate`. Bukti uji: `winrate_emiten.py --uji` — 45 pembanding data nyata (BNBR, ARCI, BBCA × 6 horizon × 2 jendela) identik dengan `telusuri()` produksi, dan h5/h10/h20 pada 120 sinyal identik dengan `jejak` di `rencana_saham.json` (BNBR h10: 67,0 / 59,2 / −0,250).

| Ruas | Arti (dibuktikan dari nilai) | Dipakai di |
|---|---|---|
| `dibangun`, `kelasBukti`, `biayaPct` | stempel WIB; selalu `REKONSTRUKSI` (aturan hari ini diterapkan ke masa lalu); tarif yang dikurangkan di `ekspektansiBiaya` — **0 sejak keputusan Johan 8 Sep 2026 (#93: fee diabaikan di semua halaman, fraksi BEI tetap)**, dulu 0,4; ruas dipertahankan supaya bisa dinyalakan lagi | kaki halaman |
| `kode`, `nBar`, `mulai`, `akhir` | emiten; jumlah bar OHLC berisi; tanggal bar pertama & terakhir (BNBR 6.343 bar, 2000-09-28 → 2026-09-07) | kepala halaman, gerbang kesegaran |
| `horizon.h{5,10,20,60,120,200}.n{120,500}` | ringkasan aturan rencana dagang per horizon × jendela sinyal: `menang`, `kalah`, `gantung`, `n`, `winRate` (menang ÷ tuntas), `winRateSemua` (menang ÷ n, "penyebut penuh"), `ekspektansi`, `ekspektansiBiaya` (persen per sinyal), `rataMenang`, `rataKalah`, `rataGantung` (persen), `medianBarKe` (bar ke berapa tuntas), `nEfektif` (n ÷ horizon, minimal 1) | KPI, tabel enam horizon, pembanding pasar |
| `returnMentah.h*` | beli-lalu-tahan tanpa target/batas atas 750 bar terakhir: `n`, `nEfektif`, `winRate` (porsi positif), `median`, `p25`, `p75`, `rata` — persen | kartu "Beli lalu tahan" |
| `saringan.h20`, `saringan.h60` | 13 kondisi di hari sinyal (jendela 500) → ringkasan bentuk yang sama dengan `horizon`: RSI14 Wilder (<30 · 30–70 · >70), posisi vs MA20·50·200 sederhana (di atas semua · campuran · di bawah semua), volume vs rata 20 hari (>1,5× · normal · <0,5×), arus asing bersih 5 hari dari `ohlcv_stockbit` (net beli · net jual/nol), rentang harian vs median jendela (atas · bawah). Kondisi yang tak bisa dihitung (mis. gudang asing tak ada) tak muncul, bukan dianggap nol | kartu "Saringan teknikal" |
| `barBeku.<tahun>` | `beku` (tinggi = rendah DAN tutup = tutup kemarin), `bar`, `pct` — BNBR 2013–2017 100% beku | kartu "Bar beku per tahun" |
| `teknikal` | `harga`, `ma20`, `ma50`, `ma200`, `rsi14`, `tertinggi52`, `terendah52` (250 bar) — posisi hari ini | kartu "Posisi teknikal hari ini" |
| `rencana` | salinan ruas `tanggal`, `harga`, `areaBeli`, `tp1`, `tp2`, `sl`, `rr`, `atrPct`, `nilaiHarian` dari `rencana_saham.json`; **null** untuk 76 emiten yang punya riwayat tapi tak punya rencana hari ini (rentang harian nol / harga kosong) | kartu "Rencana berjalan" |
| `pasar.h*` | `persentilWinRate`, `persentilEks` — persentil emiten di antara seluruh emiten yang punya sinyal tuntas (jendela 120), 0–99 | KPI persentil, tabel pembanding pasar |
| `index.json` → `pasar.h*` | distribusi pasar jendela 120: `n`, `winRateMedian`/`P25`/`P75`, `eksMedian`/`P25`/`P75`, `pctEksPositif` (h20 8 Sep 2026 dengan biaya 0: 929 emiten, median win rate 63,9%, 55,2% ekspektansi positif — dengan biaya 0,4% dulu 43,7%) | tabel pembanding pasar |
| `index.json` → `emiten.<KODE>` | `akhir`, `nBar`, `p.h*` = `[persentilWinRate, persentilEks]` (dipadatkan jadi larik: 956 × 6 dengan nama ruas penuh membuat berkasnya dua kali lipat) | — (cadangan; halaman memakai `pasar` di berkas emiten) |

Yang **tidak** dihitung dan alasannya: win rate per pola chart (RBS, gap, breakout) — butuh penanda sinyal per hari dari arsip `bt/`, belum ada (tahap 2 spek); slippage — data harian tak memuatnya; sinyal yang benar-benar terbit dinilai terpisah di Screener · Riwayat & Win Rate (`nilai_jejak.json`).

### Kamus per-ruas 94 rasio keystats — satuan, fill rate, tabrakan dgn fundamental lama (24 Agu 2026)

Perintah Johan 24 Agu 2026, verbatim: *"sekalian pasang OHLCV di emiten, IHSG, serta Keystat dan Profile, kirim agent-agent"*. Sub-bagian ini kamus per-ruas yang diminta eksplisit — tiap ruas: satuan (dibuktikan dari NILAI, bukan ditebak dari nama — aturan proyek), berapa dari 963 berkas terisi, dan apakah ruas itu SUDAH tayang dari fundamental lama (kolom "Tabrakan?"). Kalau tabrakan = ya, ruas itu **tidak** diganti — lihat tabel pembanding di bawah. Kalau tabrakan = tidak, ruas itu murni tambahan.

Satuan `%` berarti nilainya sudah datang dengan tanda `%` dari sumber (string, langsung dipakai apa adanya, tak perlu dikali/dibagi 100). Satuan `x` = rasio kali. Satuan `Rp` = rupiah per lembar. Satuan `Rp (agregat)` = rupiah total (ditulis dengan sufiks `B`=miliar).

**Current Valuation (14 ruas)**

| Ruas | Satuan | Terisi/963 | Tabrakan? | Padanan lama |
|---|---|---|---|---|
| Current PE Ratio (Annualised) | x | 961 (100%) | ya | `pe_annualised` |
| Current PE Ratio (TTM) | x | 914 (95%) | ya | `pe` |
| Forward PE Ratio | x | 109 (11%, jarang terisi) | ya (definisi beda — lihat pembanding) | `forward_pe` |
| IHSG PE Ratio TTM (Median) | x | 963 (100%, sama di semua emiten — statistik pasar, bukan per-emiten) | tidak | — |
| Earnings Yield (TTM) | % | 911 (95%) | ya | `earn_yield` |
| Current Price to Sales (TTM) | x | 910 (94%) | ya | `ps` |
| Current Price to Book Value | x | 960 (100%) | ya | `pbv`/`pb` |
| Current Price To Cashflow (TTM) | x | 915 (95%) | ya | `price_cf` |
| Current Price To Free Cashflow (TTM) | x | 916 (95%) | ya | `price_fcf` |
| EV to EBIT (TTM) | x | 883 (92%) | ya (lama terisi ~58% sampel) | `ev_ebit` |
| EV to EBITDA (TTM) | x | 916 (95%) | ya (lama terisi ~87% sampel) | `ev_ebitda` |
| PEG Ratio | x | 705 (73%) | ya — **nilainya menyimpang jauh (lihat pembanding), tidak dipasang** | `peg` |
| PEG Ratio (3yr) | x | 754 (78%) | tidak (varian baru, lama cuma 1 PEG) | — |
| PEG (Forward) | x | 108 (11%, jarang terisi) | tidak | — |

**Per Share (6 ruas)**

| Ruas | Satuan | Terisi/963 | Tabrakan? | Padanan lama |
|---|---|---|---|---|
| Current EPS (TTM) | Rp | 912 (95%) | ya | `eps` |
| Current EPS (Annualised) | Rp | 961 (100%) | tidak (lama cuma EPS TTM + forward, bukan annualised) | — |
| Revenue Per Share (TTM) | Rp | 910 (94%) | ya | `rev_ps` |
| Cash Per Share (Quarter) | Rp | 957 (99%) | ya (definisi beda — lihat pembanding) | `cash_ps` |
| Current Book Value Per Share | Rp | 960 (100%) | ya | `bv` |
| Free Cashflow Per Share (TTM) | Rp | 914 (95%) | ya | `fcf_ps` |

**Solvency (14 ruas)**

| Ruas | Satuan | Terisi/963 | Tabrakan? | Padanan lama |
|---|---|---|---|---|
| NPL - Gross | % | 44 (5%, bank saja) | tidak | — **DIPASANG (Rasio Perbankan)** |
| NPL - Coverage | % | 44 (5%, bank) | tidak | — **DIPASANG** |
| Capital Adequacy Ratio | % | 48 (5%, bank) | tidak | — **DIPASANG** |
| Loan to Deposit Ratio | % | 44 (5%, bank) | tidak | — **DIPASANG** |
| Current Ratio (Quarter) | x | 860 (89%) | ya | `current_ratio` |
| Quick Ratio (Quarter) | x | 861 (89%) | ya | `quick_ratio` |
| Debt to Equity Ratio (Quarter) | x (RASIO, bukan %) | 738 (77%) | ya — cocok dengan `der_q`, **bukan** `der` (yang skalanya beda 100×) | `der_q` |
| LT Debt/Equity (Quarter) | x | 584 (61%) | ya | `lt_der_q` |
| Total Liabilities/Equity (Quarter) | x | 959 (100%) | ya | `tl_eq_q` |
| Total Debt/Total Assets (Quarter) | x | 726 (75%) | ya | `td_ta_q` |
| Financial Leverage (Quarter) | x | 961 (100%) | ya | `lev_q` |
| Interest Coverage (TTM) | x | 732 (76%) | ya (lama terisi ~53% sampel) | `interest_coverage` |
| Free cash flow (Quarter) | Rp (agregat) | 959 (100%) | tidak (lama cuma FCF TTM) | — |
| Altman Z-Score (Modified) | angka mentah (bukan %) | 961 (100%) | ya (lama terisi ~57% sampel, median rasio baru/lama = 0,9993 — cocok erat) | `altman_z` |

**Management Effectiveness (13 ruas)**

| Ruas | Satuan | Terisi/963 | Tabrakan? | Padanan lama |
|---|---|---|---|---|
| Return on Assets (TTM) | % | 962 (100%) | ya — lama `roa` RASIO (0,035), baru PERSEN (3,50): beda skala 100×, bukan beda definisi | `roa` |
| Return on Equity (TTM) | % | 962 (100%) | ya — sama, lama `roe` RASIO | `roe` |
| Return on Capital Employed (TTM) | % | 962 (100%) | ya (lama terisi ~57% sampel) | `roce` |
| Return On Invested Capital (TTM) | % | 910 (94%) | ya (lama terisi ~53% sampel) | `roic` |
| CASA Ratio | % | 48 (5%, bank) | tidak | — **DIPASANG** |
| Cost of Credit | % | 48 (5%, bank) | tidak | — **DIPASANG** |
| Days Sales Outstanding (Quarter) | hari | 834 (87%) | ya | `days_sales_outstanding` |
| Days Inventory (Quarter) | hari | 753 (78%) | ya | `days_inventory` |
| Days Payables Outstanding (Quarter) | hari | 797 (83%) | ya | `days_payables` |
| Cash Conversion Cycle (Quarter) | hari | 785 (82%) | ya | `cash_conversion_cycle` |
| Receivables Turnover (Quarter) | x | 828 (86%) | ya | `receivables_turnover` |
| Inventory Turnover (TTM) | x | 716 (74%) | ya | `inventory_turnover` |
| Asset Turnover (TTM) | x | 897 (93%) | ya | `asset_turnover` |

**Profitability (4 ruas)** — semua % kuartal, terisi 93–99%. GPM/OPM/NPM tabrakan dgn `gpm`/`opm`/`npm` lama (persen); NIM (Net Interest Margin, 48/963 bank saja) tidak tabrakan — **DIPASANG**.

**Growth (3 ruas)** — Revenue/Gross Profit/Net Income QoQ-YoY, % kuartal, terisi 93–99%. Tabrakan dgn `rev_yoy`/`gp_yoy`/`ni_yoy` lama (median rasio baru/lama 0,99–1,00 — cocok erat, dua per tiga sampel identik persis).

**Dividend (5 ruas)** — Dividend, Dividend TTM, Payout Ratio, Dividend Yield, Latest Ex-Date; terisi 43–63% (banyak emiten tak pernah bagi dividen). Semua tabrakan dgn `dividend`/`dividend_ttm`/`payout_ratio`/`dividend_yield`/`ex_dividend_date` lama. Dividend, Dividend TTM & Dividend Yield cocok erat (median rasio 1,0000); **Payout Ratio menyimpang di ~30% sampel** (lihat pembanding) — tidak dipasang.

**Market Rank (9 ruas)**

| Ruas | Satuan | Terisi/963 | Tabrakan? |
|---|---|---|---|
| Piotroski F-Score | 0–9 | 962 (100%) | ya — **nilainya beda sistematis ×1,4 dari `f_score` lama (skema skor tampak berbeda), tidak dipasang** |
| EPS Rating | % (0–100, gaya IBD) | 24 (2%, hampir selalu kosong) | tidak, tapi terlalu jarang untuk dipasang |
| Relative Strength Rating | % (0–100) | 962 (100%) | tidak — di luar cakupan tugas ini, diserahkan Johan |
| Rank (Market Cap) | % (persentil) | 960 (100%) | tidak — **DIPASANG (Peringkat Antar Emiten)** |
| Rank (Current PE Ratio TTM) | % (persentil) | 785 (82%) | tidak — **DIPASANG** |
| Rank (Earnings Yield) | % (persentil) | 868 (90%) | tidak — **DIPASANG** |
| Rank (P/S) | % (persentil) | 950 (99%) | tidak — **DIPASANG** |
| Rank (P/B) | % (persentil) | 962 (100%) | tidak — **DIPASANG** |
| Rank (Near 52 Weeks High) | % (persentil) | 962 (100%) | tidak — **DIPASANG** |

**Income Statement, Balance Sheet, Cash Flow Statement (15 ruas gabungan)** — Revenue/Gross Profit/EBITDA/Net Income TTM, Cash/Total Assets/Total Liabilities/Working Capital/Common Equity/Total Equity kuartal, CFO/CFI/CFF/Capex/FCF TTM — semua Rp agregat, terisi 89–100%, SEMUA tabrakan dengan ruas `ttm_*`/`lq_*`/`cashflow_ttm.*` lama yang sudah tayang di panel Laporan Keuangan. Tidak disentuh.

**Price Performance (11 ruas)** — 1W/1M/3M/6M/1Y/3Y/5Y/10Y/YTD return + 52w High/Low, % dan Rp, terisi 51–90% (kian panjang jangka waktu kian sering kosong — emiten baru listing). Tabrakan dgn `price_perf.*` lama untuk 1W–1Y+YTD (median rasio ~1,00 pada sampel yang cocok); **10 Year Price Returns murni tambahan** (lama mentok 5Y). Tidak dipasang — marjinal, di luar cakupan sesi ini.

### Kunci profil_stockbit — fill rate & apa isinya (24 Agu 2026)

963/963 emiten dipanen. Kolom "Dipasang?" — ya = dibaca `rasioTambahanKeystats.ts` (Stock Detail, 24 Agu 2026); sudah lain = dibaca `brokerProfilKsei.ts` (Broker Summary v2 Shareholders, agen lain, tanggal tak diketahui sesi ini).

| Kunci | Isinya | Terisi/963 | Dipasang? |
|---|---|---|---|
| `address` | alamat kantor pusat, telepon, fax, NPWP, email, situs | 945 (98%) | ya (Stock Detail) |
| `background` | deskripsi bisnis Bahasa Indonesia (naratif, bisa >1.500 karakter) | 962 (100%) | ya (Stock Detail) |
| `history` | tanggal pencatatan awal, harga perdana, jumlah saham awal, penjamin emisi, biro administrasi | 963 (100%) | ya (Stock Detail, sub "Pencatatan Awal") |
| `secretary` | nama + telepon + email sekretaris perusahaan (JSON bersarang dalam string) | 769 (80%) | ya (Stock Detail) |
| `key_executive` | komisaris/direksi/komisaris independen dengan nama lengkap | 963 (100%) | sudah lain (Broker Summary v2) |
| `shareholder` | pemegang saham ≥5% + label pengendali | 957 (99%) | sudah lain (Broker Summary v2) |
| `shareholder_one_percent` | pemegang saham ≥1% rinci (jenis lokal/asing, korporasi/individu) | 963 (100%) | sudah lain (Broker Summary v2) |
| `shareholder_director_commissioner` | kepemilikan saham oleh direksi/komisaris sendiri | 624 (65%) | sudah lain (Broker Summary v2) |
| `shareholder_numbers` | jumlah pemegang saham bulanan (deret waktu KSEI) | 957 (99%) | tidak dipasang (di luar cakupan) |
| `subsidiary` | anak usaha: nama, persentase kepemilikan, bidang usaha | 736 (76%) | sudah lain (Broker Summary v2) |
| `beneficiary` | pemilik manfaat akhir (ultimate beneficial owner) | 937 (97%) | tidak dipasang (di luar cakupan — data sensitif kepemilikan, biarkan agen Broker Summary yang putuskan tempatnya) |
| `listing_information` | info exercise/expire untuk instrumen turunan (opsi/waran) — kosong untuk saham biasa | 963 (100%, tapi isi per-ruas nyaris selalu 0/kosong untuk saham biasa) | tidak dipasang (nyaris tak berisi apa-apa untuk saham biasa) |
| `ringkasan` | hitungan jumlah pemegang saham/anak usaha/eksekutif | 963 (100%) | tidak dipasang (turunan dari kunci lain, redundan) |
| `asset_allocation`, `classification`, `fee`, `pdf`, `shareholder_reksa`, `top_holdings` | kosong 0/963 di seluruh populasi — kemungkinan khusus reksa dana/ETF, bukan saham | 0 (0%) | tidak — kosong total, tak ada yang bisa dipasang |

### Tabel pembanding — fundamental lama vs keystats, ruas yang ADA di kedua sumber (24 Agu 2026)

Sampel acak (`random.seed(42)`) 40–60 emiten dari 963, dibandingkan berpasangan (hanya emiten yang kedua sisinya terisi). Median = median rasio nilai_baru ÷ nilai_lama. **Kolom terakhir = rekomendasi** — bukan keputusan, Johan yang memutuskan.

| Ruas | n pasangan | Median rasio baru/lama | Baca | Rekomendasi |
|---|---|---|---|---|
| PE (TTM) | 26 | 1,0011 | cocok erat | aman kalau suatu saat mau dirotasi — TAPI di luar cakupan sesi ini (sudah tayang, tak disentuh) |
| PE (Annualised) | 22 | 0,7778* | *median tertarik 1 outlier (COCO, PE negatif kecil) — tanpa itu kisaran 0,94–1,04 | cocok cukup erat |
| Earnings Yield | 26 | 0,9975 | cocok erat | — |
| PBV | 36 | 1,0033 | cocok erat | — |
| P/S | 36 | 1,0005 | cocok erat | — |
| P/Cashflow | 35 | 1,0132 | cocok cukup erat | — |
| P/FCF | 35 | 0,9749 | cocok, noise besar di penyebut dekat nol | — |
| EPS (TTM) | 37 | 0,9982 | cocok erat | — |
| BV/Share | 39 | 1,0000 | cocok persis | — |
| Revenue/Share | 36 | 1,0000 | cocok persis | — |
| FCF/Share | 35 | 0,9977 | cocok, noise di penyebut dekat nol | — |
| Cash/Share | — | — | **definisi beda** — BBCA lama 779 vs baru 171 (4,6×), bukan sekadar noise | **jangan disamakan** — kemungkinan lama termasuk setara kas, baru cuma kas murni |
| DER (rasio `der_q`) | 15 | 0,9973 | cocok erat — konfirmasi `der_q` (rasio) yang cocok, BUKAN `der` (skala beda 100×) | — |
| Liabilities/Equity | 24 | 1,0004 | cocok erat | — |
| Financial Leverage | 24 | 0,9998 | cocok erat | — |
| ROE | 39 | 98,39× | cocok — beda murni skala (lama rasio 0,16, baru persen 15,29 → ×100 pas) | tampilkan baru sebagai PERSEN kalau dipasang |
| ROA | 35 | 110,6× | beda skala TAPI tak rapi ×100 (kisaran ×104–138×) — indikasi definisi TTM sedikit beda, bukan cuma skala | hati-hati kalau mau dipasang berdampingan |
| Dividend Yield | 14 | 1,0000 | cocok erat | — |
| Payout Ratio | 8 | 83,07× | beda skala TAPI kisaran ×53–102× (OMED 25,15 vs 47,78 kalau dikali 100) — **nilai kadang beda ~2×**, bukan cuma noise | **jangan disamakan tanpa keputusan Johan** |
| Market Cap | 40 | 1,0000 | cocok erat | — |
| Shares Outstanding | 40 | 1,0000 | cocok erat | — |
| Free Float % | 36 | 0,9505 | kisaran lebar (BEBS 0,36×, DUTI 1,50×) — definisi kemungkinan beda (mis. treasury shares diperlakukan beda) | **jangan disamakan tanpa keputusan Johan** |
| Asset Turnover | 23 | 0,9972 | cocok erat | — |
| Revenue YoY | 22 | 1,0000 | cocok erat (mayoritas identik persis) | — |
| Net Income YoY | 23 | 0,9856 | cocok erat | — |
| Piotroski F-Score | 59 | 1,4000 | **beda sistematis** — OMED 5→7, AKRA 4→6, DUTI 4→6, semua naik ~1,4× rapi, bukan noise | **jangan disamakan** — kemungkinan skema skor 9-komponen berbeda; F-Score lama (`f_score`/`f_score_n`) SUDAH tayang di Panel Skor & Struktur |
| PEG Ratio | 3 (sangat jarang keduanya terisi) | 0,05× | sampel terlalu kecil + rentang liar (0,02×–2,3×) | **jangan disamakan** — data terlalu jarang untuk dipercaya |
| Dividend TTM | 28 | 1,0000 | cocok persis | — |
| Altman Z-Score | 34 | 0,9993 | cocok erat | sudah tayang (`altman_z`), tak disentuh |
| ROIC | 32 | 88,31× | beda skala tak rapi (×42×–102×) — mirip ROA, TTM window kemungkinan beda | sudah tayang (`roic`), tak disentuh |
| ROCE | 34 | 101,0× | beda skala rapi ~×100, cocok cukup erat | sudah tayang (`roce`), tak disentuh |
| EV/EBIT | 33 | 0,9557 | cocok cukup erat (1 outlier tanda beda) | sudah tayang (`ev_ebit`), tak disentuh |
| EV/EBITDA | 49 | 0,9785 | cocok cukup erat | sudah tayang (`ev_ebitda`), tak disentuh |
| Interest Coverage | 32 | 0,9986 | cocok erat | sudah tayang (`interest_coverage`), tak disentuh |
| Current Ratio | 50 | 1,0000 | cocok persis | sudah tayang (`current_ratio`), tak disentuh |

**Catatan penting:** baris "sudah tayang … tak disentuh" berarti Stock Detail SUDAH menampilkan ruas ini dari fundamental lama (`PanelSolvency`/`PanelEfektivitas`/`PanelValuasi`/`PanelSkor` di `stock-detail/KolomValuasi.tsx`) — jauh lebih lengkap dari yang diduga sebelum sesi ini dimulai (memori lama menyebut `altman_z`/`roic`/`roce` "sengaja kosong"; ternyata sudah terisi 53–58% sampel dan sudah dirender). Sesi ini **tidak menimpa satu pun** dari ruas-ruas itu — hanya menambah kelompok yang benar-benar tak dimiliki sumber lama (bank/multifinance, peringkat peer, profil naratif).

### Yang dipasang ke Stock Detail (24 Agu 2026) — murni tambahan

`app/src/lib/dasbor/rasioTambahanKeystats.ts` (baru) dibaca `StockDetail.tsx`, tiga panel baru di tab Statistik:
1. **Rasio Perbankan/Multifinance** — 10 ruas (NPL Gross/Coverage, NPF Gross/Coverage Syariah, CASA, CAR, LDR, Financing-to-Deposit, NIM, Cost of Credit). Panel disembunyikan total untuk emiten non-keuangan (~915 dari 963) — bukan baris kosong berbaris-baris.
2. **Peringkat Antar Emiten IDX** — 6 persentil (Kapitalisasi Pasar, P/E TTM, Earnings Yield, P/S, P/BV, Kedekatan ke Tertinggi 52 Minggu).
3. **Profil Perusahaan** — latar belakang bisnis (naratif Bahasa Indonesia), kantor pusat (alamat/telepon/email/situs), sekretaris perusahaan, ringkasan pencatatan awal (IPO).

Diverifikasi laptop 1536×960×1,25 dan telepon 412×915×2,625 untuk BBCA (bank, ketiga panel tampil) dan ASII (non-bank, panel bank tersembunyi, dua panel lain tampil).

**Keputusan yang diserahkan ke Johan** (bukan dipasang, karena berpotensi membingungkan pembaca kalau ditaruh berdampingan dengan angka yang sudah dipercaya):
- Piotroski F-Score baru (beda sistematis ×1,4 dari yang tayang)
- PEG Ratio baru (sampel silang terlalu jarang, rentang liar)
- Payout Ratio baru (menyimpang ~2× di sebagian sampel)
- Free Float % baru (definisi kemungkinan beda treasury shares)
- Cash Per Share baru (4,6× beda di BBCA — definisi "cash" kemungkinan beda cakupan)
- 10 Year Price Returns, EPS/Relative Strength Rating — di luar cakupan sesi ini, fill rate rendah atau nilainya marjinal untuk keputusan investasi

### 32 ruas IDX `GetStockSummary` (diambil 6 + `ListedShares`)

`No IDStockSummary Date StockCode StockName Remarks Previous OpenPrice FirstTrade High Low Close Change Volume Value Frequency IndexIndividual Offer OfferVolume Bid BidVolume ListedShares TradebleShares WeightForIndex ForeignSell ForeignBuy DelistingDate NonRegularVolume NonRegularValue NonRegularFrequency persen percentage`.

| Ruas / kelompok | Arti | Dipakai? | Data yang bisa dihasilkan |
|---|---|---|---|
| `Date`, `ForeignBuy`, `ForeignSell`, `Volume`, `Value`, `Frequency` | aliran asing (lembar), volume, nilai, frekuensi | ✅ `asing/` | net asing lembar, porsi asing, nilai per transaksi |
| `ListedShares` | saham tercatat | ✅ `daftar_emiten` | market cap, sinkron emiten baru |
| `Remarks` | kode papan + notasi khusus (mis. `CDMO1UQNCNU600G111`) | ❌ | notasi khusus IDX resmi (pembanding `info_stockbit.notation`) |
| `Bid`, `BidVolume`, `Offer`, `OfferVolume` | antrean penutupan | ❌ | tekanan beli/jual penutupan |
| `NonRegularVolume`, `NonRegularValue`, `NonRegularFrequency` | pasar nego + tunai agregat resmi | ❌ | pembanding varian NEGO/TUNAI Stockbit |
| `TradebleShares`, `WeightForIndex`, `IndexIndividual` | free float, bobot indeks, indeks individual | ❌ | turnover free float, bobot IHSG |
| `Previous`, `OpenPrice`, `FirstTrade`, `High`, `Low`, `Close`, `Change` | harga resmi hari itu (Open bolong pra-2025) | ❌ (ohlc dari Stockbit) | pembanding resmi harga |
| `No`, `IDStockSummary`, `StockName`, `DelistingDate`, `persen`, `percentage` | administratif / kosong | ❌ | — |

### 5 ruas IDX `GetBrokerSummary` (level pasar) — `broker/bs_YYMMDD.json`

| Ruas | Arti | Bukti (21 Agu 2026) | Data yang dihasilkan | Dipakai di halaman |
|---|---|---|---|---|
| `kode` (`IDFirm`) | kode broker 2 huruf | 88 broker | identitas; sama dengan `netbs_broker_code` Stockbit → bisa digabung | Broker Summary, Top Broker |
| `nama` (`FirmName`) | nama sekuritas | — | label | idem |
| `vol` | volume transaksi broker se-pasar | Σ 88 broker = 118.240.721.142 lembar; Σ 88 broker ÷ (volume reguler + non-reguler pasar 21 Agu, dari GetStockSummary) = 2,046; nilai = 2,003; frekuensi = 2,019 → **lembar/rupiah/kali, beli + jual dihitung dua kali, mencakup semua papan (reguler + nego + tunai)** ✓ — bandingkan ke setengahnya | peringkat volume, pangsa pasar broker | idem |
| `val` | nilai transaksi rupiah (dua sisi, semua papan) | Σ = 34.941.563.959.134 = 2,003 × nilai pasar (reguler + non-reguler) ✓ | peringkat nilai, pangsa nilai = val ÷ Σ val | idem |
| `frek` | jumlah transaksi (dua sisi) | Σ = 4.513.420 = 2,019 × frekuensi pasar reguler ✓ | ukuran order rata-rata per broker = vol ÷ frek | idem |

Tidak ada ruas emiten — parameter `code`/`stockCode` diabaikan server (diuji 16 & 22 Agu 2026).

### 22 kolom KSEI Balancepos (`kepemilikan/<KODE>.json`, bulanan, satuan lembar)

| Kolom | Arti | Bukti (BBCA 2026-07-31) | Data yang dihasilkan | Dipakai di halaman |
|---|---|---|---|---|
| `lembar_tercatat` | saham tercatat di KSEI akhir bulan | (lokal + asing) ÷ tercatat = 0.4255 | pembagi % kepemilikan | Shareholders v2 |
| `harga` | harga penutupan akhir bulan | — | nilai kepemilikan = lembar × harga | idem |
| `lokal_IS` | lokal — asuransi | — | % per tipe, perubahan bulanan | idem |
| `lokal_CP` | lokal — korporasi | — | idem | idem |
| `lokal_PF` | lokal — dana pensiun | — | idem | idem |
| `lokal_IB` | lokal — bank | — | idem | idem |
| `lokal_ID` | lokal — perorangan (ritel) | — | ritel vs institusi | idem |
| `lokal_MF` | lokal — reksa dana | — | siapa akumulasi: reksa dana vs perorangan | idem |
| `lokal_SC` | lokal — sekuritas | — | idem | idem |
| `lokal_FD` | lokal — yayasan | — | idem | idem |
| `lokal_OT` | lokal — lainnya | — | idem | idem |
| `lokal_total` | Σ 9 tipe lokal | = Σ lokal_* ✓ | porsi lokal | idem |
| `asing_IS` … `asing_OT` (9 kolom) | investor asing per tipe yang sama | — | tipe asing mana yang masuk/keluar | idem |
| `asing_total` | Σ 9 tipe asing | = Σ asing_* ✓; porsi asing BBCA = 68.88% | porsi asing bulanan, pembanding aliran asing harian | idem |

Dari kolom-kolom ini: komposisi pemegang per tipe (deret 79 bulan), porsi asing vs lokal, perubahan bulanan per tipe (siapa yang akumulasi/distribusi), nilai kepemilikan rupiah.

> ⚠️ **Cakupan Balancepos ≠ seluruh saham tercatat.** BBCA Jul 2026: lokal + asing = 42,55% dari `lembar_tercatat` — Balancepos hanya memuat saham scripless di C-BEST; sisanya (kemungkinan pemegang pengendali 54,9% Dwimuria dalam bentuk lain) tidak tercakup. Jadi "porsi asing 68,88%" adalah porsi dari saham yang tercatat di KSEI, bukan dari seluruh saham beredar — wajib disebut di antarmuka; ❓ konfirmasi definisi cakupan ke dokumentasi KSEI belum dilakukan.

### Yahoo chart (6 kolom) — cadangan `ohlc/`

| Kolom | Arti | Catatan uji | Data yang dihasilkan |
|---|---|---|---|
| `tanggal` | tanggal bursa | Yahoo memuat hari yang tidak ada di Stockbit (IHSG 38 hari) | jahitan hari hilang |
| `open high low close` | harga | harga vs Stockbit terukur 0,00% beda | candle (hanya bila Stockbit kosong) |
| `volume` | lembar (emiten); **lot** untuk indeks | 2,66% bar emiten salah vs IDX; indeks harus × 100 | cadangan saja, ditandai |

### yfinance laporan keuangan (15 ruas) — `keuangan/<KODE>.json`, nama ruas identik dengan `keuangan_idx/` (XBRL) sehingga sebanding per periode

| Ruas | Arti | Data yang dihasilkan |
|---|---|---|
| `revenue` | pendapatan | pertumbuhan, margin, P/S |
| `cogs` | beban pokok | `gross_profit` = revenue − cogs, GPM |
| `gross_profit` | laba kotor | GPM |
| `operating_income` | laba usaha | OPM, EV/EBIT |
| `net_income` | laba bersih | NPM, ROE, ROA, EPS |
| `eps` | laba per saham | PE, PEG (71% kosong di yfinance → ditambal dari net_income ÷ shares) |
| `operating_cf` | arus kas operasi | P/CF, kualitas laba (80–91% kosong di yfinance) |
| `investing_cf` | arus kas investasi | capex, FCF |
| `financing_cf` | arus kas pendanaan | dividen + utang |
| `free_cf` | arus kas bebas | P/FCF, FCF/share |
| `total_assets` | total aset | ROA, asset turnover, debt/assets |
| `total_liabilities` | total liabilitas | liabilities/equity |
| `equity` | ekuitas | ROE, PBV, DER |
| `total_debt` | utang berbunga | DER, net debt, interest coverage |
| `cash` | kas | net debt, cash/share, quick ratio |

### Jejak Rekomendasi (B45, 28 Agu 2026) — `rekomendasi/<tgl>.json`, ⚙️ `scripts/riset/rekap_preset.py`

Satu berkas per tanggal, TIDAK diedit lagi setelah ditulis (kejujuran backtest — koreksi = berkas terpisah).
Bentuk: `{tanggal, dibangun, backtest, presets:[{preset, saham:[...]}]}`. `preset` = id dari `PRESET`
(`presetScreener.ts`: `scalping`, `swing`, `whale-tiket`, `whale-akdis`, `whale-asing`) — ambang & kriteria
DIPORT manual ke Python (`PRESET_DEFS`), jangan disunting satu sisi saja. Maks 20 saham skor tertinggi per
preset per tanggal (bukan seluruh populasi lolos — itu tugas tab Preset, bukan arsip win-rate).

| Ruas `saham[]` | Arti | Data yang dihasilkan |
|---|---|---|
| `close` | harga penutupan hari rekomendasi | dasar semua definisi menang |
| `entry` | `[low hari itu, close]` | rentang masuk yang dipakai edukasi, BUKAN sinyal beli |
| `tp1` `tp2` | target 1×/2× ATR14 dari `close`, dibulatkan ke fraksi harga BEI | target TP/SL H+5 |
| `sl` | `min(low 5 hari, close − 1,5×ATR14)`, dibulatkan ke fraksi harga BEI (arah bawah) | batas rugi TP/SL H+5 |
| `skor` | `lolos ÷ terukur` kriteria preset hari itu (0..1) | urutan top-20 |
| `ringkas.freq` `ringkas.ukuran_order` `ringkas.fd` `ringkas.label_accdist` | disalin apa adanya dari `kartu/arsip/<tgl>.json` | konteks tampilan, bukan dihitung ulang |
| `ringkas.bandar_top1_kode` `ringkas.bandar_top1_avg` | **selalu `null`** — Tugas A #7 spek (net buyer nilai terbesar per broker) belum dibangun di `kartu_analisa.py`; sengaja `null`, bukan ditebak dari `broker_tiket_maks_kode` (konsep beda: itu broker ber-tiket RATA-RATA terbesar) | — |

TP/SL memakai **fallback ATR** (spek §Tugas B), bukan rumus "Target Realistis" papan-terdorong `kuliPapan.ts`
— itu butuh antrean penutupan (bid/offer) yang cuma ada dari setoran Kuli Papan kontributor, bukan data
cakram untuk 962 emiten sekaligus.

**Ralat 5 September 2026:** paragraf ini dulu menyebut win rate dihitung di peramban (`winRate.ts`) dari
`ohlc/<KODE>.json`. Itu tidak berlaku lagi. Satu metrik punya dua kalkulator dengan aturan yang bertentangan
pada kasus ambigu, dan yang di peramban hanya memuat bar sebagian emiten sehingga sisanya jatuh dari penyebut
— terukur satu preset satu bulan: 90,6% / 38,8% / 89,4% di layar vs 77,0% / 34,0% / 84,1% dari hakim untuk
irisan yang sama. Sekarang penilaiannya di sisi panen, halaman cuma membaca (lihat bagian berikut).

#### Penilaian jejak — `nilai_jejak.json`, `penilaian/<tgl>.json`, `penilaian/<tgl>.koreksi.json`

⚙️ `scripts/riset/nilai_jejak.py` (nol jaringan) dari `rekomendasi/<tgl>.json` + `ohlc/<KODE>.json`.
Dibaca halaman lewat `app/src/lib/dasbor/nilaiJejak.ts` — modul itu **tidak menghitung vonis apa pun**,
hanya menjumlahkan lintas tanggal. Tiga definisi menang tetap sama (Open-Tinggi H+1, Tutup-ke-Tutup H+1,
TP/SL H+5), dan empat keputusan hakimnya ditulis di kepala skripnya supaya bisa dibantah, bukan diasumsikan.

| Berkas | Sifat | Isi |
|---|---|---|
| `nilai_jejak.json` | ditulis ulang tiap jalan | ringkasan untuk halaman: `perTanggal[]` berisi ketiga definisi, rincian per preset, dan vonis per emiten |
| `penilaian/<tgl>.json` | **sekali tulis, tak pernah ditimpa** | catatan tanggal yang jendelanya sudah tutup DAN datanya sudah mengendap |
| `penilaian/<tgl>.koreksi.json` | **sekali tulis, satu per tanggal** | koreksi atas segel yang terbukti menyimpang — segel aslinya tetap utuh |

| Ruas | Arti | Kenapa ada |
|---|---|---|
| `hariBursaSesudah` | sisa hari bursa sesudah tanggal sinyal, **mentah**, tak dipotong horizon | syarat segel. Yang sudah dipotong horizon tak bisa membedakan "jendelanya baru tutup hari ini" dari "sudah tutup seminggu lalu" |
| `jendelaTutup` · `hariBursaTersedia` | jendela H+5 sudah penuh; berapa hari bursa yang sudah terisi (dipotong horizon) | kolom "masih berjalan" di layar — tanggal yang belum tuntas tak ikut penyebut |
| `saham[].tglKeluar` | hari bursa saat vonis TP/SL jatuh; `null` kalau menggantung atau tak masuk | dasar penelusuran koreksi: sinyal yang vonisnya jatuh TEPAT di hari segel dibuat adalah sinyal yang datanya paling mungkin belum mengendap |
| `koreksi.dikoreksiPada` · `.alasan` · `.berubah` | ditempelkan ke `perTanggal` bila tanggal itu punya berkas koreksi | halaman menandai angka hasil koreksi dengan penanda bertanggal. Angka yang berganti tanpa penanda lebih buruk daripada angka salah — yang salah masih bisa ketahuan |
| koreksi: `mengoreksi` · `sebelum` · `berubah` · `sahamBerubah` | nama segel yang dikoreksi, angka lamanya, ruas yang bergeser `[sebelum, sesudah]`, dan emiten yang vonisnya berubah | koreksi yang tak menyimpan angka lamanya memaksa pembaca percaya tanpa bisa memeriksa |
| `sahamBerubah.cara` | `diff` (segel membawa vonis per emiten) atau `tersangka-hari-segel` | segel sebelum 5 Sep 2026 belum mencatat vonis per emiten, jadi yang bisa ditunjuk cuma tersangkanya — dan berkasnya wajib mengatakan itu tersangka, bukan temuan |

**Aturan segel (5 Sep 2026).** Jendela tutup saja tidak cukup: butuh **satu hari bursa jeda** sesudahnya
(`hariBursaSesudah >= horizon + 1`). Sebabnya terukur: `penilaian/2026-08-27.json` disegel 3 Sep pukul 08.25
— hari terakhir jendelanya sendiri — dan mencatat 41 menang / 29 menggantung; sesudah data hari itu lengkap,
angkanya 42 / 28.

**Aturan koreksi (6 Sep 2026, antrean #8).** Segel yang sudah terbit **tidak ditimpa**; koreksinya berkas
terpisah, aturan yang sama dengan J14. Koreksi hanya **sekali per tanggal** — nama berkasnya sendiri yang
menegakkannya, dan koreksi kedua dilaporkan sebagai ditolak, bukan ditulis diam-diam. Keempat segel yang ada
lahir dalam kondisi tak aman yang sama, tapi hanya **satu** yang terbukti bergeser (27 Agu; emiten
tersangkanya IHSG di preset scalping, vonisnya jatuh tepat di hari segel dibuat) — tiga lainnya cocok karena
bar hari terakhirnya memang sudah lengkap, dan mengoreksi angka yang sudah benar cuma menambah riwayat tanpa
menambah kebenaran. Uji `app/src/lib/dasbor/nilaiJejak.test.ts` membaca catatan yang **berlaku** (koreksi
menang atas segel asli) dan merah kalau ada catatan terbit yang angkanya sudah tak berlaku dan tak dikoreksi.

### Harga rata-rata beli broker — satu definisi untuk tiga halaman (keputusan Johan, 15 Sep 2026)

| Istilah di layar | Rumus | Sumber data | Jendela per halaman | Dipakai di | Keputusan |
|---|---|---|---|---|---|
| Harga rata-rata beli broker ("Rata-rata beli, N hari") | Σ nilai beli ÷ (Σ lot beli × 100) seluruh hari dalam jendela, fungsi `hargaRata` | arsip broker per emiten Stockbit, gudang `broker_tahunan/` | Aliran Dana: rentang aktif; Neo Inventory: 126 hari bursa terakhir; Trader Papan: rentang pilihan | Aliran Dana tab Overview, Neo Papan tab Inventory (Posisi 6 Bulan), Trader Papan | Johan 15 Sep 2026 *"R2 saja, jendela ditulis di samping angkanya"* (#202); tabel pembanding `docs/data/pembanding-rumus-floor-broker.md` |

"Floor" tidak lagi dipakai di layar: dua arti lamanya (beli termurah satu hari; harga pasar terendah saat broker net beli) tidak ditampilkan.

## Prototipe Dev — Kuli Papan & Neo Papan (artifact, 23 Agu 2026)

Asal: Johan 23 Agu 2026 — *"bantu saya buatan artifact dari 2 page baru untuk Papan Trading, dimana buat menu Baru dengan nama Dev dimana 2 ada page baru, pertama Kuli Papan, kedua Neo Papan, bahan nya ada di … data ide, coba pelajari buat artifactnya, analisa kebutuhan data nya baru bangun dari data stockbit"*. Bahan: `data ide/Kuli Papan.pdf` (kalkulator Target Realistis — formula adimollogy & buruhIHSG — dan PBV Band), `data ide/Neo Papan.pdf` (12 halaman referensi NeoBDM). Hasil: `data ide/dev-kuli-neo-papan.html` (mandiri, 7,2 MB, data tertanam; dibuka langsung di browser) + artifact privat `https://claude.ai/code/artifact/b5234bdd-0a64-459f-b024-d5015258d20c`. Pemadat data: `data ide/bangun_data_dev.py` (membaca arsip proyek, ±195 detik, 962 berkas OHLCV) + `data ide/dev-kuli-neo-papan.template.html` (placeholder `__DATA_JSON__`). Cakupan prototipe (keputusan Johan): 8 emiten likuid (BBCA, BBRI, BMRI, TLKM, ASII, ANTM, BUMI, TPIA), OHLCV sejak Okt 2025, broker 2026 YTD; Broker Stalker memakai semua emiten yang arsip 2026-nya sudah ada saat dibuat (155; arsip terus bertambah). Uji tampilan: desktop 1920×1080 (terang & gelap) dan ponsel 412×915 — dua viewport, sesuai arahan Johan untuk proyek ini (aturan global menyebut tiga; konflik dilaporkan, keputusan di Johan).

### Peta halaman prototipe → sumber

| Halaman / tab | Data tertanam yang dibaca | Sumber asal | Jahitan? | Catatan kejujuran |
|---|---|---|---|---|
| Kuli Papan · Target Realistis | `broker[K][tgl].a.b` (buy avg & lot per broker, hari terakhir), `bidoffer[K]` (Bid/Offer/volume penutupan), tick dari close | Stockbit marketdetectors REGULER·ALL·GROSS; IDX GetStockSummary arsip 21 Agu | tidak | Total Bid/Offer lot = input manual (orderbook penuh hanya di Stockbit Pro, paywall); nilai awal = antrean penutupan level terbaik IDX. Rumus direkonstruksi penuh dan mereproduksi contoh DEWA di PDF (41 papan · 133.024,37 · 7/3,5 · 26,35 · Rp 570,86 / 588,37) |
| Kuli Papan · PBV Band | `fund[K]` (BVPS, PBV, PE keystats; P/B tahunan 2019→ dari `valuasi_historis.json`; close) | Stockbit keystats + IDX XBRL (valuasi_historis) + chartbit | tidak | `valuasi_historis.json` berisi **814 emiten** (P/E & P/B tahunan 2019→ dari XBRL × ohlc × ListedShares); **100 emiten pelapor USD dilewati** (`hitung_valuasi_historis.py` baris 49–50), termasuk BUMI dan TPIA dari 8 emiten prototipe — PBV band keduanya kosong sampai ada keputusan konversi kurs (keputusan Johan) |
| Neo · Transaction Chart | `ohlcv[K]` (12 kolom), `ohlcv[IHSG]`, `broker[K].a.p` (partisipasi tipe), `broker[K].a.d` (bandar_detector ringkas) | Stockbit chartbit + marketdetectors | tidak | money flow asing = `foreignbuy − foreignsell` chartbit (rupiah). Kartu TOP1/3/5 memakai `percent` top-N Stockbit yang bisa >100% (ruas ❓ di Kamus ruas) |
| Neo · Inventory Chart & Compare Inventory | `broker[K]` harian (25 broker teratas per sisi) | Stockbit marketdetectors | tidak | broker di luar 25 besar per hari dihitung 0 — versi produksi membaca daftar penuh |
| Neo · Broker Stalker | `stalker.all/foreign[N][K][broker]` = Σ bval/sval/lot per jendela N hari bursa (kalender global 1/2/3/5/10/20/60); `cakupan` per emiten | Stockbit marketdetectors GROSS ALL & FOREIGN | tidak | emiten dengan arsip < N hari ditandai. Angka AK+BK 5 hari mereproduksi tangkapan layar NeoBDM 14–21 Agu (BBRI 495,5 B, AMMN 286,7 B, TPIA −210,8 B, BMRI −166,2 B) |
| Neo · Balance Position | `ksei[K]` 22 kolom × 79 bulan | KSEI Balancepos | tidak | cakupan scripless saja (BBCA 42,55% dari tercatat) ditulis di layar; lonjakan Okt 2021 BBCA = pemecahan saham 1:5 |
| Neo · Seasonality | `seasonality[K]` (hari kerja & bulan, 12 tahun) | dihitung dari chartbit riwayat penuh | tidak | IHSG Stockbit mulai 1997-07 |
| Neo · Rotation Chart | `rotation.periode[N][sektor]` (RS-Ratio, RS-Momentum z-score, mingguan) | indeks sektor rata-rata setara dari 962 emiten chartbit + `emiten_sektor.json` vs IHSG | ⚙️ turunan | pendekatan RRG (normalisasi z), bukan rumus JdK — ditulis di layar |
| Neo · Sector / Index Activity | `activity.sektor/indeks` (porsi nilai transaksi, MA-20) | chartbit value 962 emiten + `emiten_sektor.json` + `info_stockbit.indexes` | ⚙️ turunan | definisi "Activity" milik PAPAN, bukan NeoBDM — ditulis di layar |
| Neo · Lot Sizing | close terakhir `ohlcv[K]` | chartbit | tidak | kalkulator murni |

Yang sengaja tidak ada: login/subscription/streaming NeoBDM, intraday, orderbook, Done Detail (butuh done-trade per transaksi yang tidak dipanen), Market Summary/Home (sudah ada di PAPAN).

### Kalau direalisasikan di PAPAN — data emiten yang sudah siap dipakai (diukur 23 Agu 2026 19:19)

| Kebutuhan halaman | Dataset yang sudah ada | Cakupan terukur | Cukup untuk semua emiten? |
|---|---|---|---|
| Candle/volume/asing (Transaction, Seasonality, Lot Sizing, Rotation, Activity) | `data-idx/json/ohlcv_stockbit/<K>.json` (17 kolom chartbit, riwayat penuh) | **963/963** emiten + IHSG | ✅ ya |
| Broker harian 12 varian (Inventory, Compare, Stalker, Kuli Papan buy-avg) | `_arsip-mentah/broker-harian/<K>/2026-*.json` + 11 akhiran varian | **268/962** emiten punya 2026 (217 ≥140 hari bursa, 24 sebagian, 27 baru mulai); 448.927 berkas 2026; runner 36-paralel masih menulis ±3.100 berkas/menit (93.372 berkas dalam 30 menit terakhir) | ⏳ sisa ±694 emiten ≈ 6–7 jam lagi pada laju ini; 2017–2025 belum |
| Tipe broker (Asing/Lokal/Pemerintah) untuk partisipasi & net per tipe | ruas `type` di marketdetectors (per baris broker) | ikut berkas broker di atas | ✅ (ikut cakupan broker) |
| Kepemilikan bulanan (Balance Position) | `data-idx/json/kepemilikan/<K>.json` dari KSEI Balancepos (79 bulan) | **1.036** berkas (termasuk non-saham) | ✅ ya |
| Fundamental ringkas (PBV Band: BVPS, PBV, PE) | `data-idx/json/keystats_stockbit/<K>.json` (94 rasio) | **963/963** | ✅ nilai kini; riwayat tahunan tidak |
| P/B tahunan 2019→ (PBV band rata-rata) | `data-idx/json/valuasi_historis.json` (dari `hitung_valuasi_historis.py`: XBRL audit × ohlc × ListedShares, basis saham hari ini) | **814 emiten**; 100 pelapor USD dilewati (BUMI, TPIA, …) | ⚠️ ya untuk pelapor IDR; pelapor USD butuh keputusan konversi kurs (tahun buku × kurs akhir tahun?) — keputusan Johan, bukan agen |
| Sektor & keanggotaan indeks (Rotation, Activity) | `emiten_sektor.json` (IDX-IC) + `info_stockbit/<K>.json` (`indexes`) | 964 | ✅ ya |
| Bid/Offer penutupan (Kuli Papan nilai awal) | IDX GetStockSummary arsip harian | semua emiten, 1 hari per berkas | ✅ level terbaik saja; orderbook penuh tidak ada sumber gratis |
| Done Detail (NeoBDM) | tidak ada | — | ❌ butuh done-trade per transaksi (tidak dipanen, tidak ada di inventaris) |

Inti: semua tab Neo Papan dan Kuli Papan bisa dijalankan untuk **seluruh emiten** dari sumber yang sudah dipanen, dengan dua pengecualian yang bergantung waktu/keputusan — broker 2026 menunggu runner selesai (lalu 2017–2025 menyusul sesuai estimasi section "Estimasi panen penuh"), dan PBV band untuk 100 emiten pelapor USD menunggu keputusan konversi kurs. Pemadat `bangun_data_dev.py` tinggal diberi daftar emiten penuh; untuk produksi data tidak ditanam ke HTML melainkan dibaca per halaman seperti halaman PAPAN lain.

## Batas repo & hosting — GitHub dan Vercel (diukur 23 Agu 2026)

**Push data tidak membangun Vercel, terbukti di produksi 15 Sep 2026 (#192, diukur pengawas):** `scripts/vercel_lewati_build.sh` membandingkan HEAD dengan deployment sukses terakhir di luar `data-idx/`, `arus-pasar/`, dan `docs/`. Klon Vercel hanya 10 commit, jadi SHA pembanding yang lebih tua diambil lewat fetch. Bukti positif: `6ed6a3da1` 20 commit sesudah build terakhir `038653ca4` tetap dibangun karena `scripts/` dan `.github/` berubah (sukses 13:22:47Z). Bukti negatif: commit data `d33c2c71d` (9.611 berkas) dan `c447ec294` tidak punya deployment Production. Satu deployment GitHub Pages untuk `75dceff51` berstatus error pukul 11:24Z dan build Pages berikutnya sukses; kejadian sekali, bukan cacat.

Asal: Johan 23 Agu 2026 — *"berapa estimasi size jika semua data itu ter unduh? dan bagaimana terhadap github karena kita ada data broker summary, bnyk ruas itu dan ada bulletin?"* · *"kepikiran untuk memangkas data bnyk ruas itu rentang misal 10 tahun, tapi juga butuh sebagai koleksi atau backup semua data itu untuk di jalankan misal di localhost atau bisa jadi hosting yang lebih besar"* · koreksi: *"saya pakai vercel bukan netlify"* (rujukan "Netlify" di dokumen lama = dasbor SPLE/gedanggoreng milik pihak lain, bukan PAPAN).

**Hosting PAPAN = Vercel** (`vercel.json`: `cd app && npm install && npm run build`, output `app/dist`; build menyalin `../data-idx/json` apa adanya — lihat komentar `.gitignore`). Halaman membaca `/data-idx/json/<berkas>` relatif ke situs, jadi **apa pun yang dibaca halaman harus ada di repo dan ikut build**.

| Batas | GitHub | Vercel (docs `/docs/limits`, diperbarui 3 Agu 2026) |
|---|---|---|
| Ukuran | berkas >100 MB ditolak, peringatan >50 MB; repo disarankan <1 GB, <5 GB sangat disarankan; LFS gratis 1 GB simpan + 1 GB/bulan | unggah sumber lewat CLI 100 MB (Hobby) / 1 GB (Pro); **tidak ada batas ukuran berkas keluaran build**, tetapi build wajib selesai 45 menit; disk build 32 GB |
| Jumlah berkas | tidak dibatasi, tetapi `status`/`checkout`/Actions melambat di ratusan ribu berkas | 15.000 berkas sumber untuk deploy CLI; keluaran build tak dibatasi, "100.000+ berkas keluaran = build lama" |
| Lalu lintas | — | Fast Data Transfer 100 GB/bulan (Hobby), 1 TB (Pro) |
| Deploy | — | 100 deploy/hari (Hobby) |

**Ukuran sekarang (disk, 23 Agu 2026):** repo tracked 13.538 berkas / 743 MB (693 MB = `data-idx/json`), pack `.git` 302 MB; arsip mentah di luar git 1,09 jt berkas / 9,2 GB (`broker-harian` 3,56 GB · XBRL xlsx 4,13 GB · chartbit mentah 1,02 GB · PDF IDX 437 MB + bulletin `arus-pasar` 114 MB, 39 MB di antaranya ter-track).

**Proyeksi broker summary penuh** (962 emiten × ±241 hari bursa/tahun; sampel 40 emiten × 24 hari 2026: 12 varian = 33,7 KB/emiten-hari mentah, 7,5 KB gz; 6 varian GROSS = 20,0 KB / 4,1 KB gz):

| Rentang | 12 varian mentah / gz | 6 varian (NET dihitung) mentah / gz | Berkas (12 / 6 varian) |
|---|---|---|---|
| 1 tahun | 7,8 GB / 1,7 GB | 4,6 GB / 0,95 GB | 2,8 jt / 1,4 jt |
| 2017–2026 (batas atas, semua emiten semua hari) | 78 GB / 17 GB | 46 GB / 9,5 GB | 28 jt / 14 jt |
| realistis (emiten pra-IPO balas kosong ±0,7 KB, saham tipis kecil) | ±50 GB / ±11 GB | ±30 GB / ±6 GB | — |

Riwayat broker Stockbit mulai 2017, jadi "10 tahun" = seluruh riwayat, bukan pemangkasan.

**Konsekuensi:** arsip broker **tidak pernah masuk git maupun build Vercel** — satu tahun saja 2,8 jt berkas / 7,8 GB (build 45 menit tidak akan cukup, repo melewati batas nyaman). Pola yang sudah benar dipertahankan: mentah di luar git, **turunan ringkas** yang dibaca halaman di `data-idx/json/` (contoh `broker_harian/<K>.json` jendela 20 hari, 472 emiten = 39,7 MB). PDF sumber IDX tumbuh ±2 MB/hari ≈ 700 MB/tahun — 1–2 tahun lagi harus keluar dari disk repo juga.

**Usulan tiga lapis (menunggu keputusan Johan):**
1. Koleksi penuh di luar git, dipadatkan per emiten-tahun (`<K>/<tahun>.json.gz` berisi semua hari × varian): 962 × 10 ≈ 9.600 berkas, 6–17 GB — satu juta berkas kecil adalah beban NTFS/backup (menyalin 1 jt berkas berjam-jam, 9.600 berkas menit). Backup: disk eksternal + penyimpanan objek gratis 10 GB (Cloudflare R2 / Backblaze B2) untuk versi gz; GitHub Releases (aset ≤2 GB) hanya untuk bundel berversi, bukan backup rutin.
2. Turunan halaman di repo dipangkas sesuai kebutuhan halaman: harian penuh 1–2 tahun terakhir; 2017→ cukup agregat per emiten-bulan (net per broker, Σ nilai).
3. Satu setelan `VITE_DATA_BASE`: localhost → arsip penuh; Vercel → turunan di repo; hosting besar kelak (VPS / R2+CDN) → data penuh. Satu kode, tiga sumber.

Keputusan yang diminta dari Johan: (a) J14 NET dihitung dari GROSS, tidak dipanen; (b) konsolidasi per emiten-tahun gz; (c) tempat backup.

## Referensi desain & dokumen ide — folder `data ide/` (dicatat 3 Sep 2026)

Johan, 3 Sep 2026, saat PDF Creepy Stocks kutandai "belum dipelajari": *"padahal
ini sudah dan jadi bulletin berarti selama ini tidak tercatat baik"*. Benar —
sumber-sumber ini dipakai tapi tak pernah punya bagian di sini, dan siapa pun
yang membaca dokumen akan menyimpulkan "belum". Section ini menutupnya. Berkas
non-PDF di folder yang sama (video, HTML dev, gambar WhatsApp di `Selesai/`)
tercatat di jejak #348–#361, bukan di sini.

| Berkas (`data ide/`) | Tanggal | Isi | Dipakai untuk | Status |
|---|---|---|---|---|
| `CSMTTV10826P.pdf` (25 hal) · `CSMTTV14AUG26P.pdf` (29 hal, gambar) | 10 & 14 Agu 2026 | Creepy Stocks **Morning Trending Technical View** — per emiten: CLOSE, **BIG MONEY FLOW**, TEKNIKAL | **Acuan format Bulletin Arus Pasar** — edisi pertama `AP-100826-E01` lahir 10 Agu (`80f92aaf1`), hari yang sama dengan PDF pertama. Yang diambil: struktur per-emiten (arus dana besar → teknikal → level), bukan angkanya | Dipakai (Johan 3 Sep). Angka & emiten di PDF tidak disalin — data Bulletin dari panen sendiri |
| `CSCTA CUAN.pdf` (8 hal) | 14 Agu 2026 | Creepy Stocks **Complete Technical Analyst** — CUAN: snapshot basis, scope, pandangan teknikal utama, **bias**, **konfirmasi yang dibutuhkan** (total order flow), **level kunci** | **Acuan struktur Deep Dive / Analisa PAPAN v1** (`docs/analisa-papan-v1.md`): bias → konfirmasi → level → skenario dalam angka. PAPAN menambah arus broker multi-hari, PCD, tangga pivot + EMA50, asimetri, probabilitas v2 | Dipakai (Johan 3 Sep) |
| `Kuli Papan.pdf` (2 hal) · `Neo Papan.pdf` (12 hal, gambar) | 23 Agu 2026 | Rancangan halaman | Halaman Kuli Papan (tab Pantau) & Neo Papan — lihat section "Prototipe Dev — Kuli Papan & Neo Papan" | Dipakai, sudah tercatat |
| `Private Class BIDOFFER Bandar Juli — Abo.pdf` (20 hal) | 25 Agu 2026 | Kelas bid-offer bandar (batch 1, 2025) | `bidoffer.json` (antrean penutupan level terbaik, 833 emiten) dan 9 dokumen `docs/` yang merujuk BIDOFFER | **Sebagian** — datanya dipanen; metodenya belum diturunkan jadi halaman/skor. Belum ada bagian kamus ruasnya di sini |
| `Rasio untuk Analisis Awal Kinerja Keuangan dan Perpajakan.pdf` (28 hal) | 26 Mei 2026 | 52 rasio keuangan & perpajakan | — | **Belum** dipelajari; kandidat untuk halaman fundamental (keystats 94 rasio Stockbit sudah dipanen — pembanding yang wajar) |
| `algo-radar-ops-formula.pdf` (25 hal) | 1 Sep 2026 | Spesifikasi kuantitatif: order-flow, forensik order book, 11 detektor, kalibrasi P(win), rencana ATR, Kelly | Studi: `docs/spek-dev-papan/studi_algo-radar-ops-formula.md` — matriks kelayakan terhadap data kita (12 ✅ · 8 proksi · 9 ❌ butuh order book berlapis + tape ber-agresor) | **Dipelajari 3 Sep**; adopsi menunggu keputusan Johan (§7 studi) |

Aturan yang lahir dari kejadian ini: **acuan desain/metode wajib dicatat di
section ini saat pertama dipakai**, bukan hanya sumber data. Tanpa itu, jejak
"dari mana bentuk halaman ini" hilang begitu sesi yang membuatnya di-`/clear`.

## Riwayat

- 23 Agustus 2026 — dibuat (Fable, sesi AI Skill) dari kode dan dokumen yang ada; sumber dicatat: 23 (4 di antaranya ❓ belum dipastikan: GetSecuritiesStock, Stockbit endpoint belum terpecahkan, indexalpha, halaman Chart); halaman dipetakan: 28; baris inventaris "belum diputuskan": 31; jahitan ditandai: 8 (semua perlu keputusan Johan). Koreksi yang ditemukan untuk dokumen lain: `status-panen.md` baris Kepemilikan KSEI ("belum dipakai") basi — dibaca `brokerProfilKsei.ts:27`. Produsen `kandidat_deepdive.json` dan penulis asli `harga_terakhir.json` belum ditemukan. Tabel pembanding angka untuk J1/J2/J4/J5/J8 belum pernah dibuat — itu prasyarat sebelum Johan memutuskan, dan pekerjaan pertama yang disarankan untuk sesi Papan Trading.
- 23 Agustus 2026 (sore) — section "Inventaris ruas per berkas" ditambahkan dari pertanyaan Johan (Stock Detail, OHLC/OHLCV, Broker Summary, metode panen); temuan baru: 11 dari 12 varian broker Stockbit baru ada di `_arsip-mentah/broker-harian/` (27 emiten, 220.923 berkas), belum diolah ke JSON halaman; `broker_tahunan/` baru BUMI; `broker_harian/` jendela 20 hari; `ihsg_harian.json` murni Yahoo; keystats Stockbit 94 rasio/12 kelompok dipanen 963/963 tapi nol pemakai; jahitan fundamental ditandai per angka di `KolomLaporan.tsx` (superscript+tooltip), jahitan `ohlc/` tidak.
- 23 Agustus 2026 (sore) — "Keputusan arah" Johan untuk J1/J2/J4/J5/J8 dan dataset menganggur dicatat (kutipan verbatim); eksekusi diserahkan ke sesi Papan Trading lewat pesan dari sesi AI Skill, dengan syarat tabel pembanding dulu.
- 23 Agustus 2026 (sore) — section "Matriks sumber" ditambahkan: pemenang per jenis data (Stockbit menang karena isi, bukan selalu riwayat — ABDA & IHSG Yahoo lebih tua), 8 duplikasi "satu data dua sumber" antar halaman, usulan 13 berkas kanonik. Eksekusi milik sesi Papan Trading.
- 23 Agustus 2026 (sore) — uji API Stockbit langsung (ABDA/IHSG/ASII, `to=1980`) mengonfirmasi arsip = kedalaman server; baris endpoint `/seasonality`, `/chartbit/initial`, `/search` ditambahkan dari `docs/riset/stockbit-inventaris-endpoint.md`.
- 23 Agustus 2026 (sore) — section "Kamus ruas" ditambahkan: 12 varian marketdetectors (akhiran arsip + arti + contoh angka), 10 ruas broker, 13 ruas bandar_detector, 10 metrik ringkas, 17 kolom chartbit dengan uji silang (lot = volume/100, soxclose = SO × close, foreignflow kumulatif, average = value/volume), 94 keystats per 12 kelompok, 32 ruas GetStockSummary, 22 kolom KSEI; 3 ruas ditandai ❓ (`bvalv` di NET, `freq_analyzer`, pembagi `percent` top-N >100%).
- 23 Agustus 2026 (sore) — empat koreksi Johan atas matriks: broker level pasar (IDX = daftar + agregat saja), laporan keuangan (XBRL utama, Stockbit tambalan — keystats terbukti 3 ruas × 2024–2026, 2019→ butuh `/findata-view`), statistik pasar (PDF + turunan chartbit), seasonality (Stockbit penuh). Masuk ke Matriks A/C dan Keputusan arah J9–J11.
- 23 Agustus 2026 (sore) — atas permintaan Johan, DOMESTIC = ALL − FOREIGN diuji ulang lewat API untuk ANTM dan TLKM (21 & 14 Agu): 406 baris broker, 0 beda. Bukti diperbarui di 3 tempat.
- 23 Agustus 2026 (malam) — tiga sub-bagian Kamus ruas yang masih prosa (GetBrokerSummary, KSEI 22 kolom, Yahoo/yfinance) dijadikan tabel ruas · arti · bukti · dihasilkan · halaman; KSEI total diuji silang; kamus ruas kini wajib di template dan klausul 2 global.
- 23 Agustus 2026 (malam) — satuan `GetBrokerSummary` terpecahkan dengan uji silang ke total pasar GetStockSummary 21 Agu: vol/val/frek = lembar/rupiah/kali, dua sisi (beli + jual), semua papan — rasio 2,046 / 2,003 / 2,019.
- 23 Agustus 2026 (malam) — "Estimasi panen penuh dari Stockbit" ditambahkan dari pengukuran langsung (latensi API, throughput runner dari mtime arsip, 149 hari bursa 2026, 962 emiten): broker 12 varian 2026 ≈ 3 hari, 2017–2025 ≈ 24 hari; OHLCV riwayat penuh sudah selesai.
- 23 Agustus 2026 (malam) — tabel skala paralel 12/24/36 untuk broker 2026 ditambahkan (siklus pekerja ≈ 1,07 s; linear sampai 429; 24/36 belum diuji).
- 23 Agustus 2026 (malam) — section "Prototipe Dev — Kuli Papan & Neo Papan" ditambahkan: peta 10 tab → sumber, batas kejujuran per tab, tabel "kalau direalisasikan" dengan cakupan terukur (OHLCV 963/963, broker 2026 268/962 dan masih berjalan, KSEI 1.036, keystats 963, valuasi_historis 814 emiten, 100 pelapor USD dilewati). Berkas di `data ide/`.
- 23 Agustus 2026 (malam) — KOREKSI: angka "valuasi_historis hanya 5 emiten" yang sempat ditulis salah (menghitung kunci tingkat atas, bukan isi `emiten`); yang benar 814 emiten, BUMI & TPIA tidak ada karena melapor USD.
- 23 Agustus 2026 (malam) — J13: Johan memutuskan pelapor USD dikonversi ke rupiah ("Konversi kurs dong"); inventaris kandidat kurs + usulan cara + prasyarat tabel pembanding dicatat; spek realisasi Dev (Kuli Papan + Neo 8 tab, tanpa Lot Sizing) dikirim ke sesi Papan Trading.
- 23 Agustus 2026 (malam) — runner broker 2026 (run ke-6, paralel 44, jeda 0,4) **berhenti 21:01 karena token Stockbit kedaluwarsa — refresh ditolak HTTP 401 UNAUTHORIZED** (mulai di FUJI 2026-06-10); 254 emiten selesai penuh di run itu, 144 [SEBAGIAN], 564 gagal 0 hari; arsip 944.004 berkas / 398 emiten. Uji isi 12 varian dicatat di Kamus ruas (10 + 13 ruas lengkap; NET-NEGO kosong = crossing sendiri).
- 23 Agustus 2026 (malam) — uji NET = GROSS(bval−sval, blot−slot) per broker: cocok persis 4 emiten × 4 tanggal + FOREIGN (1.277 baris, 0 beda); ruas `bvalv/svalv` di NET = nilai GROSS sisi itu. J14 (hentikan panen NET) diusulkan, menunggu keputusan Johan.
- 23 Agustus 2026 (malam) — koreksi Johan: hosting PAPAN **Vercel** (bukan Netlify; rujukan Netlify di dokumen = dasbor SPLE/gedanggoreng pihak lain) — dua kalimat di section GetStockSummary diperjelas. Section baru "Batas repo & hosting — GitHub dan Vercel": batas terbaca dari docs Vercel 3 Agu 2026 (15.000 berkas sumber CLI, 45 menit build, 100 GB transfer/bulan Hobby), ukuran disk terukur, proyeksi broker penuh (78 GB / 17 GB gz batas atas; 46 / 9,5 GB bila NET dihitung), usulan tiga lapis.
- 23 Agustus 2026 (malam) — backtest NET = GROSS diperluas atas permintaan Johan: 10 emiten × 10 hari bursa × 6 pasangan = 5.756 baris, 0 beda; kamus ruas NET lengkap (bvalv/svalv/blotv/slotv/avg/freq = sisi GROSS).
- 23 Agustus 2026 (malam) — J14 diputuskan: NET tidak dipanen lagi, dihitung dari GROSS; berkas NET yang terlanjur (563.591, 1,40 GB) tidak dibaca halaman, dihapus saat konsolidasi. Pesan eksekusi (alih runner ke 6 varian, lock `token_segar`, `requests.Session`, lewati tanggal pra-IPO) dikirim ke sesi Papan Trading.
- 23 Agustus 2026 (malam) — `bandar_detector` dibedah: top-N = Σ N pembeli terbesar + Σ N penjual terbesar (dua sisi → percent maks 200%), amount = vol × 100 × average, per varian berbeda; ❓ tersisa: jendela `avg`/`avg5`, ambang label `accdist`, `freq_analyzer`.
- 23 Agustus 2026 (malam) — uji "6 varian cukup?": seluruh berkas NET direkonstruksi dari GROSS — 10 ruas per broker 6.854/6.854 baris 100%; bandar_detector NET numerik ≥96% (average = Σnet bval ÷ Σnet blot×100, 237/237); yang tidak bisa: label accdist (ambang ❓) dan jendela avg/avg5 ❓.
- 23 Agustus 2026 (malam) — label `accdist` terpecahkan: 7 tingkat dari `percent` bertanda dengan ambang ±6 / ±12,5 / ±20; di GROSS selalu "Big Acc". `avg`/`avg5` tetap ❓ setelah brute force jendela bursa & kalender 2–60 hari.
- 23 Agustus 2026 (malam) — **uji lapangan Broker Summary v2 di localhost (BUMI, sesi AI Skill, Vite 5174)**: Overview (33/47 broker, net 9,6 jt lot / Rp 188,50 M, kotor 1,23 T, daftar broker, Top1–5 lot/%/nilai, label), Inventory 1 bulan (LG/SS/PD/RF vs CC/ZP/XL/XC), Flow Net vs Gross (LG 373,89 M/134,27 M/35,9%, CC 1,41 T/365,46 M/26,0%), VS IHSG 126 hari (−18,33%/−19,47%, β 1,89, r 0,71, α +18,40%, vol 77,4%/29,3%, win 43,2%), Timeline Foreign 6 bln (−4,52 T = Σ foreignbuy−foreignsell chartbit), Shareholders KSEI 31 Jul (asing 69,1%, Δ12 bln −11,0 pp; cakupan KSEI BUMI 100% tercatat) — **semua cocok persis dengan arsip mentah**. Dua cacat kecil: (1) tab Nego menulis "22 hari ber-data" padahal 20 — `broker_tahunan` menyimpan kunci `nego` untuk hari yang berkas nego-nya kosong (07 & 11 Agu); (2) lot pecahan di nego dibulatkan ke bilangan bulat di `broker_tahunan` (YP 0,65 lot → 1; DH 0,05 → 0) sehingga harga rata-rata dihitung ulang salah (YP 107, seharusnya 164 = `netbs_buy_avg_price`; DH "—"). Ponsel 412: tidak ada overflow; tombol ‹ › rentang tanggal terpisah sendirian dari kotak tanggal (rapian kecil).
- 24 Agustus 2026 (00:12) — **panen broker 2026 selesai**: 955/962 emiten lengkap (≥149 hari), 7 sisanya emiten IPO 2026 dengan ±30 hari (RANS, PRDL, BACH, EMMI, JECX, JELI, …) — bukan kekurangan; GROSS 2026 879.066 berkas (6 varian, J14). Paralel dinaikkan sesi Papan Trading bertahap 44 → 88 → 128 → 256 tanpa 429/GAGAL sejak run ke-9 (batas "50 putus koneksi" siang hari tidak berlaku lagi — patut dicatat penyebabnya di sesi itu, diduga keep-alive). Run 2025 (6 varian, paralel 256, `logs/backfill_2025_6varian.log`) mulai 00:20.
- 24 Agustus 2026 (03:58) — **panen broker 2025 selesai**: run utama 217,5 menit (paralel 256, 6 varian, GROSS 1.339.524 berkas, 955/962 emiten tersentuh — 7 sisanya IPO 2026; 929 lengkap ≥236 hari, sisanya IPO/suspensi 2025) + **run tambal** 0,7 menit (paralel 96) menutup 35 emiten bermasalah (36 GAGAL reset koneksi 10054, 0 429/403). Arsip broker-harian total 2.916.649 berkas. 2017–2024 belum; harian ke depan 6 varian ≈ 5.772 panggilan ≈ 2 menit.
- 24 Agustus 2026 (07:45) — kamus per-ruas lengkap 94 rasio keystats + 9 kunci profil_stockbit ditambahkan (fill rate per ruas dari sapuan 963/963 berkas, satuan dibuktikan dari nilai, bukan ditebak); tabel pembanding 34 ruas fundamental-lama-vs-keystats (median rasio hitung-ulang, sampel acak 40-60 emiten) — temuan penting: PanelSolvency/PanelEfektivitas/PanelSkor SUDAH menayangkan altman_z/roic/roce/f_score/ev_ebit/ev_ebitda dari fundamental lama (bukan selalu kosong seperti tercatat di memori lama), jadi sesi ini MURNI menambah kelompok yang tak dimiliki sumber lama sama sekali: rasio bank/multifinance (10 ruas, ~48/963 emiten), peringkat persentil peer (6 ruas), dan profil naratif (alamat/latar belakang/sekretaris/IPO) di app/src/lib/dasbor/rasioTambahanKeystats.ts (baru) + StockDetail.tsx. Piotroski F-Score baru, PEG Ratio baru, Payout Ratio baru, Free Float % baru, Cash Per Share baru diukur MENYIMPANG dari versi lama yang sudah tayang (bukan cuma beda skala) - diserahkan ke Johan, tidak dipasang.
- 24 Agustus 2026 (14:33, saat sesi 2 bursa berjalan) — **uji "fetch pertengahan sesi"** (permintaan Johan): (1) `chartbit price/daily` MEMBERIKAN bar hari berjalan sebagai bar berjalan — BBCA 24 Agu o6450/h6450/l6350/c6375 (harga terakhir), volume 47,4 jt (parsial), freq 14.949 — **tapi `foreignbuy/foreignsell` bar berjalan BASI: nilainya salinan hari sebelumnya** (identik dengan 21 Agu), jadi hanya harga/volume/value/freq yang boleh dipakai intraday; (2) `marketdetectors` hari berjalan menjawab 200 dengan tabel **kosong** (0 broker, volume 0) — broker summary baru terisi setelah tutup pasar. Konsekuensi integritas arsip: **jangan pernah menulis data hari berjalan ke `_arsip-mentah`** — berkas parsial akan dilewati runner malam ("sudah ada") dan tinggal parsial selamanya; snapshot intraday kalau dibuat harus di jalur terpisah (mis. `snapshot/`) atau selalu ditimpa ulang setelah tutup.
- 25 Agustus 2026 — **endpoint intraday Stockbit terpecahkan** (pertanyaan Johan soal timeframe RBS/Gap): `chartbit/{kode}/price/intraday` dengan `from`=epoch terbaru, `to`=epoch terlama → **bar 1 menit** (o/h/l/c, volume, lot, value, frequency, foreign_buy/sell; 08:58–16:14), server menyimpan **±90 hari** saja (−180 hari → HTTP 400). Konsekuensi: timeframe 5m/15m/30m/1H/2H/4H bisa diagregasi dari 1 menit untuk 90 hari terakhir; riwayat panjang butuh panen rutin (±13 menit/putaran untuk 962 emiten). `docs/riset/stockbit-inventaris-endpoint.md` diperbarui. Pola RBS/Gap sendiri bebas timeframe (fungsi murni atas OHLC); backtest yang sudah ada = timeframe harian.
- 28 Agustus 2026 — **B45 Jejak Rekomendasi + tab "Riwayat & Win Rate"** (Screener) selesai — Tugas C penuh + generator C.1, spek `docs/spek-dev-papan/spek_preset_winrate_rekap.md`. `scripts/riset/rekap_preset.py` (port `PRESET_DEFS` dari `presetScreener.ts`, swauji `--uji` 9 kasus tangan-hitung lolos) dijalankan sekali untuk tanggal data terakhir yang BENAR-BENAR terisi (2026-08-27 — auto-deteksi via ambang `freq>0` melewati 2026-08-28 yang masih 0/962 baris berfrekuensi, konfirmasi lapangan atas temuan 24 Agu 14:33 "fetch pertengahan sesi"): 80 baris saham lintas 5 preset (`whale-akdis` 0 — `label_accdist` kosong seluruhnya di arsip 27 Agu, jujur ditulis apa adanya, bukan dipaksa terisi). `app/src/lib/dasbor/winRate.ts` (3 definisi menang, 19 uji vitest termasuk kasus "tak tentu" TP&SL sehari) + `rekomendasi.ts` (fetch/gabung, 6 uji) + tab ke-4 Screener.tsx. Sumber TP/SL: fallback ATR14 SELALU dipakai (bukan Target Realistis papan-terdorong `kuliPapan.ts` — itu butuh antrean penutupan yang cuma ada dari setoran kontributor, bukan data cakram 962 emiten). `npm run build` + `npx vitest run` (1597 lolos) + `tsc --noEmit` hijau; leak-sweep bersih (grep endpoint/`.json` di string ter-render). Verifikasi visual SELESAI dua viewport (laptop 1536×960×1.25, mobile 412×915×2.625) lewat tab chrome-devtools yang sudah login admin dari sesi sebelumnya (Screener tier `login` di `akses_halaman`, dicek Supabase — sesi ini sendiri tak pernah isi sandi); tabel Menang/Kalah "Tak ada baris" jujur untuk 2026-08-27 karena H+1-nya (28 Agu) belum berdata nyata, difilter `volume=0`.
- 5 September 2026 — **J14 akhirnya berlaku juga di CI.** Ralat Johan: *"ralat dulu setiap hari itu harusnya panen 6 varian karena gross, sedangkan yang net bisa di hitung"*. Sejak J14 diputuskan (23 Agu) bat buka-laptop sudah 6 varian GROSS, tapi langkah 3d `panen-harian-rumah.yml` masih memanggil 12 atas ketetapan 23 Agu pagi ("CI harus ke lengkap Varian") — dua kebenaran hidup berdampingan selama 13 hari, dan tiap jalan CI membuang 962 × 6 panggilan untuk menulis berkas yang tak dibaca siapa pun. Sekarang keduanya `reguler,asing,nego,nego-asing,tunai,tunai-asing`; beban langkah itu turun dari ±11.500 jadi ±5.800 permintaan (≈1,3 jam → ≈40 menit). Diperiksa sebelum diubah, bukan diingat: grep `net-asing|net-nego|net-tunai|\.net\.` di `app/src` dan `scripts` tak menemukan satu pun pembaca berkas varian NET — yang muncul semuanya ruas aliran asing (`net_asing*`) atau mode tampilan "Net" yang dihitung di layar dari GROSS (`tabelDuaSisi`, `lib/dasbor/brokerEmiten.ts:164`). Berkas NET yang telanjur ada di arsip **tidak dihapus** (ketetapan J14: dibuang saat konsolidasi).
- 15 September 2026 — **J19**: kalender bursa, Seasonality Harian IHSG, dan riwayat IHSG Indeks Dunia pindah dari `ihsg_harian.json` ke `ohlc/IHSG.json` atas keputusan Johan (#203 A); tabel pembanding 8.876 tanggal identik.
- 15 September 2026 — **J20**: satu definisi dan satu daftar untuk semua pemilih rentang waktu atas keputusan Johan (#209).
- 16 September 2026 — **J20 diperluas** ke rentang pra-hitung Top Broker dan Rincian Broker serta preset panjang Broker Stalker (#210, #211); skrip kalibrasi ambang narasi ikut membaca `ohlc/IHSG.json` (J19, #208).

---

## Harian Papan `/harian-papan` — masukan & tiap kolom

Dibuat 29 Agu 2026 atas permintaan Johan: *"untuk page papan harian itu butuh
data apa saja dan sumber dari mana saja? buatkan tabel nya"*. Halaman ini
sebelumnya tak ada di peta di atas.

Pembangunnya `app/scripts/bangun-harian-papan.mjs`; keluarannya
`data-idx/json/harian_papan/<tgl>.json` + `index.json`. Halaman TIDAK membaca
satu pun sumber mentah langsung — semua lewat turunan itu.

### Lima masukan

| # | Butuh apa | Berkas | Sumber asal | Penulisnya | Isi terakhir (29 Agu 2026) |
|---|---|---|---|---|---|
| 1 | Bar harian: buka/tinggi/rendah/tutup, volume, nilai, aliran asing **dalam rupiah** | `ohlcv_stockbit/<KODE>.json` (17 kolom) | Stockbit, harga harian | `scripts/panen_ohlcv_stockbit.py` | 27 Agu berisi; 28 Agu masih bar hantu (volume 0) — rantai token mati |
| 2 | Tambalan hari terakhir saat (1) belum terisi | `_arsip-mentah/asing/<tahun>/<YYYYMMDD>.json.gz` (963 emiten/hari, 32 ruas) | IDX, ringkasan saham harian | `scripts/panen_asing.py` | 28 Agu, 963 emiten — **tanpa kredensial apa pun** |
| 3 | Free float | `profil/<KODE>.json` → daftar pemegang saham + penanda pengendali | IDX, profil perusahaan | `scripts/panen_profil_idx.py` | 22 Agu, 963 berkas |
| 4 | Nama emiten + **wasit siapa yang boleh tayang** | `daftar_emiten.json` | IDX, ringkasan saham harian | `scripts/sinkron_emiten.py` | 28 Agu, 962 emiten |
| 5 | Sektor (klasifikasi IDX-IC) + saringan sektor | `emiten_sektor.json` | IDX, profil perusahaan | `scripts/panen_sektor_idx.py` | 27 Agu, 962 emiten |

Yang **tidak** dipakai halaman ini: arsip broker 6 varian. Bukan kelalaian —
rincian per broker tak bisa menghasilkan harga buka/tinggi/rendah, dan
pertanyaan halaman ini "bagaimana emitennya hari ini", bukan "siapa yang
menggerakkan". Enam varian itu dipakai Whales Papan, Kuli Papan, Neo Papan,
Berkas Emiten, dan Watchlist.

### Tiap kolom dari mana

| Kolom | Masukan | Cara dihitung |
|---|---|---|
| Kode · Sektor | 4 · 5 | langsung |
| Price | 1 (tutup) | langsung |
| Volume | 1 | langsung |
| RVol(10) | 1 | volume hari ini ÷ rata-rata 10 hari **sebelumnya** |
| Value | 1 | langsung (rupiah) |
| NBSF (000) | 1 (asing beli − jual) | ÷ 1000, satuan **ribu rupiah** |
| Free Float | 3 | 100 − Σ persen pemegang saham ber-penanda pengendali |
| MA20 Head | 1 | arah MA20 (naik/turun/datar) |
| Close Gap | 1 (**buka** vs tutup kemarin) | (buka − tutup kemarin) ÷ tutup kemarin |
| 1D | 1 | tutup vs tutup kemarin |
| 1WTD · 1MTD | 1 | tutup vs tutup akhir pekan/bulan sebelumnya |
| vs EMA5 · MA10 · MA20 | 1 | posisi tutup terhadap tiap garis |
| Skor Papan D · W · M | 1 | 6 periode MA/EMA + RSI, Stochastic, CCI, MACD; harian/pekanan/bulanan |
| **Form** | 1 (**buka** & tutup) | lima hari bursa terakhir: berapa hari **tutup di atas buka**. Label `menang-kalah` ("3-1"). BUKAN besarnya kenaikan — naik 0,1% lima kali dapat 5-0 sama dengan naik 8% lima kali. Kunci urutnya menang − kalah (−5..+5) |

### Batas tambalan (keputusan Johan 29 Agu 2026: "Tambal ujung saja")

Masukan 2 dipakai hanya untuk hari yang masukan 1 belum punya, maksimal 5
hari, **di memori saja** — berkas arsip tak pernah ditulis ulang, jadi panen
ulang berikutnya menang tanpa perlu membatalkan apa pun. Lebih dari 5 hari:
pembangun menolak menambal dan mencetak peringatan.

Dasar angkanya: 8.976 pasang emiten-hari (150 emiten × 60 hari), median rasio
tutup 1,000000; 96 selisih >0,5% seluruhnya jatuh di hari yang masukan 1-nya
masih bar hantu. 59 hari lain nol selisih.

**Dua kolom kosong di hari tambalan**, dan keduanya disebut di layar:

| Kolom | Kenapa kosong |
|---|---|
| NBSF | Bursa melaporkan aliran asing dalam **lembar**; kolom ini **rupiah**. Terukur: BBCA 27 Agu −34.107.640 (ribu rupiah) vs lembar 28 Agu 49.682 — selisih ribuan kali di kolom yang sama. Taksiran rupiah (lembar × harga rata-rata) tidak dipakai tanpa keputusan pemilik data: galatnya miring searah, +33% kumulatif setahun |
| Close Gap | Bursa tak selalu melaporkan harga pembukaan — 220 dari 833 emiten aktif pada 28 Agu, dan ruas pengganti kosong di emiten yang sama |

Kolom **Form** juga membaca harga pembukaan; bar tanpa pembukaan dihitung
'datar' (tak menang, tak kalah), bukan 'naik'. Tanpa penjagaan itu seperempat
emiten rapornya miring ke hijau — terukur sebelum/sesudah: +1 158→130,
+2 63→58, +3 53→35, +4 15→7.

