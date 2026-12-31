# -*- coding: utf-8 -*-
"""Panen Broker Summary GROSS per emiten, satu hari bursa, seluruh pasar.

Johan 22 Agu 2026: *"saya ingin membangun pondasi dulu terkait data broker
summary ini mengingat dengan adanya data autentik ini maka sistem kita
seharusnya bnyk yang dirombak total"*.

## Kenapa GROSS, reguler, per hari

Diukur 22 Agu 2026 (`docs/riset/`):

- Mode **GROSS** reguler menjumlah tepat 1,0000 ke `Volume` IDX di OHLC kita
  pada tiga hari berbeda — jadi ini SELURUH arus order per broker, dua sisi,
  bukan ringkasan top-N. NET bisa diturunkan dari GROSS; kebalikannya tidak.
- Rentang dari server **tidak aditif di atas ±2 tahun** (lima potongan setahun
  = 117,7 jt lot; rentang utuh = 84,2 jt) dan dipotong di 100 broker tanpa
  tanda. Maka yang disimpan adalah HARI, dan rentang dijumlahkan sendiri.
- Hari libur dijawab nol broker, bukan galat. Nol dari API cuma dipercaya
  kalau OHLC kita juga menyatakan tak ada volume hari itu.

## Dua lapis penyimpanan

1. `_arsip-mentah/broker-harian/<KODE>/<YYYY-MM-DD>.json` — balasan utuh, di
   luar git. Yang mahal itu MENGAMBIL; sekali tersimpan, ruas apa pun yang
   nanti dibutuhkan tak berbiaya jaringan. Berkas yang sudah ada dilewati
   (idempoten), jadi jalan ulang hanya menambal yang bolong.
2. `data-idx/json/broker_harian/<KODE>.json` — ringkas, JENDELA_HARI hari
   terakhir, larik padat per broker. Ukurannya dijaga: ±137 baris x 40 byte
   = ±5 KB/hari/emiten; 20 hari x 963 emiten ≈ 95 MB di repo. Memperlebar
   jendela = memperbesar repo secara linear — putuskan sadar, jangan geser
   angkanya diam-diam.

## Cek silang yang dicetak, bukan dipercaya

Tiap hari-emiten: `Σ beli_lot x 100` dibandingkan ke `Volume` OHLC tanggal
itu, rasionya disimpan sebagai `cocok_volume`. Kalau melenceng >1% dicetak
sebagai peringatan — itu tanda datanya belum lengkap di sisi Stockbit (panen
terlalu awal) atau OHLC kita yang bolong.

Pakai:
    python scripts/panen_broker_harian.py                   # tanggal = bar OHLC terakhir
    python scripts/panen_broker_harian.py --tanggal 2026-08-21
    python scripts/panen_broker_harian.py --hanya BUMI,DSSA --jeda 0.5
    python scripts/panen_broker_harian.py --uji             # uji bawaan, nol jaringan
"""
from __future__ import annotations

import argparse
import json
import sys
import threading
import time

import requests
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
AKAR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(AKAR / "scripts"))
from arsip_mentah import AKAR_ARSIP  # noqa: E402 - satu akar, lihat #165 B2

DIR_JSON = AKAR / "data-idx" / "json"
DIR_OHLC = DIR_JSON / "ohlc"
DAFTAR = DIR_JSON / "daftar_emiten.json"
KELUARAN = DIR_JSON / "broker_harian"
ARSIP = AKAR_ARSIP / "broker-harian"
WIB = timezone(timedelta(hours=7))

URL = "https://exodus.stockbit.com/marketdetectors/{kode}"
# Batas `limit` yang masih dijawab berisi — terukur 3 Sep 2026 (lihat komentar
# di _ambil_sekali). Di atas ini sumber menjawab 200 dengan brokers kosong.
LIMIT_BROKER = 50
# Varian panen per hari. `reguler` = dasar (semua investor, pasar reguler) dan
# satu-satunya yang masuk cek silang volume. `asing` & `nego` diminta Johan
# 22 Agu 2026 ("panen juga asing dan nego") sesudah layar Stockbit membuktikan
# pecahannya konsisten. Domestik TIDAK dipanen — itu reguler dikurangi asing.
#
# 23 Agu 2026 — Johan: "ayolah ambil semua data itu". Diperluas jadi 12 varian:
# 3 papan x {ALL, FOREIGN} x {GROSS, NET}. Yang SENGAJA tidak dipanen:
#   * DOMESTIC — terukur = ALL - FOREIGN, cocok persis (BUMI 21 Agu: beli
#     997.576.688.400 dan jual 48.185.368 dua-duanya sama). Diturunkan gratis.
#   * TUNAI ternyata TIDAK selalu kosong (3 dari 12 sampel ada isi: BUMI 15 Jul
#     2 broker, TPIA 21 Agu 3 broker) — karena itu ikut dipanen, bukan dilewat.
# NET dipanen TERPISAH karena definisinya belum terpecahkan: dua percobaan
# menurunkannya dari GROSS gagal untuk mayoritas broker (BUMI 9/80 cocok,
# BBCA 19/69, TPIA 19/74) walau sebagian cocok persis. Aman dipanen, bukan
# terbukti mustahil diturunkan.
VARIAN = {
    "reguler":      ("MARKET_BOARD_REGULER", "INVESTOR_TYPE_ALL",     "TRANSACTION_TYPE_GROSS"),
    "asing":        ("MARKET_BOARD_REGULER", "INVESTOR_TYPE_FOREIGN", "TRANSACTION_TYPE_GROSS"),
    "nego":         ("MARKET_BOARD_NEGO",    "INVESTOR_TYPE_ALL",     "TRANSACTION_TYPE_GROSS"),
    "nego-asing":   ("MARKET_BOARD_NEGO",    "INVESTOR_TYPE_FOREIGN", "TRANSACTION_TYPE_GROSS"),
    "tunai":        ("MARKET_BOARD_TUNAI",   "INVESTOR_TYPE_ALL",     "TRANSACTION_TYPE_GROSS"),
    "tunai-asing":  ("MARKET_BOARD_TUNAI",   "INVESTOR_TYPE_FOREIGN", "TRANSACTION_TYPE_GROSS"),
    "net":          ("MARKET_BOARD_REGULER", "INVESTOR_TYPE_ALL",     "TRANSACTION_TYPE_NET"),
    "net-asing":    ("MARKET_BOARD_REGULER", "INVESTOR_TYPE_FOREIGN", "TRANSACTION_TYPE_NET"),
    "net-nego":     ("MARKET_BOARD_NEGO",    "INVESTOR_TYPE_ALL",     "TRANSACTION_TYPE_NET"),
    "net-nego-asing": ("MARKET_BOARD_NEGO",  "INVESTOR_TYPE_FOREIGN", "TRANSACTION_TYPE_NET"),
    "net-tunai":    ("MARKET_BOARD_TUNAI",   "INVESTOR_TYPE_ALL",     "TRANSACTION_TYPE_NET"),
    "net-tunai-asing": ("MARKET_BOARD_TUNAI","INVESTOR_TYPE_FOREIGN", "TRANSACTION_TYPE_NET"),
}


def nama_arsip(tanggal: str, varian: str) -> str:
    """reguler tetap `<tgl>.json` (kompatibel 2.318 berkas BUMI yang sudah ada)."""
    return f"{tanggal}.json" if varian == "reguler" else f"{tanggal}.{varian}.json"
