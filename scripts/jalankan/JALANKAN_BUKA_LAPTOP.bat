@echo off
REM ============================================================
REM  PAPAN - Panen SEMUA saat buka laptop (permintaan Johan 27 Agu 2026:
REM  "setiap saya buka laptop langsung panen itu semua data baik dari IDX,
REM  Stockbit OHLCV nya dan IDX Statistik Daily, weekly, bulanan")
REM ============================================================
REM  Daftarkan ke Task Scheduler ONLOGON (delay 2 menit):
REM    schtasks /Create /TN "PAPAN-BukaLaptop" /TR "\"%~dp0JALANKAN_BUKA_LAPTOP.bat\" auto" /SC ONLOGON /DELAY 0002:00
REM  Hapus: schtasks /Delete /TN "PAPAN-BukaLaptop" /F
REM
REM  Kenapa jalur lokal: IDX memblokir IP datacenter (403) - workflow awan
REM  "Update IDX Dashboard" gagal terus karena itu; dari IP rumahan lolos.
REM  CATATAN PUSH (koreksi pengawas 27 Agu): baris-baris berkas ini sendiri
REM  tidak push, TAPI langkah [A] memanggil scripts/jalankan/JALANKAN_OTOMATIS.bat yang di
REM  ujungnya push - jadi AKIBAT BERSIH tiap login: panen, commit, PUSH.
REM  Keputusan Johan 27 Agu: perilaku ini DIBIARKAN (konsisten runner malam).
REM  Kunci ganda: pipeline lain sedang jalan -> keluar, jangan tumpang
REM  tindih - terutama token Stockbit SATU RANTAI.

cd /d "%~dp0..\..\"
REM Konsol Windows memakai encoding lama (cp1252); satu tanda panah atau
REM minus Unicode di pesan cetak membunuh skripnya SEBELUM ia bekerja, dan
REM baris "gagal - lanjut" di bawah menelan galatnya. Terukur 5 Sep 2026:
REM panen_asing.py mati di baris cetak pembukanya selama berhari-hari, jadi
REM `asing/` berhenti di 3 Sep dan dua turunan ikut basi — padahal datanya
REM sudah ada di arsip mentah (0 unduhan diperlukan). Satu variabel menutup
REM seluruh skrip sekaligus, bukan menambal per baris cetak.
set PYTHONIOENCODING=utf-8
REM PYEXE bisa ditimpa dari lingkungan — 6 Sep 2026, saat bat ini mulai
REM dilacak git dan berhenti jadi milik satu mesin. Yang tak menyetelnya
REM tetap dapat jalur bawaan yang sama seperti sebelumnya.
if not defined PYEXE set PYEXE=C:\Python314\python.exe
if not exist "%PYEXE%" set PYEXE=python

REM -- GERBANG JAM (antrean #17, 6 Sep 2026) ------------------------------
REM Johan: "perlu di perbaiki ini tidak setiap buka laptop Panen, tapi setiap
REM buka laptop pukul 18.00-20.00 trigger nya".
REM
REM Pemicu tugasnya ONLOGON dan ONLOGON tak mengenal jam, jadi tiap login -
REM pagi, siang, tengah malam - bat ini masuk gerbang token. Gerbangnya
REM hanya digerbang di sini, BUKAN di Task Scheduler: pemicunya dibiarkan apa
REM adanya supaya login jam 18-20 tetap menangkap panen yang terlewat.
REM
REM Jam dibaca lewat PowerShell, BUKAN %time%: %time% mengikuti format
REM regional dan jam satu digit datang dengan spasi di depan (" 9:05"), jadi
REM potongan substring-nya salah di separuh mesin.
REM
REM Hanya mode `auto` yang digerbang. Dijalankan tangan = memang disengaja,
REM dan menolaknya cuma bikin orang mencari cara melewatinya.
REM TANPA blok berkurung, dan itu bukan soal gaya: di dalam `if (...)` semua
REM `%JAM%` diperluas saat baris DIBACA - sebelum `set` sempat jalan - jadi
REM perbandingannya memakai nilai kosong dan cmd menjawab "LSS was unexpected
REM at this time". Di luar blok, tiap baris diperluas saat dieksekusi.
if not "%1"=="auto" goto jam_ok
REM -- GERBANG HARI KERJA (13 Sep 2026) - diperiksa sebelum jam: login
REM akhir pekan keluar tanpa memanen, apa pun jamnya.
REM Johan 13 Sep 2026, dikutip pengawas (sidik PGW-0913-HARIKERJA): "untuk panen itu
REM maksimal jumat saja, sabtu minggu tidak perlu".
for /f %%h in ('call "%PYEXE%" -c "import datetime;print(datetime.date.today().isoweekday())"') do set HARI=%%h
REM PAPAN_UJI_HARI (1 = Senin ... 7 = Minggu) hanya untuk uji; menimpa hari dari jam laptop.
if defined PAPAN_UJI_HARI set HARI=%PAPAN_UJI_HARI%
if not defined HARI goto cek_jam
if %HARI% GEQ 6 goto akhir_pekan
:cek_jam
for /f %%h in ('powershell -NoProfile -Command "(Get-Date).Hour"') do set JAM=%%h
if not defined JAM goto jam_ok
if %JAM% LSS 18 goto luar_jendela
if %JAM% GEQ 20 goto luar_jendela
goto jam_ok

:luar_jendela
echo Di luar jendela panen 18.00-20.00 ^(jam %JAM%^) - keluar tanpa memanen.
exit /b 0

:akhir_pekan
echo Akhir pekan ^(hari %HARI%^) - panen terjadwal hanya Senin-Jumat, keluar tanpa memanen.
exit /b 0

:jam_ok
REM #241 A (Johan 27 Sep 2026): pemanen harian TUNGGAL = workflow panen-harian-rumah.yml
REM di runner rumahan (layanan Windows, tak mati saat jendela ditutup). Dulu bat ini dan
REM workflow memanen bersamaan dengan token dan jatah Stockbit yang sama. Jalan
REM terjadwal (auto) kini hanya MELAPOR hasil workflow lewat scripts\lapor_panen.py
REM (notifikasi Windows + Notepad bila bermasalah). Jalan manual tetap memanen penuh.
if not "%1"=="auto" goto mode_panen
"%PYEXE%" scripts\lapor_panen.py
exit /b 0
:mode_panen
REM JANGAN menaruh tanda kurung di echo DALAM blok if-berkurung: kurung
REM tutupnya menutup blok lebih awal dan sisa barisnya dieksekusi sebagai
REM perintah ("- was unexpected at this time", task 0xFF - uji sadar 27 Agu).
REM #245 (27 Sep 2026): kunci milik jalan yang sudah MATI dibuang dulu. Tanpa ini
REM kunci dari bat yang jendelanya ditutup membuat jalan berikutnya keluar tanpa
REM memanen (24 Sep 2026). scripts\kunci_panen.py memeriksa proses yang hidup;
REM kunci milik proses hidup TIDAK disentuh. Keluar 2 = kunci basi dihapus.
if not exist "%~dp0..\..\.panen.lock" goto kunci_tak_ada
"%PYEXE%" scripts\kunci_panen.py --bersihkan-basi
if errorlevel 2 set KUNCI_BASI=1
:kunci_tak_ada
if exist "%~dp0..\..\.panen.lock" (
  echo Pipeline lain sedang jalan - .panen.lock ada - keluar.
  goto keluar_terkunci
)
mkdir "%~dp0..\..\.panen.lock" 2>nul
REM #238 A: berkas ringkasan jalan ini - satu baris "GAGAL: ..." per langkah gagal.
for /f %%t in ('call "%PYEXE%" -c "import datetime;print(datetime.date.today().isoformat())"') do set TGL_RINGKAS=%%t
set "RINGKAS=%~dp0..\..\logs\ringkasan_panen_buka_laptop_%TGL_RINGKAS%.txt"
if not exist "%~dp0..\..\logs" mkdir "%~dp0..\..\logs"
> "%RINGKAS%" echo PAPAN buka laptop - mulai %date% %time%
if defined KUNCI_BASI call :gagal "kunci basi dari jalan sebelumnya dihapus - jalan itu mati sebelum selesai, datanya mungkin belum ter-commit"

echo.

echo ============================================================
echo  PAPAN - Panen Buka Laptop (%date% %time%)
echo ============================================================

echo.
echo [A] Jalur IDX + Yahoo + kabar (pipeline lama)...
set LEWATI_OHLC_YAHOO=1
call "%~dp0JALANKAN_OTOMATIS.bat" auto
if errorlevel 1 call :gagal "jalur IDX dan Yahoo - JALANKAN_OTOMATIS"
set LEWATI_OHLC_YAHOO=

echo ============================================================
echo  [0] GERBANG TOKEN - langkah STOCKBIT tak dimulai sebelum ini lolos
echo ============================================================
REM  Gerbang token BERDIRI DI SINI, bukan di kepala berkas (#80 A, 8 Sep 2026).
REM  Sebelumnya ia menjaga SELURUH panen, jadi token Stockbit yang mati juga
REM  membatalkan jalur IDX yang sama sekali tak memakainya - dan 7 Sep itu
REM  yang terjadi: BukaLaptop 19:23 keluar bersih di gerbang, statistik harian
REM  ikut tidak terbit. Yang dijaga sekarang cuma langkah yang benar-benar
REM  butuh token.
REM Kenapa gerbang, dan kenapa BUKAN --status:
REM   `stockbit_token.py --status` membaca masa berlaku dari ISI token, bukan
REM   dari jawaban server. Ia tetap melaporkan refresh sah sampai 6 hari ke
REM   depan padahal rantainya sudah dicabut dari sisi sana - terjadi 24 Agu
REM   2026, panen selesai bersih pukul 04.00 lalu pukul 06.00 tanggal yang
REM   SAMA menjawab 401. Satu-satunya cara tahu ia hidup adalah MENCOBANYA.
REM   `cek_token.py` melakukan itu: satu GET ringan, tanpa memanggil refresh
REM   (memanggil refresh dari sini justru bisa memutus proses lain).
REM
REM   Sejak 10 Sep 2026 (#168) yang DIUJI token yang benar-benar dipakai panen
REM   - diambil dari tabel `live_token` lewat token_segar(), bukan dari berkas
REM   ~/.papan. Bedanya menentukan di gerbang ini: berkas itu menua sendiri
REM   tiap cron memutar tabel tanpa ada yang membaca di mesin ini, jadi versi
REM   lama akan MENGHENTIKAN panen dan menuntun Johan menyemai padahal rantai
REM   sehat - dan semai mengganti pasangan sekali-pakai, jadi menurutinya
REM   justru memutusnya. Vonis "SALINAN LOKAL USANG" tidak menghentikan panen.
REM
REM Kenapa panen dihentikan, bukan dilanjutkan dengan peringatan:
REM   23 Agu 2026 token mati di tengah jalan dan 963 emiten gagal berturut
REM   dalam 72 menit; 708 tercatat bermasalah dan hari gagal melompat
REM   474 -> 89.580. Panen dengan token mati bukan cuma sia-sia, ia MENULIS
REM   berkas yang terlihat lengkap.
:gerbang_token
"%PYEXE%" scripts\cek_token.py
if not errorlevel 1 goto token_ok

echo.
echo   ###########################################################
echo   #  TOKEN MATI - panen DIHENTIKAN sebelum menyentuh apa pun
echo   ###########################################################
echo.
echo   Yang perlu Johan lakukan, urut:
echo.
echo     1. TUTUP semua tab Stockbit di peramban.
echo        Rotasi-pakai-ulang mencabut seluruh keluarga sesi, jadi tab yang
echo        masih terbuka akan mematikan token baru begitu ia dipakai.
echo.
echo     2. Buka Stockbit, login, lalu tempel isi berkas ini ke Console:
echo          scripts\cek_token_console.js
echo        Hasilnya tersimpan ke app\.env.local
echo.
echo     3. Kembali ke jendela ini dan tekan tombol apa saja.
echo        Token akan disemai dari .env.local lalu DIUJI LAGI ke server.
echo.
REM `pause` ini DULU tanpa syarat, dan itu yang membuat tugas terjadwal
REM menggantung selamanya: jalan `auto` menunggu tombol yang tak akan pernah
REM ditekan, sementara `.panen.lock` sudah terlanjur dibuat di atas - jadi
REM panen sore pukul 18.00 ikut keluar dengan "Pipeline lain sedang jalan".
REM Terjadi 6 Sep 2026: proses 11:45 masih hidup pukul 12.30 dengan hasil
REM tugas 0x41301 (masih berjalan), dan kuncinya masih ada di cakram.
REM Mode auto sekarang MENYERAH dengan bersih: kunci dilepas, keluar 0,
REM panen sore tetap bisa jalan. Yang dijalankan tangan tetap menunggu.
if "%1"=="auto" (
  echo   Mode otomatis - tak ada yang bisa menekan tombol. Berhenti bersih.
  call :gagal "TOKEN STOCKBIT MATI - semua langkah Stockbit tidak dijalankan, perlu semai ulang"
  if defined RINGKAS "%PYEXE%" scripts\ringkas_panen.py "%RINGKAS%" "Panen Buka Laptop"
  rmdir "%~dp0..\..\.panen.lock" 2>nul
  exit /b 0
)
pause
echo.
echo   Menyemai dan menguji ulang...
"%PYEXE%" scripts\cek_token.py --semai
if not errorlevel 1 goto token_ok
echo.
echo   Masih mati. Ulangi langkah 1-3, atau tutup jendela ini untuk berhenti.
goto gerbang_token

:token_ok
echo   Token HIDUP - panen Stockbit dimulai.

echo.
echo [B] OHLCV Stockbit (17 ruas, sejak IPO) + gabung + IHSG...
"%PYEXE%" scripts\panen_ohlcv_stockbit.py --semua
if errorlevel 1 call :gagal "Stockbit OHLCV"
REM IHSG BUKAN bagian --semua (daftar_emiten tak memuat indeks) - tanpa baris
REM ini jahitan memakai IHSG Stockbit basi dan chart Beranda macet di tanggal
REM lama (temuan Johan 27 Agu). Jahit juga MENULIS ihsg_ohlc_ringkas.json.
"%PYEXE%" scripts\panen_ohlcv_stockbit.py IHSG
if errorlevel 1 call :gagal "OHLCV IHSG"
"%PYEXE%" scripts\gabung_ohlc_stockbit.py
if errorlevel 1 call :gagal "gabung OHLC"
"%PYEXE%" scripts\jahit_ihsg.py
if errorlevel 1 call :gagal "jahit IHSG"

echo.
echo [B2] Broker summary per emiten (permintaan Johan 27 Agu: "tambahkan
echo      broker 6 varian ke task buka laptop") - bentuk panggilan PERSIS
echo      CI panen-harian-rumah.yml: ENAM varian GROSS. CI diselaraskan
echo      5 Sep 2026 atas ralat Johan "setiap hari itu harusnya panen 6
echo      varian karena gross, sedangkan yang net bisa di hitung" - sampai
echo      hari itu CI masih 12 dan bat sudah 6, dua kebenaran sekaligus.
echo      JANGAN dipanggil tanpa --varian: bawaannya cuma reguler.
REM Penjaga HARI TUNTAS lewat scripts\tgl_broker_aman.py - JANGAN ditulis
REM inline di sini: versi satu-baris pernah membuat task keluar 0xFF karena
REM cmd menelan karakter "kurang-dari" di for /f sebagai redirection
REM ("- was unexpected at this time", uji sadar 27 Agu).
REM -- ENAM varian, bukan dua belas. Ketetapan Johan 1 Sep 2026: "tidak
REM -- perlu harvest 12 varian cukup 6 varian saja ... net dihitung dari
REM -- gross dan sudah ada SOP nya" (docs/desain/desain-broker-summary.md:26 --
REM -- "NET = beli - jual, dihitung di klien").
REM --
REM -- Dibuktikan sebelum dibuang, bukan diasumsikan: 19.888 dari 19.944
REM -- baris net hasil panen COCOK PERSIS dengan (beli - jual) dari gross
REM -- (99,72%). Dan 56 sisanya bukan informasi tambahan -- semuanya lot
REM -- bertanda terbalik sementara nilainya cocok, jadi net hasil panen
REM -- justru tak konsisten dengan dirinya sendiri di situ.
REM --
REM -- Memanen keduanya menggandakan permintaan untuk nol angka baru --
REM -- dan kuota permintaan itu yang dibutuhkan panen harga.
REM Semua hari bursa 7 hari terakhir yang arsip BBCA-nya belum lengkap enam
REM varian, lalu hari tuntas terakhir (#194 A, keputusan Johan 15 Sep 2026).
REM `tgl_broker_lubang.py` memakai aturan hari tuntas yang sama dengan
REM `tgl_broker_aman.py`. Pemanen melewati berkas yang sudah ada.
for /f %%d in ('"%PYEXE%" scripts\tgl_broker_lubang.py') do (
  echo      target: %%d
  "%PYEXE%" scripts\panen_broker_harian.py --tanggal %%d --jeda 0.4 --paralel 48 --varian reguler,asing,nego,nego-asing,tunai,tunai-asing
  if errorlevel 1 if not errorlevel 3 call :gagal "broker %%d - jangan ulangi manual saat token dipakai proses lain"
  if errorlevel 3 call :gagal "broker %%d tertunda - jatah sumber habis, disusul panen berikutnya"
)

echo.
echo [B3] Bangun arsip broker tahunan TAHUN BERJALAN (pembaca: Trader Papan,
echo      Neo Inventory/Compare/Stalker) - tahun lain tak disentuh.
for /f %%y in ('powershell -NoProfile -Command "(Get-Date).Year"') do set TAHUN_KINI=%%y
if "%TAHUN_KINI%"=="" (echo   [B3] PERINGATAN: tahun tak terbaca, memakai 2026 & lanjut) & if "%TAHUN_KINI%"=="" set TAHUN_KINI=2026
REM --inkremental (#219, Johan 22 Sep 2026): hanya emiten yang arsipnya berubah
REM sejak berkas tahunan ditulis; sama dengan CI (#204). Jalan penuh 962 emiten
REM +-75 menit (22 Sep 21:04-22:2x), inkremental +-3 menit.
"%PYEXE%" scripts\bangun_broker_tahunan.py --tahun %TAHUN_KINI% --paralel 16 --inkremental
if errorlevel 1 call :gagal "bangun tahunan"
REM #231: ringkasan broker harian (arus sektor x kelompok broker + pembeli/penjual
REM terbesar 10 hari per emiten) untuk layar Peta Pasar, Kartu Pagi, Emiten cerita.
REM WAJIB sesudah broker_tahunan di atas. Nol jaringan.
"%PYEXE%" scripts\riset\ringkas_broker_harian.py --tulis
if errorlevel 1 call :gagal "ringkas broker harian"

echo.
echo [C] Aliran asing (angka bursa)...
"%PYEXE%" scripts\panen_asing.py
if errorlevel 1 call :gagal "asing"

echo.
echo [D] Intraday 1 menit (jendela 90 hari; hari berjalan tak diarsip)...
"%PYEXE%" scripts\panen_intraday_stockbit.py
if errorlevel 1 call :gagal "intraday"
"%PYEXE%" scripts\bangun_intraday_1h.py
if errorlevel 1 call :gagal "intraday 1 jam"

echo.
echo [E] Turunan: kartu analisa + screener...
"%PYEXE%" scripts\bangun_kategori_broker.py
if errorlevel 1 call :gagal "kategori broker"
"%PYEXE%" scripts\riset\kartu_analisa.py --semua --tulis
if errorlevel 1 call :gagal "kartu analisa"
REM Peluang historis seluruh emiten. Dulu YATIM: nol pemanggil di bat
REM maupun CI, jadi angkanya membeku dan tak seorang pun tahu - stempel
REM `harga_pada` yang dipasang 6 Sep 2026 langsung memperlihatkannya
REM tertinggal 5 hari bursa. Membaca ohlc/ yang baru dijahit langkah [B].
REM Statistik RBS per kerangka + pemasok kandidat Deep Dive (#49). Angka
REM yang dipajang chart datang dari berkas ini; kalau ia tak jalan, chart
REM DIAM soal statistik alih-alih memajang angka basi.
"%PYEXE%" scripts\riset\rbs_statistik.py --kerangka D W M --tulis
if errorlevel 1 call :gagal "statistik RBS"
REM Statistik Gap per kerangka (#50). Node, bukan Python: skripnya
REM MENGIMPOR mesin gap yang sama dengan yang menggambar zonanya, jadi
REM angka layar dan zona layar tak mungkin berbeda diam-diam.
for %%T in (D W M) do (
  node app\scripts\gap-statistik.ts --tf=%%T --tulis
  if errorlevel 1 call :gagal "statistik gap %%T"
)
REM Backtest kelas Pivot/CPR + setup R:R (#63) - angka di balik badge rapor
REM panel analitik chart. Node, alasan sama seperti Gap: skripnya MENGIMPOR
REM mesin klasifikasi yang dipakai layar. D, W, M sekali jalan (~15 detik).
node app\scripts\bt-pivot-cpr.ts --tulis
if errorlevel 1 call :gagal "backtest pivot CPR"
REM Rollup Top Broker lintas hari (#29). Dijumlah dari rekap broker harian
REM resmi yang SUDAH dibaca halaman itu - sumber sama, bukan jahitan.
"%PYEXE%" scripts\bangun_broker_rentang.py --tulis
if errorlevel 1 call :gagal "rollup broker rentang"
REM Pivot broker -> emiten (#30). Membalik arsip per-emiten jadi satu
REM berkas per broker; sumber sama, cuma arah bacanya yang dibalik.
"%PYEXE%" scripts\bangun_broker_pivot.py --tulis
if errorlevel 1 call :gagal "pivot broker"
"%PYEXE%" scripts\bangun_prob.py
if errorlevel 1 call :gagal "peluang"
"%PYEXE%" scripts\bangun_rezim_pasar.py

if errorlevel 1 call :gagal "rezim pasar"

node app\scripts\bangun-screener.mjs
if errorlevel 1 call :gagal "screener"
"%PYEXE%" scripts\riset\rekap_preset.py
if errorlevel 1 call :gagal "rekap preset"
rem -- Penilai jejak. Menutup celah yang ditemukan 1 Sep 2026: keduanya
rem -- ditulis hari itu tapi tak dipanggil di mana pun, jadi baris TERKUNCI
rem -- hari berikutnya tak akan pernah lahir -- dan tak ada satu pun galat
rem -- yang memberitahu, persis bentuk lima alarm senyap yang sudah dibayar.
rem -- WAJIB sesudah rekap_preset: keduanya membaca jejak yang ia tulis.
"%PYEXE%" scripts\riset\nilai_jejak.py
if errorlevel 1 call :gagal "nilai jejak"
"%PYEXE%" scripts\riset\selisih_terkunci.py
if errorlevel 1 call :gagal "selisih terkunci"
REM Tinjauan H+5 tiap Deep Dive - menutup lingkaran Analisa PAPAN v1 bagian 5.
REM Dulu YATIM: keluarannya efek samping tanpa jadwal, jadi kelima barisnya
REM berhenti di 3/5 dan 4/5 hari sejak 22 Agu tanpa satu pun galat. Nol
REM jaringan, jalannya sepersekian detik.
"%PYEXE%" scripts\riset\tinjau_deepdive.py
if errorlevel 1 call :gagal "tinjauan H+5"
echo.
echo [E3] Tesis kontributor - tarik dari basis data lalu nilai dengan
echo      hakim yang sama (antrean #3, 6 Sep 2026). Tarik lebih dulu
echo      karena penilainya sengaja NOL JARINGAN: angkanya harus bisa
echo      dihitung ulang kapan saja tanpa basis data yang hidup.
"%PYEXE%" scripts\tarik_tesis.py
if errorlevel 1 call :gagal "tarik tesis"
"%PYEXE%" scripts\riset\nilai_tesis.py
if errorlevel 1 call :gagal "nilai tesis"
rem -- Rencana dagang + rekam jejak per emiten -> kartu di Kartu Analisa.
rem -- WAJIB sesudah gabung OHLC: ia membaca penutupan hari terakhir.
"%PYEXE%" scripts\riset\rencana_saham.py
if errorlevel 1 call :gagal "rencana saham"
rem -- Winrate PAPAN (#91): membaca rencana_saham.json yang baru ditulis di atas,
rem -- WAJIB sesudahnya. Nol jaringan, +-40 detik, keluaran data-idx/json/winrate/.
"%PYEXE%" scripts\riset\winrate_emiten.py
if errorlevel 1 call :gagal "winrate"
REM Rapor Uji (#221): catat sinyal OBV/RBS hari ini ke log append-only
REM (uji ke depan, baris lama tak pernah ditulis ulang), lalu nilai semua
REM pilihan H+5/H+20 vs acak & IHSG. Nol jaringan. Keluaran ikut commit.
"%PYEXE%" scripts\riset\rapor_uji.py --catat
if errorlevel 1 call :gagal "rapor uji catat"
"%PYEXE%" scripts\riset\rapor_uji.py --nilai
if errorlevel 1 call :gagal "rapor uji nilai"
node app\scripts\bangun-harian-papan.mjs
if errorlevel 1 call :gagal "harian papan"
node app\scripts\bangun-jago-papan.mjs
if errorlevel 1 call :gagal "jago papan"
node app\scripts\bangun-ipo.mjs
if errorlevel 1 call :gagal "ipo"
pushd app
call npx vite-node scripts/pola-screener.ts
if errorlevel 1 call :gagal "pola screener"
popd
REM [E2] Turunan halaman yang KEMARIN yatim (audit 28 Agu atas keluhan
REM Johan "bnyk yang setelah panen data, page-page itu tidak saling
REM terhubung"): aliran investor (tab Flow), bidoffer (Kuli Papan),
REM peta grup+harga terakhir (Deret Konglomerat), keystats+info Stockbit
REM (Kuli Papan & Neo). Keystats/info punya guard arsip-hari-ini, jadi
REM aman dipanggil dari kedua jalur tanpa panen dobel.
"%PYEXE%" scripts\bangun_aliran_investor.py
if errorlevel 1 call :gagal "aliran investor"
"%PYEXE%" scripts\bangun_bidoffer.py
if errorlevel 1 call :gagal "bidoffer"
"%PYEXE%" scripts\bangun_bandarmologi.py
if errorlevel 1 call :gagal "bandarmologi"
"%PYEXE%" scripts\bangun_harga_terakhir.py
if errorlevel 1 call :gagal "harga terakhir"
"%PYEXE%" scripts\petakan_grup.py
if errorlevel 1 call :gagal "peta grup"
REM [E4] Seasonality HILIR. Pemanen hulunya (~20 menit ke Yahoo, 963
REM emiten) SENGAJA tidak ikut ke bat - ia terjadwal di CI
REM panen-harian-rumah.yml, dan menambahkannya di sini berarti dua sapuan
REM jaringan berat per hari untuk data yang cuma berubah sebulan sekali.
REM Yang di sini dua langkah NOL JARINGAN yang mengubah hasil panen itu
REM jadi berkas yang benar-benar dibaca halaman. Sampai 6 Sep 2026
REM keduanya tak dipanggil dari MANA PUN (grep seluruh repo: cuma
REM docstring-nya sendiri), jadi hulunya segar tiap hari sementara
REM hilirnya berhenti di 19 Agustus - nol galat, angkanya salah di layar.
"%PYEXE%" scripts\bangun_ihsg_bulanan.py
if errorlevel 1 call :gagal "ihsg bulanan"
"%PYEXE%" scripts\siapkan_seasonality.py
if errorlevel 1 call :gagal "siapkan seasonality"
REM -- Profil: SEBULAN SEKALI, ketetapan Johan 1 Sep 2026 ("keystat dan
REM -- profile cukup 1 bulan sekali"). Keystats dan info TIDAK lagi bulanan:
REM -- sejak 13 Sep 2026 (#182 A, keputusan Johan) keduanya sengaja dipanen
REM -- tiap sore oleh scripts/jalankan/JALANKAN_PANEN_SORE.bat, karena rasio yang bergerak
REM -- mengikuti harga (P/BV, P/S, kelompok laba TTM) dibaca dari keystats.
REM -- Log sore 11-12 Sep 2026: nol penolakan Stockbit di tiga jalan harian.
REM -- Blok ini tetap memanggil keduanya saat profil jatuh tempo; kalau hari
REM -- itu sudah dipanen, penjaga arsip-hari-ini melewatinya tanpa jaringan.
REM -- Umur dibaca dari ISI berkas profil_stockbit: ruas dipanen_pada,
REM -- tanggal terbanyak di seluruh berkas (#170, 13 Sep 2026). Dulu dari
REM -- berkas penanda tak-terlacak di akar repo, yang tak ada di ruang kerja
REM -- lain sehingga gerbangnya selalu terbuka. Tetap berbasis umur, bukan
REM -- nomor tanggal, supaya laptop yang tak dibuka di awal bulan kebagian.
REM -- Jamnya PROFIL, bukan keystats: keystats dan info juga dipanen tiap
REM -- sore oleh scripts/jalankan/JALANKAN_PANEN_SORE.bat (antrean #182), jadi umur keduanya
REM -- selalu 0-1 hari dan tak akan pernah membuka blok ini. Profil hanya
REM -- dipanen di sini, jadi jam keystats akan membekukannya selamanya.
"%PYEXE%" scripts\gerbang_bulanan.py profil_stockbit 28
if errorlevel 1 goto lewati_bulanan
echo      (jatuh tempo bulanan - keystats + profil dipanen)
"%PYEXE%" scripts\panen_keystats_stockbit.py --semua --jeda 0.4
if errorlevel 1 call :gagal "keystats"
"%PYEXE%" scripts\panen_info_stockbit.py --semua --jeda 0.4
if errorlevel 1 call :gagal "info stockbit"
REM Profil (pemegang saham, anak usaha, pengurus) - dibaca IPO Papan dan
REM Arus Broker tab Shareholders. Blok ini sudah menamai dirinya "keystats
REM + profil" sejak 1 Sep 2026, tapi yang dipanggil cuma keystats dan info;
REM profilnya sendiri tak pernah ikut, dan membeku 23 Agu tanpa ada yang
REM menyebutnya (#101 B).
"%PYEXE%" scripts\panen_profil_stockbit.py --semua --jeda 0.4
if errorlevel 1 call :gagal "profil stockbit"
goto sesudah_bulanan
:lewati_bulanan
echo      (keystats + profil dilewati - belum 28 hari sejak panen terakhir)
:sesudah_bulanan
REM [E3] Backup screenshot kontributor (B16 — manifest via RPC sejak
REM 28 Agu, 100%% tanpa sesi Claude Code; idempoten, tak pernah hapus).
"%PYEXE%" scripts\backup_screenshot.py
if errorlevel 1 call :gagal "backup screenshot"

echo.
echo [R] Penjaga radar WDWL - deteksi edisi tertinggal, hari bursa dari IHSG
echo     yang baru dijahit langkah [B]. Tarik+transkrip TIDAK bisa dari bat:
echo     Gmail MCP cuma ada di sesi Claude Cowork, dan wdwl.png tabel GAMBAR
echo     butuh visi. Basi = peringatan + .radar_basi.json; pemicu: Radar Masuk.
"%PYEXE%" scripts\cek_radar_basi.py
if errorlevel 1 call :gagal "radar WDWL tertinggal - peringatan"

echo.
echo [F] Commit data hasil panen (TANPA push - push tetap keputusan Johan)...
REM ── Sapuan 6 Sep 2026 (antrean #10) ──────────────────────────────────────
REM Johan menemukan tiga berkas data yang tak pernah bersih di `git status`.
REM Sebabnya: bat ini MEMBANGUN keluaran lalu tak menyebutnya saat commit.
REM Dienumerasi, bukan ditambal tiga yang kebetulan ketahuan: 40 pasangan
REM produsen-keluaran diperiksa, 26 sudah ada di daftar, 9 tidak — empat di
REM antaranya (aliran_investor, bidoffer, harga_terakhir, grup_konglomerat)
REM tertolong panen sore yang menyebutnya, lima sisanya (rezim_pasar,
REM nilai_jejak, penilaian/, selisih_terkunci, rencana_saham) tak ada di
REM daftar bat mana pun dan cuma ikut kalau JALANKAN_OTOMATIS kebetulan jalan.
REM `penilaian/` yang paling mahal kalau tertinggal: isinya catatan SEKALI
REM TULIS, dan catatan yang tak pernah didorong sama saja dengan tak ada.
REM SATU daftar jalur untuk add DAN commit (#148). Commit ber-pathspec
REM hanya mengambil jalur yang disebut, jadi dua daftar yang berbeda
REM berarti berkas yang sudah di-add tak pernah terdorong dan tertahan
REM di index tanpa satu pun galat - terjadi pada profil_stockbit, dan
REM sebelumnya pada gudang broker tahunan.
set "DATA_JALUR=data-idx/json/ohlc data-idx/json/ohlcv_stockbit data-idx/json/asing data-idx/json/intraday_1h data-idx/json/kartu data-idx/json/ihsg_ohlc_ringkas.json data-idx/json/info_stockbit data-idx/json/keystats_stockbit data-idx/json/profil_stockbit data-idx/json/prob data-idx/json/winrate data-idx/json/screener.json data-idx/json/bandarmologi.json data-idx/json/daftar_emiten.json data-idx/json/broker_harian data-idx/json/broker_tahunan data-idx/json/broker_pivot data-idx/json/broker_rentang data-idx/json/bt data-idx/json/rbs_kandidat.json data-idx/json/harian_papan data-idx/json/jago_papan data-idx/json/ipo.json data-idx/json/pola_screener.json data-idx/json/kategori_broker.json data-idx/json/rekomendasi data-idx/json/rezim_pasar.json data-idx/json/nilai_jejak.json data-idx/json/penilaian data-idx/json/tinjauan_deepdive.json data-idx/json/selisih_terkunci.json data-idx/json/rencana_saham.json data-idx/json/aliran_investor.json data-idx/json/bidoffer.json data-idx/json/harga_terakhir.json data-idx/json/grup_konglomerat.json data-idx/json/tesis_vonis.json data-idx/json/penilaian_tesis data-idx/json/seasonality data-idx/json/rapor_uji data-idx/json/rapor_uji.json data-idx/json/peta_arus.json data-idx/json/broker_puncak"
git add %DATA_JALUR% 2>nul
git commit -m "data: panen buka-laptop otomatis (%date%)" -- %DATA_JALUR%
set COMMIT_RC=%errorlevel%
REM Ditangkap SEGERA sesudah commit. Baris echo di bawah menyetel ulang
REM errorlevel, jadi memeriksanya sesudah echo membuat pemeriksaan itu
REM tak pernah menyala - dan push akan jalan walau tak ada commit baru.

echo.
echo [G] Push live - permintaan Johan 1 Sep 2026 ("serta push live").
REM Aturan lama "push tetap keputusan Johan" DIGANTI di berkas ini saja:
REM ia sendiri yang meminta bat ini mendorong. Yang TIDAK berubah: push
REM hanya dari bat ini, dan hanya SESUDAH gerbang token lolos + commit jadi.
REM
REM `git commit` di atas menyebut berkasnya satu per satu, jadi push ini
REM tak bisa membawa kerja agen lain yang kebetulan ter-stage - pelajaran
REM 18 Agu 2026, ketika commit mengambil seluruh index dan 13 berkas
REM halaman lain terbawa ke commit berjudul lain.
if not "%COMMIT_RC%"=="0" goto lewati_push
set PUSH_GAGAL=
set DORONG_KONFLIK=
REM ---- Dorong data (#198 A, keputusan Johan 15 Sep 2026) ----------------
REM Dulu satu `git push` saja. 15 Sep 2026 CI panen kabar mendorong lebih dulu,
REM push bat buka-laptop ditolak, bat tetap keluar 0, dan data hari itu tidak
REM tayang tanpa satu pun tanda. Sekarang: tarik dengan rebase (autostash,
REM karena pohon kerja bisa berisi suntingan lain), dorong, ulangi sampai 3
REM kali; tetap gagal = PERINGATAN dan kode keluar 1. Commit di atas memakai
REM pathspec, jadi yang terdorong hanya data milik bat ini.
REM PAPAN_JEDA_DORONG (detik antar percobaan) hanya untuk uji.
set DORONG_COBA=0
if not defined PAPAN_JEDA_DORONG set PAPAN_JEDA_DORONG=20
:dorong_ulang
set /a DORONG_COBA+=1
git pull --rebase --autostash origin main
if errorlevel 1 goto dorong_rebase_gagal
REM Autostash yang bentrok TIDAK membuat pull gagal: git keluar 0, menyimpan
REM suntingan di stash, dan meninggalkan berkas berstatus UU berisi penanda
REM konflik (dibuktikan Pemeriksa Akhir #198 dengan git sungguhan). Berkas itu
REM dikembalikan ke versi HEAD; suntingannya tetap ada di `git stash list`.
set DORONG_ADA_KONFLIK=
for /f "delims=" %%f in ('git diff --name-only --diff-filter=U') do set DORONG_ADA_KONFLIK=1
if not defined DORONG_ADA_KONFLIK goto dorong_tanpa_konflik
echo   PERINGATAN: suntingan belum di-commit bentrok dengan commit dari GitHub. Berkas dikembalikan ke versi HEAD,
echo   suntingannya tersimpan di git stash - periksa dengan: git stash list
for /f "delims=" %%f in ('git diff --name-only --diff-filter=U') do (
  echo      %%f
  git checkout HEAD -- "%%f"
)
set DORONG_KONFLIK=1
call :gagal "suntingan lokal bentrok saat tarik - tersimpan di git stash"
:dorong_tanpa_konflik
git push origin HEAD:main
if not errorlevel 1 goto dorong_ok
goto dorong_coba_lagi
:dorong_rebase_gagal
echo   Rebase gagal pada percobaan %DORONG_COBA% - dibatalkan.
git rebase --abort 2>nul
:dorong_coba_lagi
if %DORONG_COBA% GEQ 3 goto dorong_menyerah
"%PYEXE%" -c "import time;time.sleep(%PAPAN_JEDA_DORONG%)"
goto dorong_ulang
:dorong_menyerah
echo   PERINGATAN: push data gagal 3 kali - data sudah di-commit di laptop tapi BELUM tayang.
set PUSH_GAGAL=1
call :gagal "push data gagal 3 kali - data di-commit di laptop tapi BELUM tayang"
goto dorong_selesai
:dorong_ok
echo   Data ter-push ke GitHub pada percobaan %DORONG_COBA%.
:dorong_selesai
goto sesudah_push
:lewati_push
echo   (tak ada commit baru - push dilewati)
:sesudah_push

REM Jalan SUKSES berakhir di :akhir, dan baris ini yang mengantarnya ke
REM sana. Tanpa `goto akhir`, eksekusi jatuh lurus ke :keluar_terkunci di
REM bawah lalu `goto :eof` - jadi `rmdir` di :akhir TAK PERNAH tercapai
REM (tak ada satu pun `goto akhir` di berkas ini sebelum baris ini) dan
REM .panen.lock tertinggal di cakram sesudah tiap jalan yang BERHASIL.
REM Akibatnya berlipat dan senyap: jalan buka-laptop berikutnya DAN panen
REM sore sama-sama melihat kunci itu, mencetak "Pipeline lain sedang
REM jalan", lalu keluar 0 - dari log dan dari Task Scheduler, hari yang
REM tak memanen apa pun terlihat persis seperti hari yang sukses.
REM #238 A: ringkasan + notifikasi. Selalu keluar 0, jadi tak mengubah kode keluar bat.
if defined RINGKAS "%PYEXE%" scripts\ringkas_panen.py "%RINGKAS%" "Panen Buka Laptop"
goto akhir

REM -- #238 A (Johan 23 Sep 2026: "kalau gagal ya kasih tau, biar tidak
REM -- diam-diam saja"). Tiap langkah gagal dicatat ke berkas ringkasan;
REM -- scripts\ringkas_panen.py di ujung bat menambah kelengkapan broker,
REM -- memunculkan notifikasi Windows, dan membuka Notepad bila ada masalah.
REM -- Teks pesan tanpa tanda kurung/persen: dipanggil juga dari blok for.
:gagal
echo   [GAGAL] %~1
if defined RINGKAS echo GAGAL: %~1>> "%RINGKAS%"
goto :eof

REM Keluar karena kunci milik ORANG LAIN. Sengaja tidak lewat :akhir --
REM label itu menghapus kunci, dan menghapus kunci yang baru saja kita
REM hormati berarti membatalkan penjagaannya. Terukur 5 Sep 2026: bat
REM berhenti tanpa sampai langkah commit dan meninggalkan kuncinya; jalan
REM berikutnya akan melihat kunci itu, melapor "sedang jalan", lalu
REM MENGHAPUSNYA -- satu hari panen hilang diam-diam, dan tak ada satu pun
REM galat yang menyebutnya.
:keluar_terkunci
if not "%1"=="auto" pause
goto :eof

:akhir
rmdir "%~dp0..\..\.panen.lock" 2>nul
if not "%1"=="auto" pause
REM Push yang gagal 3 kali (#198 A) wajib terlihat di Task Scheduler.
if defined PUSH_GAGAL exit /b 1
if defined DORONG_KONFLIK exit /b 1