JENDELA_HARI = 20
# Tanpa kolom avg: terukur 22 Agu 2026 atas 26.172 baris, avg Stockbit = nilai ÷
# (lot × 100) dengan selisih maks 0,3% (pembulatan ke rupiah bulat). Diturunkan
# di pembaca lebih teliti DAN memangkas berkas 38%. Mentah di arsip tetap utuh.
# `avg` per broker (netbs_buy_avg_price / netbs_sell_avg_price) TIDAK disimpan
# — bisa diturunkan, dan itu sekarang TERUKUR, bukan diasumsikan:
#
#     avg = nilai / (lot * 100)
#
# Diuji 23 Agu 2026 atas 120 hari BUMI: 8.384 baris beli dan 7.995 baris jual,
# median rasio hitung-ulang/tersimpan tepat 1,000000 dengan p1 dan p99 juga
# 1,0000 — cocok 100,00%, dan nol baris ber-lot nol yang membuat pembagian tak
# terdefinisi.
#
# JEBAKANNYA `* 100`: lot harus dikonversi ke lembar dulu. Yang memakai
# `nilai / lot` mentah meleset tepat 100x — dan 100x itu besaran yang mudah
# disangka "satuan lain" alih-alih dikenali sebagai salah rumus.
#
# Catatan proses: penghapusan ruas ini dilakukan LEBIH DULU dan baru diuji
# sesudah Johan bertanya "sudah di uji dulu? sebelum dibuang?". Urutan yang
# benar kebalikannya (aturan proyek: ukur definisinya dulu sebelum menurunkan
# satu ruas dari ruas lain). Hasilnya kebetulan membenarkan keputusannya.
# Nama kolom yang IKUT DITULIS ke kepala tiap berkas gudang. Ia bukan
# dokumentasi: pembaca memakainya untuk tahu isi lariknya. Ketinggalan satu
# jalan saja dan berkasnya menyatakan lima kolom sementara barisnya delapan —
# terjadi persis begitu di #81, dan tak ada satu pun galat yang menyebutnya.
# `uji bawaan` sekarang menahan itu: len(KOLOM) wajib sama dengan panjang baris.
KOLOM = ["broker", "beli_lot", "beli_nilai", "jual_lot", "jual_nilai",
         "freq_beli", "freq_jual", "jenis"]
TOLERANSI_VOLUME = 0.01


def baca(p: Path):
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except Exception:  # noqa: BLE001
        return None


def _angka(v) -> float:
    if v is None:
        return 0.0
    if isinstance(v, (int, float)):
        return float(v)
    try:
        return float(str(v).strip())
    except ValueError:
        return 0.0


# ── Normalisasi ─────────────────────────────────────────────────────────────
# ── Penjaga laju: jawaban kosong beruntun = sumber menolak, bukan data tak ada ──
# 3 Sep 2026 pagi: sumber menjawab 200 "Successfully retrieved" dengan brokers
# KOSONG untuk 962 emiten berturut — bukan 429, bukan 401 — sementara BBCA
# 24 Agu (limit 50) tetap berisi dan 21 Agu berkedip berisi/kosong dalam dua
# menit. Itu pembatasan laju yang diam, dan menggilingnya 962×6 kali hanya
# memperpanjang blokirnya. Aturan proyek: penolakan beruntun → BERHENTI dan
# catat, bukan diulang sampai tembus. Kanari = satu emiten & tanggal yang
# terbukti berisi; kalau kanari pun kosong sesudah beberapa kali jeda, hentikan
# jalan ini dengan pesan yang menyebut sebabnya.
AMBANG_KOSONG = 12       # jawaban "nol broker padahal ada volume" beruntun
# Henti dini (#77 B): kalau sumber belum menerbitkan hari ini, tiap emiten
# menghabiskan satu permintaan untuk mendengar hal yang sama. 962 emiten x
# 6 varian = ±65 menit menunggu jawaban yang sudah diketahui sejak emiten
# ke-20. Angkanya 20, bukan 5: emiten sepi memang wajar kosong, dan
# dua puluh berturut-turut TANPA satu pun berhasil baru berarti sumbernya.
AMBANG_BELUM_TERBIT = 20
# #233: sesudah satu putaran penuh, bila > BATAS_TUNDA emiten masih tanpa
# reguler padahal IDX bervolume, jeda lalu ulangi (berkas yang sudah ada
# dilewati, jadi yang diminta hanya sisanya). Sumber memberi jatah panggilan
# per periode (#218); jeda memberi jatah itu waktu pulih. Tetap tersisa =
# keluar non-nol supaya bat/CI mencatat gagal, bukan "962 tersimpan".
BATAS_TUNDA = 0.10
MIN_EMITEN_ULANG = 50   # putaran ulang hanya untuk panen massal, bukan --hanya satu emiten
KANARI_COBA = 5
KANARI_JEDA = 60         # detik antar percobaan kanari


def _kanari_tanggal() -> str | None:
    """Tanggal BBCA di cakram yang ≥10 hari lalu dan punya ≥30 baris broker
    reguler — cukup tua supaya sudah pasti terbit, cukup ramai supaya jawaban
    berisi tak bisa disamakan dengan hari sepi."""
    d = baca(KELUARAN / "BBCA.json") or {}
    hari = d.get("hari") or {}
    batas = (datetime.now().date() - timedelta(days=10)).isoformat()
    calon = [t for t, h in hari.items() if t <= batas and len((h or {}).get("broker") or []) >= 30]
    return max(calon) if calon else None


def _kanari(token: str) -> int:
    """Kembalikan 0 bila sumber menjawab berisi lagi; SystemExit bila tidak."""
    tgl = _kanari_tanggal()
    if not tgl:
        print("  kanari: tak ada tanggal BBCA yang layak di cakram — lanjut tanpa penjaga")
        return 0
    for i in range(1, KANARI_COBA + 1):
        st, isi = ambil(token, "BBCA", tgl)
        n = len((((isi if isinstance(isi, dict) else {}).get("data") or {}).get("broker_summary") or {}).get("brokers_buy") or [])
        if st == 200 and n:
            print(f"  kanari BBCA {tgl}: {n} broker — sumber menjawab lagi, lanjut")
            return 0
        print(f"  kanari BBCA {tgl}: HTTP {st}, {n} broker — percobaan {i}/{KANARI_COBA}, jeda {KANARI_JEDA}s")
        time.sleep(KANARI_JEDA)
    raise SystemExit(
        f"BERHENTI: {AMBANG_KOSONG} jawaban kosong beruntun dan kanari BBCA {tgl} tetap kosong "
        f"{KANARI_COBA}x — sumber membatasi laju atau token tak berhak data. "
        "Jangan diulang sekarang; coba lagi nanti dengan jeda lebih besar."
    )


def _reguler_tersimpan(keluaran: dict | None, tanggal: str) -> bool:
    """Benar bila berkas keluaran emiten sudah memuat baris broker REGULER
    untuk `tanggal` — dipakai sebagai wasit "sumber sudah siap" sebelum varian
    lain yang kosong diizinkan tersimpan (lihat komentar di jalur simpan)."""
    hari = ((keluaran or {}).get("hari") or {}).get(tanggal) or {}
    return bool(hari.get("broker"))


def padatkan(mentah: dict) -> tuple[list[list], dict]:
    """Balasan GROSS -> (baris padat per broker, ringkasan bandar_detector).

    Mode GROSS menaruh satu broker di KEDUA daftar (beli dan jual) dengan ruas
    masing-masing; keduanya digabung per kode jadi satu baris. Tanda negatif
    sisi jual dibuang — besaran disimpan, arah sudah jelas dari kolomnya.

    Kolom internal (yang disimpan ke berkas dipilih `padat_baris`):
    0 kode · 1 lot beli · 2 nilai beli · 3 harga rata-rata beli · 4 lot jual ·
    5 nilai jual · 6 harga rata-rata jual · 7 frekuensi beli · 8 frekuensi
    jual · 9 jenis broker.

    **Frekuensi disimpan DUA, bukan satu.** Terukur atas 40 hari sampel di 8
    emiten: dari 1.606 broker yang muncul di kedua sisi, 1.574 (98%) punya
    frekuensi beli dan jual yang BERBEDA (BBCA 31 Agu: TP 63 vs 507).
    Menyimpan satu angka berarti salah pada 98% baris tanpa satu pun galat.

    **Harga rata-rata TIDAK disimpan** — bukan karena kelihatan tak perlu,
    melainkan karena terukur turunan murni: `netbs_buy_avg_price` sama dengan
    `bval ÷ (blot × 100)` dengan simpangan maksimum 2,2e-16 (epsilon float)
    atas 4.044 baris beli dan 3.829 baris jual, nol baris meleset >0,5%.
    Halaman sudah menurunkannya sendiri lewat `hargaRata()`. Usulan awal #81
    menyebut ruas ini; pengukurannya yang membatalkan, dan menyimpannya berarti
    menambah ±10 byte per baris di gudang 2,1 GB untuk nol informasi baru.

    Dua ruas mentah lain juga terbukti turunan: `blotv` = lot × 100 (lembar;
    median 100,000 atas 2.004 baris) dan `bvalv` = `bval` persis (2.004 dari
    2.004 baris identik).
    """
    data = (mentah or {}).get("data") or {}
    bs = data.get("broker_summary") or {}
    per: dict[str, list] = {}

    def baris(kode: str) -> list:
        return per.setdefault(kode, [kode, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, ""])

    for b in bs.get("brokers_buy") or []:
        kode = (b.get("netbs_broker_code") or "").strip().upper()
        if kode:
            r = baris(kode)
            r[1] += _angka(b.get("blot"))
            r[2] += _angka(b.get("bval"))
            r[3] = r[3] or _angka(b.get("netbs_buy_avg_price"))
            r[7] += _angka(b.get("freq"))
            r[9] = r[9] or jenis_broker(b.get("type"))
    for b in bs.get("brokers_sell") or []:
        kode = (b.get("netbs_broker_code") or "").strip().upper()
        if kode:
            r = baris(kode)
            r[4] += abs(_angka(b.get("slot")))
            r[5] += abs(_angka(b.get("sval")))
            r[6] = r[6] or _angka(b.get("netbs_sell_avg_price"))
            r[8] += _angka(b.get("freq"))
            r[9] = r[9] or jenis_broker(b.get("type"))

    urut = sorted(per.values(), key=lambda r: (r[2] - r[5]), reverse=True)
    bd = data.get("bandar_detector") or {}
    ringkas = {
        "n_beli": len(bs.get("brokers_buy") or []),
        "n_jual": len(bs.get("brokers_sell") or []),
        "total_lot": round(sum(r[1] for r in urut)),
        "total_nilai": round(sum(r[2] for r in urut)),
        "avg": bd.get("average"),
        "top1_pct": (bd.get("top1") or {}).get("percent"),
        "top3_pct": (bd.get("top3") or {}).get("percent"),
        "top5_pct": (bd.get("top5") or {}).get("percent"),
        "accdist": bd.get("broker_accdist"),
    }
    return urut, ringkas


def cocok_volume(total_lot: float, volume_idx) -> float | None:
    """Σ beli_lot x 100 dibagi Volume IDX; None kalau OHLC tak punya volume."""
    if not volume_idx:
        return None
    return round(total_lot * 100 / volume_idx, 4)


# Jenis broker seperti dilaporkan sumbernya, disingkat satu huruf karena ia
# terulang di tiap baris di gudang 2,1 GB. TIGA nilai, bukan dua — terukur
# atas 40 hari sampel: Lokal 2.279, Asing 1.281, **Pemerintah 301**. Kategori
# ketiga itu tak ada di kurasi tangan yang dipakai layar sekarang, jadi
# nilainya disimpan APA ADANYA di sini; pemetaannya ke "sisi" di layar
# diputuskan di tempat lain, dan tak bisa diputuskan dengan membuang datanya.
JENIS_BROKER = {"Asing": "A", "Lokal": "L", "Pemerintah": "P"}


def jenis_broker(nilai) -> str:
    """"Asing"/"Lokal"/"Pemerintah" -> "A"/"L"/"P"; yang tak dikenal -> "".

    Nilai baru dari sumber sengaja jatuh ke "" (tidak diketahui), bukan ke
    salah satu huruf yang ada: menebak kategori broker salah lebih mahal
    daripada mengakui belum tahu, dan "" gampang dicari kalau sumbernya
    menambah kategori.
    """
    return JENIS_BROKER.get((nilai or "").strip(), "")


def padat_baris(baris: list[list]) -> list[list]:
    """Baris untuk disimpan — sepuluh kolom, indeks 0-4 TIDAK bergeser.

    Ruas baru (#81) ditambahkan di UJUNG dengan sengaja: pembaca lama membaca
    `r[0]`..`r[4]` dan tetap benar tanpa disentuh, dan pembaca yang belum tahu
    ruas baru cukup memeriksa panjang lariknya.

    5 frekuensi beli · 6 frekuensi jual · 7 jenis broker (A/L/P). Harga
    rata-rata tak ikut: terbukti turunan dari nilai ÷ lot (lihat `padatkan`).
    """
    return [[r[0], round(r[1]), round(r[2]), round(r[4]), round(r[5]),
             round(r[7]), round(r[8]), r[9]]
            for r in baris]


def perbarui_ringkas(lama: dict | None, kode: str, tanggal: str, baris: list[list],
                     ringkas: dict, jendela: int = JENDELA_HARI, varian: str = "reguler") -> dict:
    """Sisipkan satu hari (satu varian) ke berkas ringkas per emiten, potong ke `jendela`.

    `reguler` mengisi `ringkas`/`broker` di akar hari itu (bentuk lama); varian
    lain bersarang di bawah namanya — `hari[tgl]["asing"]`, `hari[tgl]["nego"]`.
    """
    d = lama if isinstance(lama, dict) and lama.get("kode") == kode else {}
    hari = dict(d.get("hari") or {})
    isi = {"ringkas": ringkas, "broker": padat_baris(baris)}
    if varian == "reguler":
        hari[tanggal] = {**(hari.get(tanggal) or {}), **isi}
    else:
        hari[tanggal] = {**(hari.get(tanggal) or {}), varian: isi}
    tgl = sorted(hari)[-jendela:]
    # Label sumber DITURUNKAN dari isi, bukan diketik tetap. Versi lama
    # menuliskan "GROSS, reguler, semua investor" apa adanya, dan itu masih
    # benar saat berkas ini cuma memuat satu varian. Begitu panen 12 varian
    # masuk, label itu tak ikut berubah — 963 berkas menyatakan dirinya
    # reguler-saja padahal separuh isinya NET, dan tak ada satu pun galat.
    # Diturunkan begini, ia tak bisa basi lagi tanpa datanya ikut berubah.
    tersedia = sorted({v for t in tgl for v in (hari[t] or {}) if v != "ringkas"})
    return {
        "kode": kode,
        "jendela_hari": jendela,
        "kolom": KOLOM,
        "sumber": "Stockbit marketdetectors",
        "varian": tersedia,
        "diperbarui": datetime.now(WIB).isoformat(timespec="seconds"),
        "hari": {t: hari[t] for t in tgl},
    }


# ── Jaringan ────────────────────────────────────────────────────────────────
#
# SATU Session dipakai bersama semua thread, dengan kolam koneksi selebar
# jumlah thread. Sebelum ini tiap panggilan memakai `requests.get()` telanjang
# yang membuka koneksi TCP+TLS BARU lalu membuangnya — pada 3.700 permintaan
# per menit itu berarti 3.700 jabat-tangan TLS, dan sistem kehabisan port
# sementara. Terukur 23 Agu 2026: 44 thread bersih (0,03% gagal), 50 thread
# patah dengan 389 `ConnectionError: Max retries exceeded` — bukan ditolak
# server (nol 429/403), melainkan koneksi tak terbentuk.
#
# requests.Session memakai ulang koneksi (keep-alive), jadi jabat tangan cuma
# terjadi sekali per koneksi alih-alih sekali per permintaan. `pool_maxsize`
# WAJIB >= jumlah thread; bawaannya 10, dan kolam yang lebih sempit dari
# jumlah thread justru membuat thread saling menunggu tanpa galat yang
# terlihat — lambat tanpa sebab yang kelihatan.
_sesi = None
_kunci_sesi = None


# Bawaan 512, bukan 128: kolam yang lebih SEMPIT dari jumlah thread membuat
# thread saling menunggu giliran koneksi — lambat tanpa satu pun galat yang
# menyebutnya. Kolam yang lebih lebar dari yang terpakai tak merugikan
# (koneksi menganggur ditutup sendiri), jadi batas atasnya dibuat longgar.
def sesi(maks: int = 512):
    """Session bersama, dibuat sekali. Aman dipanggil dari banyak thread."""
    global _sesi, _kunci_sesi
    import threading
    if _kunci_sesi is None:
        _kunci_sesi = threading.Lock()
    with _kunci_sesi:
        if _sesi is None:
            import requests
            from requests.adapters import HTTPAdapter
            s = requests.Session()
            ad = HTTPAdapter(pool_connections=maks, pool_maxsize=maks, max_retries=0)
            s.mount("https://", ad)
            s.mount("http://", ad)
            _sesi = s
    return _sesi


# Berapa kali satu permintaan dicoba ulang saat KONEKSINYA yang gagal — bukan
# saat server menolak. Ditambahkan 30 Agu 2026 sesudah satu
# `ConnectionResetError(10054)` menjatuhkan seluruh langkah broker di
# scripts/jalankan/JALANKAN_BUKA_LAPTOP.bat: traceback penuh tercetak ke layar, `.bat` menelannya
# dengan "(broker gagal - lanjut)", dan hari itu tak terpanen tanpa ada yang
# mencatat apa pun. Reset koneksi hampir selalu sesaat — sisi server menutup
# koneksi keep-alive yang dikira masih hidup — jadi mencoba lagi biasanya
# cukup, dan tanpa retry satu paket yang hilang berharga satu hari data.
#
# Yang TIDAK di-retry: balasan HTTP apa pun, termasuk 401/403/429. Itu jawaban
# server, bukan kegagalan jaringan, dan mengulangnya hanya memperburuk
# (khususnya 401 — lihat larangan memutar token di CLAUDE.md).
COBA_KONEKSI = 3

# Batas laju SELURUH proses, bukan per utas (#215). Terukur 19 Sep 2026 atas
# BBCA hari lama yang pasti berisi, tahap 90 detik: 0,5 / 1 / 1,5 / 2 panggilan
# per detik nol kosong (45/90/135/180 panggilan); 3 per detik mulai kosong di
# panggilan ke-190 (detik ke-63) dan 30% kosong sesudahnya, pulih 30 detik
# kemudian. Jadi sumber memasang jatah per menit di antara 120 dan ±180, dan
# melampauinya dijawab 200 "Successfully retrieved" dengan broker KOSONG.
# Sebelum ini laju hanya diatur `--paralel`/`--jeda` (48 utas x jeda 0,4 =
# puluhan panggilan per detik): 16-18 Sep 2026 dua pertiga emiten kosong.
# (Diperiksa: arsip asing bernilai nol 16-18 Sep TIDAK melonjak — 78-86 per
# hari bertentangan dengan catatan asing bursa, sama dengan 61-82 di hari
# normal — jadi tak ada arsip yang perlu dikarantina.)
# Jatah jangka panjang juga ada: susulan 1,5/detik selama 25 menit tetap
# berselang-seling kosong, dan sesudah ±15 ribu panggilan sehari bahkan
# 0,5/detik kosong. Besarnya belum terukur; 1/detik = satu panen 962 x 6
# varian ±1,5 jam, masih di dalam batas waktu CI 150 menit.
# 22 Sep 2026 (#216, Johan: "kerjakan #216"): dinaikkan ke 2/detik, batas
# jangka pendek yang terukur bersih, supaya satu hari ±45 menit. Kalau kanari
# kembali berselang-seling kosong, turunkan lagi ke 1.
LAJU_MAKS = 2.0
_kunci_laju = threading.Lock()
_giliran = [0.0]


def _tunggu_giliran() -> None:
    """Jatah waktu satu panggilan; utas yang antre tidur sampai gilirannya."""
    with _kunci_laju:
        t = max(time.monotonic(), _giliran[0])
        _giliran[0] = t + 1 / LAJU_MAKS
    time.sleep(max(0.0, t - time.monotonic()))


def ambil(token: str, kode: str, tanggal: str, pasar: str = "MARKET_BOARD_REGULER",
          investor: str = "INVESTOR_TYPE_ALL",
          transaksi: str = "TRANSACTION_TYPE_GROSS"):
    for i in range(COBA_KONEKSI):
        try:
            return _ambil_sekali(token, kode, tanggal, pasar, investor, transaksi)
        except requests.exceptions.RequestException as e:
            if i == COBA_KONEKSI - 1:
                # Pesan SATU BARIS, bukan traceback bertingkat: yang berguna
                # bagi pembaca layar cuma emiten, tanggal, dan sebabnya.
                raise RuntimeError(
                    f"koneksi gagal {COBA_KONEKSI}x untuk {kode} {tanggal} "
                    f"({pasar}/{investor}): {type(e).__name__}"
                ) from None
            time.sleep(0.8 * (i + 1))
    raise AssertionError("tak tercapai")


def _ambil_sekali(token: str, kode: str, tanggal: str, pasar: str,
                  investor: str, transaksi: str):
    _tunggu_giliran()
    r = sesi().get(URL.format(kode=kode), headers={
        "Authorization": f"Bearer {token}", "Origin": "https://stockbit.com",
        "Referer": "https://stockbit.com/",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    }, params={
        "from": tanggal, "to": tanggal,
        "transaction_type": transaksi,
        "market_board": pasar,
        "investor_type": investor,
        # 50, BUKAN 100. Terukur 3 Sep 2026 pagi (BBCA 21 Agu, token hidup):
        # limit 5/20/50 → 50 baris; 51/55/60/70/80/90/99/100 → 200 "Successfully
        # retrieved" dengan brokers KOSONG — sumber memasang batas 50 dan
        # menjawab kosong alih-alih 400. Dengan 100, panen semalam menulis 895
        # emiten kosong (asing/nego/tunai) dan pagi ini 962 "belum siap".
        # Ikutan yang belum terjawab: emiten dengan >50 broker per sisi (BBCA
        # 76 di 1 Sep) tak lagi muat satu panggilan; offset/page/skip/start
        # diuji dan tak berpengaruh — pengujian jatuh di jendela jawaban kosong,
        # jadi belum konklusif. Lihat docs/referensi & jejak #359.
        "limit": LIMIT_BROKER,
    }, timeout=60)
    return r.status_code, (r.json() if r.status_code == 200 else r.text[:200])


def tulis_ulet(p: Path, teks: str, coba: int = 10) -> None:
    """Tulis berkas dengan coba ulang — Windows kadang menolak sesaat (Errno 22/13)
    saat berkas yang sama sedang dibaca/ditulis proses lain (pemindai, sinkron,
    atau panen lain yang menyentuh emiten yang sama). 22 Agu 2026 satu penolakan
    sesaat pada `broker_harian/BUMI.json` mematikan backfill 40 menit di hari
    ke-1.900 dari 2.352. Pola sama dengan `_tulis_ulet` di panen_ohlc.py.
    27 Agu 2026: coba 5→10 — ISSP gagal 5 percobaan saat dua rantai panen
    sempat menulis bersamaan; backoff 0,5s×i total ±27 detik kini."""
    for i in range(coba):
        try:
            p.write_text(teks, encoding="utf-8")
            return
        except OSError:
            if i == coba - 1:
                raise
            time.sleep(0.5 * (i + 1))


def tanggal_bawaan() -> str:
    """Bar OHLC terakhir BBCA — hari bursa terakhir yang sudah kita punya."""
    d = baca(DIR_OHLC / "BBCA.json") or {}
    bar = [b for b in d.get("d", []) if b]
    if not bar:
        raise SystemExit("OHLC BBCA kosong — jalankan panen_ohlc.py dulu.")
    # Bar hari berjalan sudah ada sejak pagi tapi masih kosong; memakainya
    # membuat panen tanpa --tanggal menyasar hari yang datanya belum terbit.
    from bar_berisi import tanggal_terakhir
    return tanggal_terakhir(bar) or bar[-1][0]


def volume_idx(kode: str, tanggal: str):
    d = baca(DIR_OHLC / f"{kode}.json") or {}
    for b in d.get("d", []):
        if b and b[0] == tanggal:
            return b[5]
    return None


def status_cakram(kode_semua: list[str], tanggal: str) -> dict[str, int]:
    """Hitung dari BERKAS, bukan dari pencacah permintaan (#233): `n["ok"]`
    menghitung panggilan sukses per emiten-varian, jadi "962 tersimpan" bisa
    tercetak walau 2/3 emiten tak punya reguler sama sekali (17 Sep 2026)."""
    st = {"tersimpan": 0, "ditunda": 0, "tanpa_bar": 0}
    for kode in kode_semua:
        if (ARSIP / kode / nama_arsip(tanggal, "reguler")).exists():
            st["tersimpan"] += 1
            continue
        vol = volume_idx(kode, tanggal)
        if vol is None:
            st["tanpa_bar"] += 1
        else:
            # vol == 0 diarsipkan pemanen (hari tak diperdagangkan), jadi yang
            # sampai di sini dengan vol 0 pun memang belum tersimpan.
            st["ditunda"] += 1
    return st


_berkas_kunci = None


def _kunci_proses() -> None:
    """Satu panen broker sekaligus di mesin ini (#215). CI rumah, panen sore,
    dan buka-laptop memanggil skrip ini; dua yang berjalan bersamaan
    menggandakan laju dan menembus jatah sumber. Proses kedua MENUNGGU, lalu
    jalan dengan arsip yang sudah terisi — jadi yang ia minta tinggal sisanya.
    Kunci berkas OS lepas sendiri saat proses mati, jadi tak ada kunci basi."""
    global _berkas_kunci
    p = ARSIP / ".panen-broker.lock"
    p.parent.mkdir(parents=True, exist_ok=True)
    _berkas_kunci = open(p, "a+")
    tunggu = 0
    while True:
        try:
            if sys.platform == "win32":
                import msvcrt
                _berkas_kunci.seek(0)
                msvcrt.locking(_berkas_kunci.fileno(), msvcrt.LK_NBLCK, 1)
            else:
                import fcntl
                fcntl.flock(_berkas_kunci, fcntl.LOCK_EX | fcntl.LOCK_NB)
            return
        except OSError:
            if tunggu % 300 == 0:
                print(f"  panen broker lain sedang berjalan — menunggu ({tunggu // 60} menit)", flush=True)
            time.sleep(10)
            tunggu += 10


def jalankan(a) -> int:
    from stockbit_token import token_segar

    tanggal = a.tanggal or tanggal_bawaan()
    daftar = (baca(DAFTAR) or {}).get("emiten") or []
    kode_semua = [e["kode"] for e in daftar if e.get("kode")]
    if a.hanya:
        pilih = {k.strip().upper() for k in a.hanya.split(",") if k.strip()}
        kode_semua = [k for k in kode_semua if k in pilih] or sorted(pilih)
    if a.batas:
        kode_semua = kode_semua[: a.batas]

    varian_semua = [v.strip() for v in (getattr(a, "varian", None) or "reguler").split(",") if v.strip()]
    for v in varian_semua:
        if v not in VARIAN:
            raise SystemExit(f"varian tak dikenal: {v} (pilihan: {', '.join(VARIAN)})")

    paralel = max(1, int(getattr(a, "paralel", 1) or 1))
    varian_aktif: list[str] = list(varian_semua)
    _kunci_proses()
    tok = {"v": token_segar()}
    if len(kode_semua) > 1:
        print(f"Panen broker GROSS {tanggal} — {len(kode_semua)} emiten, "
              f"{len(varian_semua)} varian, jeda {a.jeda}s, paralel {paralel}")
    mulai = time.time()

    # Pencacah dipakai banyak utas; satu kunci untuk semuanya. `kosong`
    # dulu "beruntun" - di kolam utas urutan tak lagi berarti, jadi yang
    # dihitung sekarang kosong yang MENUMPUK dan direset tiap ada yang
    # berhasil. Ambangnya sama, artinya sedikit lebih longgar; kanari yang
    # jadi wasit akhirnya, dan ia tak berubah.
    kunci = threading.Lock()
    # Kanari HANYA satu pada satu waktu (diukur 7 Sep 2026 22:0x).
    #
    # Jalan pertama dengan 64 utas memperlihatkan cacatnya telak: puluhan
    # utas menyentuh ambang kosong hampir bersamaan, masing-masing memulai
    # kanarinya SENDIRI, dan log penuh percobaan kanari yang saling
    # menimpa - sebagian menjawab "50 broker, lanjut" sementara sebagian
    # lain menjawab "HTTP 200, 0 broker" untuk tanggal yang SAMA. Itu
    # bukan sumber yang mati, itu sumber yang membatasi laju karena kami
    # sendiri membanjirinya - dan penjaga laju yang justru menambah
    # permintaan adalah penjaga yang bekerja terbalik.
    kunci_kanari = threading.Lock()
    n = {"ok": 0, "lewat": 0, "kosong": 0, "gagal": 0, "meleset": 0,
         "kosong_menumpuk": 0, "belum_siap": 0, "selesai": 0}
    henti = threading.Event()

    def kanari_sekali() -> int:
        """Kanari di bawah kunci: utas kedua dan seterusnya MENUNGGU
        hasil yang pertama, bukan menembak kanarinya sendiri."""
        with kunci_kanari:
            with kunci:
                # Utas yang antre di belakang kanari yang baru saja lulus
                # tak perlu mengulanginya.
                if n["kosong_menumpuk"] < AMBANG_KOSONG:
                    return n["kosong_menumpuk"]
            return _kanari(tok["v"])

    def satu_emiten(kode: str) -> None:
      i = 0
      if henti.is_set():
        return
      # Reguler jadi wasit kesiapan sumber (#77 B): begitu ia menjawab
      # "belum siap", lima varian sisanya PASTI menjawab hal yang sama -
      # memanggilnya tetap cuma membeli jawaban yang sudah diketahui.
      reguler_belum_siap = False
      for varian in varian_aktif:
        if henti.is_set() or reguler_belum_siap:
            break
        pasar, investor, transaksi = VARIAN[varian]
        ark = ARSIP / kode / nama_arsip(tanggal, varian)
        if ark.exists() and not a.ulang:
            with kunci:
                n["lewat"] += 1
            mentah = baca(ark)
        else:
            st, isi = ambil(tok["v"], kode, tanggal, pasar, investor, transaksi)
            if st == 401:
                # Putaran token sudah dikunci di `stockbit_token.py`
                # (`_KUNCI_PUTAR`), jadi banyak utas yang kena 401 bersamaan
                # tetap memutar SEKALI. Yang perlu dijaga di sini cuma
                # penulisan salinan lokalnya.
                with kunci:
                    # BACA ULANG dari tabel, bukan paksa putar (#105 A): rantai tunggal
                    # sejak 8 Sep 2026 — pemutar satu-satunya cron /api/live-refresh.
                    tok["v"] = token_segar()
                st, isi = ambil(tok["v"], kode, tanggal, pasar, investor, transaksi)
            if st == 429:
                print(f"  {kode}: 429 — jeda 30 detik")
                time.sleep(30)
                st, isi = ambil(tok["v"], kode, tanggal, pasar, investor, transaksi)
            if st != 200:
                with kunci:
                    n["gagal"] += 1
                print(f"  {kode} {varian}: HTTP {st} {str(isi)[:80]}")
                time.sleep(a.jeda)
                continue
            mentah = isi
            dijawab = (mentah.get("data") or {}).get("from")
            if dijawab and dijawab != tanggal:
                with kunci:
                    n["gagal"] += 1
                print(f"  {kode}: server menjawab {dijawab}, diminta {tanggal} — dibuang")
                time.sleep(a.jeda)
                continue
            time.sleep(a.jeda)

        baris, ringkas = padatkan(mentah)
        # Tandai bila salah satu sisi menyentuh batas LIMIT_BROKER: daftarnya
        # TERPOTONG oleh sumber (BBCA 1 Sep punya 76 broker per sisi; sejak
        # 3 Sep 2026 sumber cuma memberi 50). Ditulis ke ringkasan supaya
        # halaman bisa menyatakannya, bukan menyajikan "50 broker" seolah
        # lengkap. Nilai lengkapnya belum bisa diambil — tak ada paginasi.
        _bs = (mentah.get("data") or {}).get("broker_summary") or {}
        if len(_bs.get("brokers_buy") or []) >= LIMIT_BROKER or len(_bs.get("brokers_sell") or []) >= LIMIT_BROKER:
            ringkas["terpotong"] = LIMIT_BROKER
        vol = volume_idx(kode, tanggal)
        if not baris:
            # Reguler nol hanya sah kalau IDX juga nol. Asing/nego nol itu WAJAR
            # (hari tanpa transaksi asing atau tanpa nego) — tetap diarsipkan
            # supaya tak diminta ulang tiap jalan.
            if varian == "reguler":
                with kunci:
                    n["kosong"] += 1
                # Nol broker di reguler punya DUA sebab yang beda nasibnya, dan
                # membedakannya memakai volume IDX hari itu:
                #
                #   volume 0   -> hari itu memang tak diperdagangkan (suspensi
                #                 atau tak ada order bertemu; bar OHLC-nya
                #                 berharga rata keempatnya). Balasan nol itu
                #                 BENAR dan tak akan pernah berubah, jadi
                #                 diarsipkan supaya tak diminta ulang selamanya.
                #   volume > 0 -> ada transaksi tapi sumber tak punya
                #                 rinciannya. Bisa jadi menyusul, jadi TIDAK
                #                 diarsipkan — tetap diminta ulang jalan
                #                 berikutnya.
                #   None       -> tak ada bar OHLC untuk menilai. Diperlakukan
                #                 seperti volume > 0 (tak diarsipkan) karena
                #                 tak tahu bukan alasan untuk berhenti bertanya.
                #
                # Sebelum ini semua kasus sama-sama tak diarsipkan, dan
                # akibatnya terukur: DSSA punya 542 hari mati 2020-2023 yang
                # diminta ulang ke jaringan TIAP jalan dan gagal tiap kali —
                # tercatat sebagai "540 hari gagal" padahal datanya memang tak
                # pernah ada. (Terverifikasi 23 Agu 2026: DSSA 2021-01-15 dan
                # BUMI 2017-08-30 dua-duanya dijawab 200 dengan nol broker,
                # bukan galat jaringan.)
                if vol:
                    print(f"  {kode}: API nol broker padahal IDX volume {vol:,} — belum siap, tak disimpan")
                    reguler_belum_siap = True
                    with kunci:
                        n["kosong_menumpuk"] += 1
                        n["belum_siap"] += 1
                        perlu_kanari = n["kosong_menumpuk"] >= AMBANG_KOSONG
                        # Sumber belum terbit: berhenti, jangan habiskan
                        # 962 x 6 permintaan untuk jawaban yang sama.
                        if n["ok"] == 0 and n["belum_siap"] >= AMBANG_BELUM_TERBIT:
                            henti.set()
                    if henti.is_set():
                        break
                    if perlu_kanari:
                        pulih = kanari_sekali()
                        with kunci:
                            n["kosong_menumpuk"] = pulih
                    continue
                if vol is None:
                    continue
                if not ark.exists():
                    ark.parent.mkdir(parents=True, exist_ok=True)
                    tulis_ulet(ark, json.dumps(mentah, ensure_ascii=False))
                continue
            # Varian NON-reguler kosong padahal IDX mencatat volume: perlakukan
            # SAMA dengan reguler — jangan disimpan. Sebelum ini hanya reguler
            # yang dijaga; asing/nego/tunai kosong ditulis sebagai ringkasan
            # bernilai nol, dan 2 Sep 2026 malam itu yang terjadi pada 895
            # emiten saat token mati diam-diam (200, brokers kosong) — lalu
            # ikut terdorong ke produksi sebagai "tak ada transaksi asing".
            # Nol asing/nego/tunai yang SAH (hari bertransaksi tapi papan itu
            # memang sepi) tak bisa dibedakan dari token mati lewat volume
            # reguler; jalan amannya: kalau reguler hari itu belum tersimpan,
            # varian lain pun ditunda — reguler-lah wasit "sumber sudah siap".
            if vol and not _reguler_tersimpan(baca(KELUARAN / f"{kode}.json"), tanggal):
                print(f"  {kode}/{varian}: API nol broker padahal IDX volume {vol:,} dan reguler belum ada — ditunda, tak disimpan")
                with kunci:
                    n["kosong"] += 1
                    n["kosong_menumpuk"] += 1
                    perlu_kanari = n["kosong_menumpuk"] >= AMBANG_KOSONG
                if perlu_kanari:
                    pulih = kanari_sekali()
                    with kunci:
                        n["kosong_menumpuk"] = pulih
                continue
            if not ark.exists():
                ark.parent.mkdir(parents=True, exist_ok=True)
                tulis_ulet(ark, json.dumps(mentah, ensure_ascii=False))
            out = KELUARAN / f"{kode}.json"
            out.parent.mkdir(parents=True, exist_ok=True)
            tulis_ulet(out, json.dumps(perbarui_ringkas(baca(out), kode, tanggal, [], ringkas, varian=varian),
                                       ensure_ascii=False, separators=(",", ":")))
            continue

        if not ark.exists() or a.ulang:
            ark.parent.mkdir(parents=True, exist_ok=True)
            tulis_ulet(ark, json.dumps(mentah, ensure_ascii=False))

        if varian == "reguler":
            ringkas["cocok_volume"] = cocok_volume(ringkas["total_lot"], vol)
            if ringkas["cocok_volume"] is not None and abs(ringkas["cocok_volume"] - 1) > TOLERANSI_VOLUME:
                with kunci:
                    n["meleset"] += 1
                print(f"  {kode}: total lot x100 = {ringkas['total_lot']*100:,} vs IDX {vol:,} "
                      f"(rasio {ringkas['cocok_volume']})")

        out = KELUARAN / f"{kode}.json"
        out.parent.mkdir(parents=True, exist_ok=True)
        tulis_ulet(out, json.dumps(perbarui_ringkas(baca(out), kode, tanggal, baris, ringkas, varian=varian),
                                   ensure_ascii=False, separators=(",", ":")))
        with kunci:
            n["ok"] += 1
            n["kosong_menumpuk"] = 0
      with kunci:
        n["selesai"] += 1
        i = n["selesai"]
      if i % 100 == 0:
        print(f"  ...{i}/{len(kode_semua)} ({time.time()-mulai:.0f}s)")

    # Urutan PER VARIAN, bukan per emiten (#218, Johan 22 Sep 2026: "kerjakan
    # #218"). Sumber memberi jatah JUMLAH panggilan per periode (21-22 Sep:
    # 1 panggilan/detik pun berhenti di ±280 emiten). Dengan urutan lama tiap
    # emiten memakai 6 panggilan berurutan, jadi jatah habis di emiten ke-300
    # dan 660 emiten tak punya reguler sama sekali. Sekarang `reguler` untuk
    # SEMUA emiten dulu (dasar semua halaman dan wasit kesiapan), baru asing,
    # lalu nego/tunai; yang belum kebagian disusul jalan berikutnya. Isi
    # `varian_aktif` diganti per putaran; `satu_emiten` membacanya lewat closure.
    varian_urut = list(varian_semua)
    maks_tunda = max(0, int(getattr(a, "maks_tunda", 3) or 0))
    jeda_tunda = max(0, int(getattr(a, "jeda_tunda", 300) or 0))
    for putaran in range(maks_tunda + 1):
        for v_giliran in varian_urut:
            varian_aktif[:] = [v_giliran]
            if henti.is_set():
                break
            if paralel == 1:
                for kode in kode_semua:
                    satu_emiten(kode)
            else:
                from concurrent.futures import ThreadPoolExecutor
                with ThreadPoolExecutor(max_workers=paralel) as kolam:
                    for _ in kolam.map(satu_emiten, kode_semua):
                        pass
            if len(varian_urut) > 1:
                print(f"  varian {v_giliran} selesai: {n['ok']} panggilan sukses, {n['kosong']} kosong ({time.time()-mulai:.0f}s)")
        if henti.is_set() or len(kode_semua) < MIN_EMITEN_ULANG or putaran == maks_tunda:
            break
        st = status_cakram(kode_semua, tanggal)
        if st["ditunda"] <= BATAS_TUNDA * len(kode_semua):
            break
        print(f"  putaran {putaran + 1}: {st['ditunda']} dari {len(kode_semua)} emiten masih tanpa reguler "
              f"— jeda {jeda_tunda}s lalu ulangi sisanya ({putaran + 1}/{maks_tunda})", flush=True)
        time.sleep(jeda_tunda)
        with kunci:
            n["kosong_menumpuk"] = 0

    n_ok, n_lewat, n_kosong = n["ok"], n["lewat"], n["kosong"]
    n_gagal, n_meleset = n["gagal"], n["meleset"]
    if henti.is_set():
        print(f"BERHENTI: {n['belum_siap']} emiten pertama semuanya belum siap dan nol tersimpan — "
              "sumber belum terbit untuk tanggal ini.")
        return 2

    st = status_cakram(kode_semua, tanggal)
    print(f"Selesai {time.time()-mulai:.0f}s: reguler {st['tersimpan']}/{len(kode_semua)} emiten tersimpan, "
          f"{st['ditunda']} DITUNDA (sumber belum memberi), {st['tanpa_bar']} tanpa bar IDX | "
          f"{n_ok} panggilan sukses ({n_lewat} dari arsip), {n_kosong} kosong, {n_gagal} gagal, "
          f"{n_meleset} volume meleset >{TOLERANSI_VOLUME:.0%}")
    # Sukses = tak ada permintaan yang GAGAL, bukan "ada baris yang tersimpan".
    #
    # Bedanya lahir dari perubahan 23 Agu 2026 yang mengarsipkan hari tak
    # diperdagangkan supaya berhenti diminta ulang: hari begitu mengarsipkan
    # kedua belas variannya lalu `continue` tanpa menambah n_ok. Dengan syarat
    # lama, hari yang SEPENUHNYA beres dilaporkan gagal — dan pemanggilnya
    # (`backfill_broker_massal`) menandai emitennya "sebagian" selamanya.
    #
    # Gejalanya menipu: angka gagal naik terus sementara log tak memuat satu
    # pun galat jaringan, dan naiknya paling deras di emiten tidak likuid yang
    # justru paling banyak hari tak diperdagangkannya. Datanya tak pernah
    # hilang — hanya labelnya yang salah.
    if n_gagal:
        return 1
    # #233: banyak emiten tertunda = panen belum selesai. Kode 3 supaya bat
    # ("broker gagal") dan CI (::warning::) mencatatnya; hari itu disusul jalan
    # berikutnya lewat tgl_broker_lubang.py yang kini menghitung semua emiten.
    if len(kode_semua) >= MIN_EMITEN_ULANG and st["ditunda"] > BATAS_TUNDA * len(kode_semua):
        print(f"TERTUNDA: {st['ditunda']} dari {len(kode_semua)} emiten ({st['ditunda'] / len(kode_semua):.0%}) "
              f"belum punya broker reguler untuk {tanggal}.")
        return 3
    return 0


def uji_bawaan() -> int:
    mentah = {"data": {
        "from": "2026-08-21", "to": "2026-08-21",
        "broker_summary": {
            "brokers_buy": [
                {"netbs_broker_code": "AK", "blot": 450276, "bval": 47472579000,
                 "netbs_buy_avg_price": 1053.4567, "freq": "63", "type": "Asing"},
                {"netbs_broker_code": "OD", "blot": 1000, "bval": 1053000,
                 "netbs_buy_avg_price": 1053, "freq": "7", "type": "Pemerintah"},
            ],
            "brokers_sell": [
                {"netbs_broker_code": "OD", "slot": -429953, "sval": -45226967500,
                 "netbs_sell_avg_price": 1052.1, "freq": "512", "type": "Pemerintah"},
                {"netbs_broker_code": "AK", "slot": -10, "sval": -10530,
                 "netbs_sell_avg_price": 1053, "freq": "507", "type": "Asing"},
            ],
        },
        "bandar_detector": {"average": 1055.17, "broker_accdist": "Acc",
                            "top1": {"percent": 1.06}, "top3": {"percent": -4.69}, "top5": {"percent": 0.28}},
    }}
    baris, ringkas = padatkan(mentah)
    assert [r[0] for r in baris] == ["AK", "OD"], baris
    ak = baris[0]
    assert ak[1] == 450276 and ak[4] == 10 and ak[5] == 10530, ak
    od = baris[1]
    assert od[4] == 429953 and od[5] == 45226967500 and od[1] == 1000, "dua sisi harus digabung"
    assert ringkas["n_beli"] == 2 and ringkas["accdist"] == "Acc" and ringkas["top3_pct"] == -4.69
    assert ringkas["total_lot"] == 451276

    # #81 — ruas baru di UJUNG larik: indeks lama tak boleh bergeser.
    p = padat_baris(baris)
    assert [r[:5] for r in p] == [["AK", 450276, 47472579000, 10, 10530],
                                  ["OD", 1000, 1053000, 429953, 45226967500]], p
    assert len(p[0]) == 8, "delapan kolom: 5 lama + freq beli/jual + jenis"
    # Kepala berkas dan barisnya WAJIB sepanjang: berkas yang menyebut lima
    # kolom untuk baris berisi delapan berbohong tentang dirinya sendiri, dan
    # pembacanya tak punya cara tahu.
    assert len(KOLOM) == len(p[0]), (KOLOM, p[0])
    # Frekuensi DUA sisi — 98% baris nyata punya angka yang berbeda di sini.
    assert p[0][5] == 63 and p[0][6] == 507, p[0]
    assert p[1][5] == 7 and p[1][6] == 512, p[1]
    assert p[0][7] == "A" and p[1][7] == "P", "jenis broker: tiga nilai, bukan dua"
    # Harga rata-rata sengaja TIDAK disimpan: bval ÷ (blot x 100) memberi angka
    # yang sama sampai epsilon float, dan halaman sudah menurunkannya sendiri.
    assert round(p[0][2] / (p[0][1] * 100), 2) == 1054.30
    assert jenis_broker("Lokal") == "L" and jenis_broker(None) == ""
    # Kategori yang belum dikenal jatuh ke "" — menebaknya lebih mahal.
    assert jenis_broker("Sovereign Wealth") == ""

    # Broker yang cuma muncul di satu sisi: sisi lain nol, jenisnya tetap terisi.
    sesisi = padat_baris(padatkan({"data": {"broker_summary": {"brokers_buy": [
        {"netbs_broker_code": "XL", "blot": 5, "bval": 500,
         "netbs_buy_avg_price": 100, "freq": "2", "type": "Lokal"}]}}})[0])
    assert sesisi == [["XL", 5, 500, 0, 0, 2, 0, "L"]], sesisi

    assert cocok_volume(6093831, 609383100) == 1.0
    assert cocok_volume(100, None) is None

    r1 = perbarui_ringkas(None, "DSSA", "2026-08-21", baris, ringkas, jendela=2)
    r2 = perbarui_ringkas(r1, "DSSA", "2026-08-22", baris, ringkas, jendela=2)
    r3 = perbarui_ringkas(r2, "DSSA", "2026-08-23", baris, ringkas, jendela=2)
    assert list(r3["hari"]) == ["2026-08-22", "2026-08-23"], "jendela tak memotong yang tertua"
    assert r3["kolom"] == KOLOM and r3["hari"]["2026-08-23"]["broker"][0][0] == "AK"
    # Varian asing/nego bersarang di bawah hari yang sama, reguler tetap di akar.
    r5 = perbarui_ringkas(r3, "DSSA", "2026-08-23", baris, ringkas, jendela=2, varian="asing")
    assert r5["hari"]["2026-08-23"]["broker"][0][0] == "AK", "reguler ikut hilang saat varian masuk"
    assert r5["hari"]["2026-08-23"]["asing"]["broker"][0][0] == "AK"
    r6 = perbarui_ringkas(None, "X", "2026-01-02", baris, ringkas, varian="nego")
    assert "broker" not in r6["hari"]["2026-01-02"] and "nego" in r6["hari"]["2026-01-02"]
    assert nama_arsip("2026-01-02", "reguler") == "2026-01-02.json" and nama_arsip("2026-01-02", "nego") == "2026-01-02.nego.json"
    # Berkas milik emiten lain tak boleh ditimpa-gabung.
    r4 = perbarui_ringkas(r3, "BUMI", "2026-08-23", baris, ringkas, jendela=2)
    assert list(r4["hari"]) == ["2026-08-23"] and r4["kode"] == "BUMI"
    # Pembatas laju (#215): 4 utas x 2 giliran tak boleh lebih cepat dari LAJU_MAKS.
    t0 = time.monotonic()
    utas = [threading.Thread(target=lambda: [_tunggu_giliran() for _ in range(2)]) for _ in range(4)]
    [u.start() for u in utas]; [u.join() for u in utas]
    assert time.monotonic() - t0 >= 7 / LAJU_MAKS - 0.05, "pembatas laju bocor"

    # #233: status dihitung dari BERKAS (tersimpan / ditunda / tanpa bar).
    import tempfile
    global ARSIP, volume_idx
    asli_arsip, asli_vol = ARSIP, volume_idx
    with tempfile.TemporaryDirectory() as tmp:
        ARSIP = Path(tmp)
        (ARSIP / "AAAA").mkdir()
        (ARSIP / "AAAA" / nama_arsip("2026-09-17", "reguler")).write_text("{}", encoding="utf-8")
        volume_idx = lambda kode, tgl: {"BBBB": 1000, "CCCC": None}.get(kode, 0)  # noqa: E731
        try:
            st = status_cakram(["AAAA", "BBBB", "CCCC"], "2026-09-17")
        finally:
            ARSIP, volume_idx = asli_arsip, asli_vol
    assert st == {"tersimpan": 1, "ditunda": 1, "tanpa_bar": 1}, st
    print("16/16 lulus")
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description="Panen broker summary GROSS per emiten per hari")
    ap.add_argument("--tanggal", help="YYYY-MM-DD (bawaan: bar OHLC terakhir)")
    ap.add_argument("--hanya", help="kode dipisah koma")
    ap.add_argument("--batas", type=int, help="maksimum emiten (untuk uji)")
    ap.add_argument("--jeda", type=float, default=1.0, help="detik antar permintaan")
    ap.add_argument("--paralel", type=int, default=1,
                    help="emiten diproses N utas sekaligus (#77). Jeda berlaku PER UTAS, "
                         "jadi laju total = paralel/jeda per detik: 8 utas dengan jeda 0,4 "
                         "sudah 20 permintaan/detik. 64 DIUKUR TERLALU AGRESIF 7 Sep 2026 "
                         "(sumber mulai menjawab 200 dengan nol broker untuk tanggal yang "
                         "jelas berisi); 8 adalah angka yang dipakai pemanggil.")
    ap.add_argument("--ulang", action="store_true", help="ambil ulang walau arsip ada")
    ap.add_argument("--maks-tunda", type=int, default=3,
                    help="putaran ulang bila >10%% emiten tertunda (0 = tanpa putaran ulang)")
    ap.add_argument("--jeda-tunda", type=int, default=300, help="detik jeda sebelum putaran ulang")
    ap.add_argument("--varian", default="reguler",
                    help=f"dipisah koma; pilihan: {', '.join(VARIAN)} (bawaan reguler saja)")
    ap.add_argument("--uji", action="store_true")
    a = ap.parse_args()
    if a.uji:
        return uji_bawaan()
    return jalankan(a)


if __name__ == "__main__":
    raise SystemExit(main())
