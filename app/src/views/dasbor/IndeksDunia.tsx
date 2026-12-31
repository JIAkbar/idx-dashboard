import {
  LABEL_RENTANG, RENTANG_BAKU, jendelaBaku, opsiRentangBaku, type KunciBaku,
} from '../../lib/dasbor/periode'
import { PemilihRentang } from '../../components/dasbor/PemilihRentang'
import { lazy, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import type { ChartConfiguration } from 'chart.js/auto'
import { BatangPeringkat } from '../../components/dasbor/BatangPeringkat'
import { BilahTanggal } from '../../components/dasbor/BilahTanggal'
import { KonteksData } from '../../components/dasbor/KonteksData'
import { Papan } from '../../components/dasbor/Papan'
import { useDataHarian, type DataHarian, type TanggalIndex } from '../../lib/dasbor/dataHarian'
import { ringkasDariIndex } from '../../lib/dasbor/rentangPasar'
import type { RentangTanggal } from '../../lib/dasbor/periode'
import { hitungYtdPct } from '../../lib/dasbor/ytd'
import { fN, fp, fmtNF, persen } from '../../lib/dasbor/format'
import { useChartCanvas } from '../../lib/dasbor/useChartJs'
import { useIhsgBuka, useIhsgOhlc, type BarisOhlc } from '../../lib/dasbor/ihsgOhlc'
import { useHargaLive } from '../../lib/dasbor/hargaLive'
import { jamPasarJakarta } from '../../lib/tanggalBursa'
import { CatatanSumberBar } from '../../components/dasbor/CatatanSumberBar'
import type { RentangSumber } from '../../lib/dasbor/sumberBar'
import { useTheme } from '../../context/ThemeContext'
import { IkonMenu, IKON_PERINGATAN, IKON_GLOBE, IKON_PENGGARIS, IKON_GRAFIK_BATANG } from '../../components/dasbor/IkonMenu'
import { LilinHarian } from '../../components/dasbor/LilinHarian'
import { LabelRentang } from '../../components/dasbor/LabelRentang'
import { urlData } from '../../lib/dasbor/baseData'
import { SisipKanvas } from '../baru/SisipKanvas'

// #228: ringkasan susunan kanvas PAPAN Baru — dimuat hanya di tampilan Baru.
const RingkasKanvas = lazy(() => import('../baru/L2Indeks'))

/**
 * Grafik mini board-side (Fix #27) — pakai tanggalTersedia (data-idx/json/index.json)
 * yang SUDAH berisi seri ihsg per hari bursa tahun berjalan, tidak perlu
 * fetch tambahan. Komponen TERPISAH dari IndeksDunia (pola sama dengan
 * Flow.tsx/Quadrant.tsx) sengaja: IndeksDunia punya early-return
 * loading/error SEBELUM kanvas ini dipasang ke DOM — kalau hook chart
 * dipanggil langsung di IndeksDunia, render pertama yang config-nya
 * terisi terjadi SAAT kanvas belum ada di DOM (masih cabang loading),
 * lalu saat kanvas akhirnya terpasang, dependency [config] sudah sama
 * (referensi tak berubah) jadi effect tidak jalan ulang — chart tak
 * pernah kebentuk. Mount sebagai komponen baru di sini menghindari itu:
 * render pertamanya sudah pasti kanvas ADA sekaligus config terisi.
 */
/** "12 Feb" dari date_iso — date_id terlalu panjang buat baris info mini. */
function tglSingkat(iso: string) {
  return new Date(`${iso}T12:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
}

/** "12 Feb 2019" — dipakai rentang multi-tahun, di mana "12 Feb" saja tak
 *  memberi tahu tahun berapa titik tertinggi itu terjadi. */
function tglSingkatTahun(iso: string) {
  return new Date(`${iso}T12:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

/**
 * Pilihan rentang chart IHSG — SELURUH `RENTANG_BAKU` + Semua (#209 koreksi
 * 15 Sep 2026, Johan lewat pengawas: "Buang y5 dan y10" + "id lama `ytd`
 * boleh dipertahankan lewat peta `sejakJan → 'ytd'`"). Dulu daftar TETAP
 * lima butir (`ytd/y1/y5/y10/semua`) di luar `RENTANG_BAKU` — sekarang
 * `PETA_RENTANG` cuma mengganti KATA id `sejakJan` jadi `ytd` (state lokal
 * lama, dan `pilRentang()`-style pemisahan id/kunci sudah lazim di proyek
 * ini), kunci lain id-nya sama dengan `KunciBaku`.
 */
type RentangId = 'h1' | 'w1' | 'w2' | 'b1' | 'b3' | 'b6' | 'ytd' | 'y1' | 'y2' | 'semua'

const PETA_RENTANG: Record<KunciBaku | 'semua', RentangId> = {
  h1: 'h1', w1: 'w1', w2: 'w2', b1: 'b1', b3: 'b3', b6: 'b6',
  sejakJan: 'ytd', y1: 'y1', y2: 'y2', semua: 'semua',
}

/** id kunci baku, dari id state lokal (satu-satunya yang beda: `ytd`→`sejakJan`). */
function kunciDariId(id: RentangId): KunciBaku | 'semua' {
  return id === 'ytd' ? 'sejakJan' : id
}

/** Heading widget "IHSG — {…}" di atas chart — BUKAN tooltip nonaktif
 *  `PemilihRentang` (itu bawaan `opsiRentangBaku`, dieja sendiri). Dua kunci
 *  pakai frasa deskriptif yang sudah ada sebelum #209 (`ytd`, `semua`); sisanya
 *  langsung `LABEL_RENTANG` — tak ada alasan mengarang kata baru untuk yang
 *  baru muncul di widget ini (h1/w1/w2/b1/b3/b6/y2). */
const JUDUL_HEADING: Record<RentangId, string> = {
  h1: LABEL_RENTANG.h1, w1: LABEL_RENTANG.w1, w2: LABEL_RENTANG.w2,
  b1: LABEL_RENTANG.b1, b3: LABEL_RENTANG.b3, b6: LABEL_RENTANG.b6,
  ytd: 'Tahun Berjalan', y1: LABEL_RENTANG.y1, y2: LABEL_RENTANG.y2,
  semua: 'Sejak 1990',
}

/** Kunci yang candle `useIhsgOhlc` (≤1 tahun, 250 bar terakhir) sanggup
 *  gambar — semua baku KECUALI `y2` (2 tahun) dan `semua` (seluruh riwayat). */
function rentangPendek(kunci: KunciBaku | 'semua'): boolean {
  return kunci !== 'y2' && kunci !== 'semua'
}

function IhsgYtdChart({ dates }: { dates: TanggalIndex[] }) {
  const { theme } = useTheme()
  const [rentang, setRentang] = useState<RentangId>('ytd')
  // Riwayat panjang (354 KB, 1990-sekarang) BARU diunduh saat rentang selain
  // YTD dipilih — pengunjung yang cuma melihat tahun berjalan tak perlu
  // membayarnya, karena seri YTD sudah ikut index.json yang memang termuat.
  const [riwayat, setRiwayat] = useState<TanggalIndex[] | null>(null)
  /** Penanda sumber per bar (#134 D). Riwayat terpanjang di sini bukan dari
   *  sumber utama — sumber itu mulai pertengahan 1997 — jadi rentang 10 tahun
   *  dan "Semua" menggambar bagian yang berasal dari cadangan. Tanpa penanda,
   *  bagian itu tampil sama meyakinkannya dengan sisanya. */
  const [sumberBar, setSumberBar] = useState<RentangSumber[] | undefined>(undefined)
  // KOREKSI #209 (15 Sep 2026): dulu HANYA diunduh saat rentang selain YTD
  // dipilih (354 KB dihemat untuk pengunjung yang cuma lihat tahun berjalan).
  // Sekarang diunduh SEKALI di awal, tanpa syarat — opsi w2/b1/b3/b6/y1/y2
  // butuh tahu riwayat NYATA (`jendelaBaku`) untuk memutuskan aktif/nonaktif
  // SEBELUM diklik; menahan unduhannya sampai salah satu diklik jadi jalan
  // buntu (opsi itu nonaktif, jadi tak pernah bisa diklik untuk memicunya).
  useEffect(() => {
    if (riwayat) return
    let batal = false
    // Arsip harga IHSG, bukan ihsg_harian.json, sejak #203 A (15 Sep 2026):
    // penutupannya identik, arsip harga sehari lebih segar.
    fetch(urlData('/data-idx/json/ohlc/IHSG.json'))
      .then((r) => r.json())
      .then((j: { d: Array<[string, number, number, number, number, number]>; sumber_bar?: RentangSumber[] }) => {
        if (batal) return
        setSumberBar(j.sumber_bar)
        setRiwayat(j.d.map(([iso, , , , ihsg]) => ({
          date_iso: iso, date_id: tglSingkatTahun(iso), ihsg,
        } as TanggalIndex)))
      })
      .catch(() => {})
    return () => { batal = true }
  }, [riwayat])

  const kunciPilih = kunciDariId(rentang)
  const candleCocok = rentangPendek(kunciPilih)
  // Lilin hanya untuk rentang yang datanya memang punya buka/tinggi/rendah.
  // `ihsg_ohlc_ringkas.json` memuat 250 hari bursa terakhir — cukup untuk
  // seluruh rentang <=1 tahun (`rentangPendek`). Rentang lebih panjang jatuh
  // ke garis, bukan karena malas tapi karena riwayat panjang kita cuma
  // menyimpan PENUTUPAN; menggambar lilin dari satu angka berarti mengarang
  // tiga angka lainnya.
  const ohlcSemua = useIhsgOhlc()
  const lilin: BarisOhlc[] | null = useMemo(() => {
    if (!ohlcSemua || !candleCocok) return null
    const tglCandle = ohlcSemua.map((b) => b[0])
    const akhirCandle = tglCandle[tglCandle.length - 1]
    // Batas SATU definisi (#209 Q1) lewat `jendelaBaku` — termasuk YTD (kunci
    // `sejakJan`, snap ke 31 Des tahun lalu), bukan lagi kalender mentah.
    // Seri dimulai di hari PEMBANDING (J20): titik pertama = dasar persen.
    const jl = jendelaBaku(tglCandle, akhirCandle, kunciPilih)
    const batas = jl ? (jl.pembanding ?? jl.mulai) : null
    if (!batas) return null
    return ohlcSemua.filter((b) => b[0] >= batas)
  }, [ohlcSemua, kunciPilih, candleCocok])
  // Selagi riwayat masih diunduh, seri jalur `dates` (tahun berjalan) tetap
  // ditampilkan — grafik yang berkedip kosong lebih buruk daripada grafik
  // yang sebentar lebih pendek. `riwayat ?? dates`: begitu riwayat penuh
  // termuat ia menang; sebelum itu `dates` (index.json, sudah termuat) cukup
  // untuk kunci pendek TERMASUK YTD (jalur "dates hari ini" tetap dipakai,
  // batasnya sekarang SAMA dengan `jendelaBaku`, bukan kalender terpisah).
  const seri = useMemo(() => {
    // Satu sumber angka: kalau lilin tersedia, ringkasan hi/lo/terkini dibaca
    // dari PENUTUPAN lilin yang sama — bukan dari seri lain yang kebetulan
    // mirip.
    if (lilin) {
      return lilin.map((b) => ({ date_iso: b[0], date_id: tglSingkat(b[0]), ihsg: b[4] } as TanggalIndex))
    }
    const sumber = riwayat ?? dates
    if (sumber.length === 0) return dates
    const tgl = sumber.map((d) => d.date_iso)
    const akhir = tgl[tgl.length - 1]
    const j = jendelaBaku(tgl, akhir, kunciPilih)
    // `semua`: jendelaBaku sudah mengembalikan mulai = tanggal[0] — filter
    // di bawah jadi no-op, sama seperti mengembalikan `sumber` apa adanya.
    if (!j) return sumber
    // Mulai di hari pembanding (J20), supaya persen dari titik pertama = tutup
    // terakhir lawan tutup pembanding; tanpa ini "1 Hari" selalu 0%.
    return sumber.filter((d) => d.date_iso >= (j.pembanding ?? j.mulai))
  }, [lilin, riwayat, dates, kunciPilih])

  // High/low/terkini dari seri yang sama dengan chart.
  const info = useMemo(() => {
    if (seri.length === 0) return null
    let hi = seri[0]
    let lo = seri[0]
    seri.forEach((d) => {
      if (d.ihsg > hi.ihsg) hi = d
      if (d.ihsg < lo.ihsg) lo = d
    })
    const last = seri[seri.length - 1]
    // YTD punya definisi resminya sendiri (penutupan tahun lalu, bukan titik
    // pertama yang kebetulan ada di seri); rentang lain memang diukur dari
    // ujung kiri grafiknya.
    // YTD SELALU dihitung dari seri index.json (`dates`), bukan dari seri yang
    // sedang digambar: seri lilin mulai di bar pertama tahun ini, sementara
    // YTD resmi diukur dari PENUTUPAN TAHUN LALU. Sempat meleset ke -26,82%
    // di sini padahal chip di papan yang sama menyebut -28,43% — dua angka
    // berbeda untuk hal yang sama di satu kartu.
    const pct = rentang === 'ytd'
      ? hitungYtdPct(last.ihsg, dates)
      : ((last.ihsg - seri[0].ihsg) * 100) / seri[0].ihsg
    return { hi, lo, last, ytdPct: pct }
  }, [seri, rentang, dates])

  // Opsi baku (#209) — SELURUH RENTANG_BAKU + Semua, nonaktif kalau
  // `jendelaBaku` atas riwayat yang SUDAH TERMUAT (`riwayat ?? dates`) belum
  // sanggup mengisinya. "Semua" aktif begitu ada data sama sekali (uniform,
  // sama seperti pemilih rentang lain — tak ada ambang tahun tersendiri).
  const opsi = useMemo(() => {
    const sumber = riwayat ?? dates
    const tgl = sumber.map((d) => d.date_iso)
    const akhir = tgl[tgl.length - 1] ?? ''
    const peta: Partial<Record<KunciBaku | 'semua', RentangId>> = {}
    for (const kunci of [...RENTANG_BAKU, 'semua'] as const) {
      if (jendelaBaku(tgl, akhir, kunci)) peta[kunci] = PETA_RENTANG[kunci]
    }
    return opsiRentangBaku(peta)
  }, [riwayat, dates])

  const config = useMemo<ChartConfiguration<'line' | 'bar', (number | [number, number])[], string> | null>(() => {
    if (seri.length === 0 || !info) return null
    const isDark = theme === 'dark'
    const hijau = isDark ? '#2FBF71' : '#1E8E52'
    const merah = isDark ? '#E5484D' : '#C42B31'

    // ── Lilin: sumbu batang (wick) + badan, dua dataset bar mengambang.
    // Chart.js tak punya tipe candlestick bawaan; plugin finansialnya berarti
    // satu dependensi baru untuk dua dataset yang bisa ditulis sendiri.
    if (lilin) {
      const warna = lilin.map((b) => (b[4] >= b[1] ? hijau : merah))
      // Badan menyempit sendiri saat harinya banyak: 145 hari YTD di lebar
      // papan ±5px per lilin, jadi tebal tetap akan bertumpuk.
      const tebal = lilin.length > 180 ? 2 : lilin.length > 120 ? 3 : 5
      return {
        type: 'bar',
        data: {
          labels: lilin.map((b) => tglSingkat(b[0])),
          datasets: [
            { // sumbu: rendah → tinggi
              data: lilin.map((b) => [b[3], b[2]]),
              backgroundColor: warna, barThickness: 1,
              categoryPercentage: 1, barPercentage: 1,
            },
            { // badan: buka ↔ tutup
              data: lilin.map((b) => [Math.min(b[1], b[4]), Math.max(b[1], b[4])]),
              backgroundColor: warna, barThickness: tebal,
              categoryPercentage: 1, barPercentage: 1,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: { display: false },
            tooltip: {
              filter: (item) => item.datasetIndex === 1,
              callbacks: {
                title: (items) => {
                  const b = lilin[items[0].dataIndex]
                  return new Date(`${b[0]}T12:00:00`).toLocaleDateString('id-ID',
                    { day: 'numeric', month: 'long', year: 'numeric' })
                },
                label: (ctx) => {
                  const b = lilin[ctx.dataIndex]
                  const pct = ((b[4] - b[1]) * 100) / b[1]
                  return [`Buka ${fN(b[1])}  Tinggi ${fN(b[2])}`,
                          `Rendah ${fN(b[3])}  Tutup ${fN(b[4])}`,
                          `Hari ini ${fp(pct)}`]
                },
              },
            },
          },
          scales: {
            x: { display: false, stacked: false },
            // Sumbu-y lilin TIDAK boleh mulai dari nol: badan lilin akan
            // gepeng jadi garis. Batasnya diberi napas 1,5% di atas & bawah.
            y: {
              display: false,
              min: Math.min(...lilin.map((b) => b[3])) * 0.985,
              max: Math.max(...lilin.map((b) => b[2])) * 1.015,
            },
          },
        },
      } as ChartConfiguration<'bar', (number | [number, number])[], string>
    }

    const amber = isDark ? '#F0A62B' : '#B87A10'
    const amberFill = isDark ? 'rgba(240,166,43,.22)' : 'rgba(184,122,16,.16)'
    // Garis panduan high/low: warna --text3 tiap tema, alpha lembut.
    const guide = isDark ? 'rgba(92,107,126,.55)' : 'rgba(136,150,168,.55)'
    const guideDs = (nilai: number) => ({
      data: seri.map(() => nilai),
      borderColor: guide,
      borderDash: [4, 4] as number[],
      borderWidth: 1,
      pointRadius: 0,
      fill: false,
    })
    return {
      type: 'line',
      data: {
        labels: seri.map((d) => d.date_id),
        datasets: [{
          data: seri.map((d) => d.ihsg),
          borderColor: amber,
          backgroundColor: amberFill,
          borderWidth: 1.8,
          pointRadius: 0,
          fill: true,
          tension: 0.15,
        },
        // Dua dataset konstanta = garis putus-putus level high & low —
        // cara paling ringan tanpa plugin/dependency tambahan.
        guideDs(info.hi.ihsg),
        guideDs(info.lo.ihsg)],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        // Tanpa ini interaksi default Chart.js `intersect: true` menuntut
        // kursor PAS di garis (pointRadius 0 = area kena nyaris nol, tooltip
        // susah muncul). mode "index" + intersect false = hover di mana pun
        // pada sumbu-x langsung nunjukin titik terdekat kolom itu.
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            // Garis panduan bukan data — jangan ikut tooltip.
            filter: (item) => item.datasetIndex === 0,
            callbacks: { label: (ctx) => `IHSG: ${fN(ctx.parsed.y)}` },
          },
        },
        scales: { x: { display: false }, y: { display: false } },
      },
    }
  }, [seri, info, theme])
  const canvasRef = useChartCanvas(config)

  return (
    <div className="board-side">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
        <span className="lbl">IHSG — {JUDUL_HEADING[rentang]}</span>
        {info && (
          <span className="num" style={{ fontSize: 12, fontWeight: 700 }}>
            {fN(info.last.ihsg)}{' '}
            {info.ytdPct != null && (
              <span className={info.ytdPct >= 0 ? 'up' : 'dn'}>{fp(info.ytdPct)}</span>
            )}
          </span>
        )}
      </div>
      {/* Dropdown sejak #209 (bawaan PemilihRentang): 10 opsi baku tak muat
          sebaris di widget sisi sesempit ini. */}
      <PemilihRentang
        className="ihsg-rentang"
        opsi={opsi}
        nilai={rentang}
        onGanti={setRentang}
        ariaLabel="Rentang chart IHSG"
      />
      {/* canvas dipaksa display:block+width:100% LEWAT STYLE (bukan andalkan
          Chart.js) — .board-side flex item, canvas default-nya display:inline
          lebar intrinsik 300px; kalau Chart.js sempat baca lebar container
          SEBELUM browser reflow ulang gara-gara canvas inline itu, elemen
          kebaca 300px dan macet di situ (tinggi ikut kanvas resize kanan,
          lebar tidak). Kuncian native CSS ini motong akar masalahnya. */}
      {seri.length >= 1 && (
        <LabelRentang mulai={seri[0].date_iso} akhir={seri[seri.length - 1].date_iso} n={seri.length} />
      )}
      <div className="chart-wrap" style={{ height: 120 }}>
        <canvas ref={canvasRef} style={{ display: 'block', width: '100%', height: '100%' }} />
      </div>
      {info && (
        <div className="num teks-10" style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginTop: 6, color: 'var(--text3)', flexWrap: 'wrap' }}>
          <span>Tertinggi <span className="up">{fN(info.hi.ihsg)}</span> · {(candleCocok ? tglSingkat : tglSingkatTahun)(info.hi.date_iso)}</span>
          <span>Terendah <span className="dn">{fN(info.lo.ihsg)}</span> · {(candleCocok ? tglSingkat : tglSingkatTahun)(info.lo.date_iso)}</span>
        </div>
      )}
      {seri.length >= 1 && (
        <CatatanSumberBar sumberBar={sumberBar} mulai={seri[0].date_iso} akhir={seri[seri.length - 1].date_iso} />
      )}
    </div>
  )
}

/**
 * Panel "Indeks Dunia" — port buildWorldPanel() index_live.html baris
 * 2740-2836, bergaya papan "Lantai Bursa"
 * (docs/desain/design-lantai-bursa-reimagined.html baris 368-493).
 *
 * Blok dan urutannya beku; yang berubah hanya lapisan tampilan. Dua
 * pengecualian yang tertulis eksplisit di rencana: papan flap IHSG di kepala
 * halaman (spec §4.12, angka IHSG pindah dari panji hijau lama) dan Peringkat
 * YTD yang berhenti memakai kanvas berlabel miring.
 */
/**
 * Nama negara (`WorldRow.c`, data-idx/json/${stem}.json field `world`) →
 * simbol TradingView indeks utama negara itu (#4/#5). Satu peta dipakai
 * BatangPeringkat "YTD Ranking" DAN tabel "Negara–Indeks" — supaya tak ada
 * dua daftar yang bisa berselisih.
 *
 * Tiap simbol diverifikasi satu-satu ke halaman tradingview.com/symbols/
 * (14 Agu, browser sungguhan — bukan tebakan/hafalan) sampai nama indeks di
 * halaman itu cocok dengan `WorldRow.idx` di data kita. 33 negara di berkas
 * harian SEMUA ketemu padanannya; kalau suatu hari ada negara baru yang
 * simbolnya belum diverifikasi, JANGAN ditambah tebakan — biarkan baris itu
 * tidak bisa diklik (lihat `symUntukNegara`).
 */
const SYM_NEGARA: Record<string, string> = {
  Indonesia: 'IDX:COMPOSITE',
  Malaysia: 'FTSEMYX:FBMKLCI',
  Philippines: 'PSE:PSEI',
  Singapore: 'TVC:STI',
  Thailand: 'SET:SET',
  Vietnam: 'HOSE:VNINDEX',
  Australia: 'ASX:XAO',
  China: 'SSE:000001',
  'Hong Kong': 'TVC:HSI',
  India: 'BSE:SENSEX',
  Japan: 'TVC:NI225',
  Korea: 'KRX:KOSPI',
  Taiwan: 'TWSE:IX0001',
  Brazil: 'BMFBOVESPA:IBOV',
  Canada: 'TSX:TSX',
  Colombia: 'BVC:ICAP',
  Mexico: 'BMV:ME',
  US: 'TVC:DJI',
  Austria: 'VIE:ATX',
  France: 'EURONEXT:PX1',
  Germany: 'XETR:DAX',
  Ireland: 'EURONEXT:ISEQ',
  Israel: 'TASE:TA35',
  Norway: 'OSL:OSEBX',
  Poland: 'GPW:WIG',
  Qatar: 'QSE:GNRI',
  'Saudi Arabia': 'TADAWUL:TASI',
  'South Africa': 'JSE:J203',
  Spain: 'BME:IBC',
  Switzerland: 'SIX:SMI',
  Turkey: 'BIST:XU100',
  UAE: 'DFM:DFMGI',
  UK: 'TVC:UKX',
}

/** null = simbol tidak diverifikasi — baris TIDAK dibuat clickable (jangan
 *  menautkan ke chart yang salah/kosong), lihat komentar SYM_NEGARA. */
function symUntukNegara(nama: string): string | null {
  return SYM_NEGARA[nama] ?? null
}

/** Satu blok abu-abu berdenyut — bahan dasar kerangka di bawah. */
function Skel({ w, h, style }: { w?: number | string; h: number; style?: CSSProperties }) {
  return <div className="skel-bar skel-pulse" style={{ width: w, height: h, ...style }} />
}

/**
 * Kerangka panel utama Indeks Dunia selagi `loading && !hari` (#109) —
 * gantikan blok "Memuat data…" di tengah layar. Bentuknya mengikuti tata
 * letak asli (board + grid2 + panel ranking/tabel) SUPAYA tata letak tidak
 * melompat saat data datang — bukan sekadar hiasan. Bilah tanggal TIDAK di
 * sini: ia dirender halaman di bawah judul pada semua cabang (sejak hero
 * kalender dibuang 2 Sep 2026), jadi kerangka ini murni panel data.
 */
function PanelSkeleton() {
  return (
    <>
      <div className="board">
        <div className="board-main">
          <Skel w={280} h={11} />
          <div style={{ marginTop: 10 }}><Skel w={210} h={38} /></div>
          <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Skel w={96} h={24} style={{ borderRadius: 20 }} />
            <Skel w={76} h={24} style={{ borderRadius: 20 }} />
          </div>
          <div className="board-meta">
            {[0, 1, 2, 3, 4].map((i) => (
              <div className="bm" key={i}>
                <Skel w={54} h={9} />
                <div style={{ marginTop: 5 }}><Skel w={74} h={13} /></div>
              </div>
            ))}
          </div>
        </div>
        <div className="board-side">
          <div style={{ marginBottom: 8 }}><Skel w={150} h={11} /></div>
          <Skel h={120} style={{ width: '100%' }} />
        </div>
      </div>

      {/* Tiga panel ini dulu kolom kanan `grid2 w-kiri`, berpasangan dengan
          grid bulan hero di kiri. Hero dibuang 2 Sep 2026 ("D + E digabung"),
          bilah tanggalnya naik ke bawah judul seperti Sektor/Top Stocks/Top
          Broker, dan ketiganya jadi kisi otomatis — bukan kolom 1fr yang
          ditinggal pasangannya. */}
      <div className="grid2">
        <div className="panel">
          <div className="panel-h"><Skel w={100} h={11} /></div>
          <div className="nf-grid">
            {[0, 1].map((i) => (
              <div className="nf-cell" key={i}>
                <Skel w={40} h={9} />
                <div style={{ marginTop: 8 }}><Skel w={90} h={22} /></div>
                <div style={{ marginTop: 6 }}><Skel w={70} h={9} /></div>
              </div>
            ))}
          </div>
        </div>

        <div className="panel" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
          <div className="panel-h"><Skel w={140} h={11} /></div>
          <div className="nf-grid" style={{ flex: 1, alignItems: 'center' }}>
            {[0, 1].map((i) => (
              <div className="nf-cell" key={i} style={{ textAlign: 'center' }}>
                <Skel w={80} h={9} style={{ margin: '0 auto' }} />
                <div style={{ marginTop: 8 }}><Skel w={50} h={24} style={{ margin: '0 auto' }} /></div>
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          <div className="panel-h"><Skel w={190} h={11} /></div>
          <div className="adt">
            {[0, 1, 2].map((i) => (
              <div className="adt-c" key={i}>
                <Skel w={70} h={9} />
                <div style={{ marginTop: 6 }}><Skel w={60} h={20} /></div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-h"><Skel w={220} h={11} /></div>
        <div className="panel-b"><Skel h={160} style={{ width: '100%' }} /></div>
      </div>

      <div className="panel">
        <div className="panel-h"><Skel w={260} h={11} /></div>
        <div className="panel-b" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skel key={i} h={20} style={{ width: '100%' }} />
          ))}
        </div>
      </div>
    </>
  )
}

/**
 * Papan IHSG — angka besar, chip perubahan, lilin hari, ruas volume/nilai,
 * dan grafik rentang di sebelahnya.
 *
 * Diekstrak dari badan IndeksDunia (16 Agu 2026) supaya Beranda memakai
 * papan yang SAMA, bukan salinannya: dua papan yang menampilkan angka sama
 * dari dua potong kode akan berselisih pada perubahan pertama.
 */
export function PapanIhsg({ hari, tanggalTersedia, buka, kepala, tanpaMeta }: {
  hari: DataHarian
  tanggalTersedia: TanggalIndex[]
  /** Harga buka hari itu; `null` kalau panen Yahoo belum jalan (lihat useIhsgBuka). */
  buka: number | null
  /** Sisipan di atas label papan — dipakai Beranda untuk menaruh nama PAPAN
   *  dan kalimat identitas DI DALAM papan, bukan sebagai kotak terpisah di
   *  atasnya. Halaman Indeks Dunia tidak mengisinya. */
  kepala?: ReactNode
  /** Sembunyikan baris ruas (volume, nilai, frekuensi, kapitalisasi, kurs).
   *  Beranda mematikannya: lima angka itu bahan kerja, dan halaman kerjanya
   *  ada di /indeks — pintu masuk cukup dengan indeks, arah, dan rentang
   *  harinya. */
  tanpaMeta?: boolean
}) {
  const naik = hari.ihsg_pct >= 0
  const ytdPct = hitungYtdPct(hari.ihsg_value, tanggalTersedia)
  /* Harga berjalan dari proxy server PAPAN (rantai live tunggal sejak 8 Sep
   * 2026). null saat gagal/dev lokal — chip LIVE hanya tampil bila hidup
   * dan nilainya beda dari penutupan resmi yang sedang dipajang. */
  // Gerbang bursa (#153 (1), ikut disetujui bersama #156 A): tanpa syarat ini
  // halaman menjajak sepanjang malam untuk angka yang tak bergerak — dan sejak
  // jedanya 15 detik, biayanya enam kali lipat dari sebelumnya. Whales dan
  // Diary sudah bergerbang sejak awal; halaman ini yang tertinggal.
  const [pasar, setPasar] = useState(() => jamPasarJakarta())
  useEffect(() => {
    const t = setInterval(() => setPasar(jamPasarJakarta()), 60_000)
    return () => clearInterval(t)
  }, [])
  const live = useHargaLive(pasar.status === 'buka' ? 'IHSG' : null, 15)
  const liveBeda = live !== null && Math.round(live.close * 100) !== Math.round(hari.ihsg_value * 100)
  // Perubahan poin dihitung dari ihsg_prev, bukan dibaca dari ihsg_change:
  // ruas itu bolong di 38 dari 93 berkas harian (lihat dataHarian.ts).
  const delta = hari.ihsg_prev == null ? null : hari.ihsg_value - hari.ihsg_prev
  // Ruas hilang tampil "—", bukan 0 — nol terbaca seperti angka nyata.
  const meta: [string, string][] = [
    ['Volume', hari.vol_today == null ? '—' : `${fN(hari.vol_today, 0)} Jt lbr`],
    ['Nilai', hari.val_idr_today == null ? '—' : `${fN(hari.val_idr_today, 0)} M IDR`],
    ['Frekuensi', hari.freq_today == null ? '—' : `${fN(hari.freq_today, 0)} Rb kali`],
    ['Kapitalisasi', hari.mcap_idr == null ? '—' : `${fN(hari.mcap_idr, 0)} T IDR`],
    ['USD/IDR BI', hari.usd_idr == null ? '—' : fN(hari.usd_idr, 0)],
  ]

  return (
    <div className="board">
      <div className="board-main">
        {kepala}
        <span className="lbl">
          Indeks Harga Saham Gabungan · {hari.date_id} · hari bursa ke-{hari.trading_day}
        </span>
        <Papan nilai={hari.ihsg_value} />
        <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <span className={`chip ${naik ? 'up' : 'dn'}`}>
            {naik ? '▲' : '▼'} {delta === null ? '' : `${fN(delta)} `}({fp(hari.ihsg_pct)})
          </span>
          {/* YTD dulu selalu +0,00% karena dibaca dari ruas ihsg_ytd yang tak
              pernah ada; sekarang dihitung dari index.json — dan kalau tidak
              bisa dihitung, tampil "—" bukan nol. */}
          <span className={`chip${ytdPct === null ? '' : ytdPct >= 0 ? ' up' : ' dn'}`}>
            YTD {ytdPct === null ? '—' : fp(ytdPct)}
          </span>
          {liveBeda && (
            <span
              className={`chip ${live.pct != null && live.pct >= 0 ? 'up' : 'dn'}`}
              title="Harga berjalan lewat proxy PAPAN — tertunda paling lama sekitar 25 detik, bukan angka penutupan resmi"
            >
              LIVE {fN(live.close)}{live.pct != null ? ` (${fp(live.pct)})` : ''}
            </span>
          )}
          {hari.ihsg_high != null && hari.ihsg_low != null && (
            <span className="chip warn">
              Tertinggi {fN(hari.ihsg_high)} · Terendah {fN(hari.ihsg_low)}
            </span>
          )}
        </div>

        {/* Lilin hari ini di samping angkanya. Angka menyebut di mana IHSG
            berhenti; lilin menyebut jalan yang ditempuhnya ke sana — hari
            yang tutup +1% setelah sempat -2% terbaca sangat berbeda dari
            hari yang naik lurus, dan itu selisih yang hilang kalau cuma ada
            satu angka. */}
        {hari.ihsg_prev != null && hari.ihsg_high != null && hari.ihsg_low != null && (
          <div className="lilin-hari">
            <LilinHarian
              dasar={buka ?? hari.ihsg_prev} tutup={hari.ihsg_value}
              tinggi={hari.ihsg_high} rendah={hari.ihsg_low}
              judul={`Rentang hari: ${fN(hari.ihsg_low)} sampai ${fN(hari.ihsg_high)}, ${buka ? `buka ${fN(buka)}, ` : ''}tutup ${fN(hari.ihsg_value)}`}
            />
            <div className="lilin-ket">
              <span className="lbl">Rentang hari</span>
              <span className="lilin-angka">
                {fN(hari.ihsg_low)} <span className="muted">→</span> {fN(hari.ihsg_high)}
              </span>
              <span className="lilin-catatan">
                {buka
                  ? <>Badan dari harga buka {fN(buka)} ke penutupan {fN(hari.ihsg_value)}.</>
                  : <>Badan dari penutupan kemarin ke penutupan hari ini — harga buka hari ini belum diperbarui.</>}
              </span>
            </div>
          </div>
        )}
        {!tanpaMeta && (
          <div className="board-meta">
            {meta.map(([label, isi]) => (
              <div className="bm" key={label}>
                <span className="lbl">{label}</span>
                <span className="num">{isi}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      <IhsgYtdChart dates={tanggalTersedia} />
    </div>
  )
}

/**
 * Ringkasan pasar untuk rentang terpilih (#34).
 *
 * Tiap ruas yang DIJUMLAHKAN membawa cacah harinya sendiri, dan cacah itu
 * dicetak begitu lebih kecil daripada jumlah hari di rentang. Itu bukan
 * kerapian: total yang dihitung dari 4 dari 5 hari terlihat persis seperti
 * total yang lengkap, dan seluruh cacat terbesar 6-7 Sep 2026 berbentuk itu.
 *
 * Ruas yang bersifat TITIK (PER/PBV pasar, kurs) sengaja tidak ada di sini -
 * menjumlahkannya tak punya arti, dan merata-ratakannya menyembunyikan
 * pergerakan. Keduanya tetap dibaca dari panel harian di bawah.
 */
function PanelRentangPasar({ r }: { r: NonNullable<ReturnType<typeof ringkasDariIndex>> }) {
  const naik = (r.ihsg_pct ?? 0) >= 0
  const cakupan = (n: number) => (n < r.n_hari ? ` · ${n} dari ${r.n_hari} hari berdata` : '')
  const ruas: [string, string, string][] = [
    ['Volume', r.vol == null ? '—' : `${fN(r.vol, 0)} Jt lbr`,
      r.vol_rerata == null ? '' : `rata-rata ${fN(r.vol_rerata, 0)} Jt/hari${cakupan(r.n_vol)}`],
    ['Nilai', r.val == null ? '—' : `${fN(r.val, 0)} M IDR`,
      r.val_rerata == null ? '' : `rata-rata ${fN(r.val_rerata, 0)} M/hari${cakupan(r.n_val)}`],
    ['Frekuensi', r.frek == null ? '—' : `${fN(r.frek, 0)} Rb kali`,
      r.frek_rerata == null ? '' : `rata-rata ${fN(r.frek_rerata, 0)} Rb/hari${cakupan(r.n_frek)}`],
    ['Net asing', r.nf == null ? '—' : `${r.nf >= 0 ? '+' : ''}${fN(r.nf, 0)} M IDR`,
      r.nf == null ? 'ruas tak ada di berkas hari mana pun'
        : `dijumlahkan dari nilai harian${cakupan(r.n_nf)}`],
  ]
  return (
    <section className="panel">
      <div className="panel-h">
        <span className="lbl">Ringkasan rentang · {r.n_hari} hari bursa</span>
      </div>
      <div className="panel-b">
        <div className="be-tangga-baris">
          <span className="be-pil">IHSG<b className={naik ? 'up' : 'dn'}>
            {r.ihsg_pct == null ? '—' : `${naik ? '+' : ''}${persen(r.ihsg_pct, 2)}`}</b></span>
          <span className="be-pil">awal<b>{r.ihsg_awal == null ? '—' : fN(r.ihsg_awal, 2)}</b></span>
          <span className="be-pil">akhir<b>{r.ihsg_akhir == null ? '—' : fN(r.ihsg_akhir, 2)}</b></span>
          <span className="be-pil">tertinggi<b>{r.ihsg_tertinggi == null ? '—' : fN(r.ihsg_tertinggi, 2)}</b></span>
          <span className="be-pil">terendah<b>{r.ihsg_terendah == null ? '—' : fN(r.ihsg_terendah, 2)}</b></span>
        </div>
        <div className="grid3" style={{ marginTop: 10 }}>
          {ruas.map(([nama, nilai, sub]) => (
            <div key={nama} className="vcard">
              <span className="lbl">{nama}</span>
              <span className="v-num num">{nilai}</span>
              {sub && <span className="v-note">{sub}</span>}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function IndeksDunia() {
  const { tanggalTersedia, hari, tanggalAktif, pilihTanggal, loading, error } = useDataHarian()
  const navigate = useNavigate()
  const { tampilan } = useTheme()
  // Dipanggil SEBELUM early-return loading/error — hook tak boleh dilewati di
  // sebagian render. `null` kalau tanggalnya belum dipanen Yahoo (panen jalan
  // sore); lilin lalu mundur ke penutupan kemarin seperti sebelum #108.
  const buka = useIhsgBuka(tanggalAktif ?? undefined)

  // Mode rentang (#34, Johan: "page ini jika datanya bisa rentang waktu lebih
  // baik lagi"). Panel harian TETAP ada di bawahnya - rentang MENAMBAH cara
  // membaca, bukan mengganti: sebagian ruas di halaman ini memang bersifat
  // titik (PER/PBV pasar, kurs) dan tak punya arti kalau dijumlahkan.
  const [rentangPasar, setRentangPasar] = useState<RentangTanggal | null>(null)
  const tanggalRentang = useMemo(
    () => (rentangPasar
      ? tanggalTersedia.filter((t) => t.date_iso >= rentangPasar.mulai && t.date_iso <= rentangPasar.akhir)
      : []),
    [tanggalTersedia, rentangPasar],
  )
  // Ringkasan pasar dibaca dari MANIFEST, bukan dari 156 berkas harian
  // (#117 D2). Sebelum ini halaman memanggil `useDataRentang`, dan pembatas
  // 60 hari di sana menolak empat dari enam pil — 3 Bulan, 6 Bulan, YTD, dan
  // 1 Tahun semuanya lebih panjang. Yang lebih buruk: galatnya dibuang di
  // sini, jadi kartunya cuma lenyap tanpa satu kata pun penjelasan.
  const ringkas = useMemo(() => ringkasDariIndex(tanggalRentang), [tanggalRentang])
  const memuatRentang = false
  // Entri manifest lama (dan entri cadangan) tak memuat ruas ringkas. Itu
  // tidak disembunyikan: panel di bawah sudah mencetak "n dari N hari
  // berdata" per ruas begitu angkanya tak lengkap.

  const world = hari?.world ?? []

  // Judul = label menu resmi rute /indeks (lib/dasbor/menu.ts) — dipakai
  // ulang di ketiga cabang return (loading/error/utama) supaya header tak
  // melompat, pola sama StatistikBerkala.tsx.
  // Baris "Data per …" TIDAK lagi berdiri sendiri di bawah kepala
  // (Johan 5 Sep 2026: "kenapa teks 2 juni 2026 gak di pindahkan saja
  // 1 baris dengan teks peta investor"). Ia masuk ke .vhead dan
  // didorong ke ujung kanan, jadi satu baris hilang tanpa ada yang
  // dibuang — tautan Metodologi di dalamnya ikut pindah, bukan mati.
  //
  // vhead jadi FUNGSI karena tanggalnya baru diketahui di cabang utama;
  // cabang memuat/galat memanggilnya tanpa argumen dan komponennya
  // menulis "Data per —" apa adanya, bukan menyembunyikan barisnya.
  const vhead = (tgl: string | null = null, sementara = false) => (
    <div className="vhead">
      <h1>Indeks Dunia</h1>
      <KonteksData tanggal={tgl} sementara={sementara} />
    </div>
  )

  if (loading && !hari) {
    return (
      <div className="lantai hal-indeks">
        {vhead()}
        <BilahTanggal tanggalTersedia={tanggalTersedia} tanggalAktif={tanggalAktif} onPilih={pilihTanggal} memuat={loading} />
        <PanelSkeleton />
      </div>
    )
  }

  if (error || !hari) {
    return (
      <div className="lantai hal-indeks">
        {vhead()}
        <BilahTanggal tanggalTersedia={tanggalTersedia} tanggalAktif={tanggalAktif} onPilih={pilihTanggal} memuat={loading && !hari} />
        <div className="panel panel-b" style={{ textAlign: 'center', padding: '40px 20px' }}>
          <p><IkonMenu d={IKON_PERINGATAN} size={28} /></p>
          <p className="lbl">Data tidak tersedia untuk tanggal ini</p>
        </div>
      </div>
    )
  }

  const indonesia = world.find((w) => w.is_idx)

  let curR = ''

  return (
    <div className="lantai hal-indeks">
      {vhead(tanggalAktif, hari?.sementara === true)}
      {/* #228: ringkasan kanvas PAPAN Baru (tampilan Baru saja); fitur lama tetap di bawah. */}
      {tampilan === 'baru' && (
        <SisipKanvas kunci="indeks" label="Ringkasan indeks">
          <RingkasKanvas sisip />
        </SisipKanvas>
      )}
      <BilahTanggal
        tanggalTersedia={tanggalTersedia}
        tanggalAktif={tanggalAktif}
        onPilih={pilihTanggal}
        onRentang={setRentangPasar}
        rentangAktif={rentangPasar}
        memuat={(loading && !hari) || memuatRentang}
      />
      {ringkas && <PanelRentangPasar r={ringkas} />}
      <PapanIhsg hari={hari} tanggalTersedia={tanggalTersedia} buka={buka} />

      {/* Tiga panel ini dulu kolom kanan `grid2 w-kiri`, berpasangan dengan
          grid bulan hero di kiri. Hero dibuang 2 Sep 2026 ("D + E digabung"),
          bilah tanggalnya naik ke bawah judul seperti Sektor/Top Stocks/Top
          Broker, dan ketiganya jadi kisi otomatis — bukan kolom 1fr yang
          ditinggal pasangannya. */}
      <div className="grid2">
        <div className="panel">
          <div className="panel-h">
            <span className="lbl"><IkonMenu d={IKON_GLOBE} size={13} /> Net Foreign</span>
          </div>
          {/* Ruas hilang tampil "—" TANPA warna — `?? 0` mencetak "+0,00"
              hijau untuk 8 hari yang ruas net-foreign-nya memang bolong,
              terbaca "asing netral" padahal artinya "tak ada data"
              (audit 26 Agu 1.1; standar `meta` di PapanIhsg atas). */}
          <div className="nf-grid">
            <div className="nf-cell">
              <span className="lbl">Today</span>
              <div className={`nf-sec ${hari.nf_today_idr == null ? '' : hari.nf_today_idr < 0 ? 'dn' : 'up'}`}>{hari.nf_today_status ?? '-'}</div>
              <div className={`num nf-big ${hari.nf_today_idr == null ? '' : hari.nf_today_idr < 0 ? 'dn' : 'up'}`}>{hari.nf_today_idr == null ? '—' : fmtNF(hari.nf_today_idr)}</div>
              <div className="nf-unit">(billion IDR)</div>
              <div className={`num nf-sec ${hari.nf_today_usd == null ? '' : hari.nf_today_usd < 0 ? 'dn' : 'up'}`}>{hari.nf_today_usd == null ? '—' : fmtNF(hari.nf_today_usd)}</div>
              <div className="nf-unit">(million USD~)</div>
            </div>
            <div className="nf-cell">
              {/* Kolom YTD RESMI bursa - katanya dari kamus, bukan dieja
                  di sini (#70). Kunci `ytd` memang disisakan untuk peran
                  ini; pil rentang di halaman yang sama memakai `sejakJan`. */}
              <span className="lbl">{LABEL_RENTANG.ytd}</span>
              <div className={`nf-sec ${hari.nf_ytd_idr == null ? '' : hari.nf_ytd_idr < 0 ? 'dn' : 'up'}`}>{hari.nf_ytd_status ?? '-'}</div>
              <div className={`num nf-big ${hari.nf_ytd_idr == null ? '' : hari.nf_ytd_idr < 0 ? 'dn' : 'up'}`}>{hari.nf_ytd_idr == null ? '—' : fmtNF(hari.nf_ytd_idr)}</div>
              <div className="nf-unit">(billion IDR)</div>
              <div className={`num nf-sec ${hari.nf_ytd_usd == null ? '' : hari.nf_ytd_usd < 0 ? 'dn' : 'up'}`}>{hari.nf_ytd_usd == null ? '—' : fmtNF(hari.nf_ytd_usd)}</div>
              <div className="nf-unit">(million USD)</div>
            </div>
          </div>
        </div>

        {/* flex:1 (Fix #23) — .grid2.w-kiri menyamakan tinggi kolom kanan
            dgn Kalender (kolom terpanjang); tanpa ini sisa ruang di bawah
            kartu ini kosong tak berbingkai. nf-grid ikut flex + align-items
            center biar PER/PBV tidak nempel di atas saat kartu melar. */}
        <div className="panel" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
          <div className="panel-h">
            <span className="lbl"><IkonMenu d={IKON_PENGGARIS} size={13} /> Market Fundamental</span>
            <span className="num teks-11" style={{ color: 'var(--text3)' }}>
              ~ USD/IDR BI = {hari.usd_idr == null ? '—' : fN(hari.usd_idr, 0)}
            </span>
          </div>
          <div className="nf-grid" style={{ flex: 1, alignItems: 'center' }}>
            <div className="nf-cell" style={{ textAlign: 'center' }}>
              <span className="lbl">Market PER (x)</span>
              <div className="num mf-big">{hari.mkt_per == null ? '—' : hari.mkt_per.toFixed(2)}</div>
            </div>
            <div className="nf-cell" style={{ textAlign: 'center' }}>
              <span className="lbl">Market PBV (x)</span>
              <div className="num mf-big">{hari.mkt_pbv == null ? '—' : hari.mkt_pbv.toFixed(2)}</div>
            </div>
          </div>
        </div>

        {/* Digabung ke kolom ini (user 14 Agu): dulu panel full-width sendiri
            di bawah — satu section dengan Net Foreign + Market Fundamental. */}
        <div className="panel">
          <div className="panel-h">
            <span className="lbl"><IkonMenu d={IKON_GRAFIK_BATANG} size={13} /> Average Daily Trading (YTD)</span>
          </div>
          <div className="adt">
            <div className="adt-c">
              <span className="lbl">Avg. Volume</span>
              <div className="num adt-v">{fN(hari.avg_vol, 0)}<span className="adt-u">Jt Lbr</span></div>
            </div>
            <div className="adt-c">
              <span className="lbl">Avg. Value</span>
              <div className="num adt-v">{fN(hari.avg_val_idr, 0)}<span className="adt-u">B IDR</span></div>
              <div className="num adt-s">{fN(hari.avg_val_usd, 0)} Jt USD</div>
            </div>
            <div className="adt-c">
              <span className="lbl">Avg. Frequency</span>
              <div className="num adt-v">{fN(hari.avg_freq, 0)}<span className="adt-u">Rb Kali</span></div>
            </div>
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-h">
          <span className="lbl">YTD Ranking — Semua Negara (Indonesia disorot merah)</span>
        </div>
        <BatangPeringkat baris={world.map((w) => ({ nama: w.c, nilai: w.ytd }))} sorot={indonesia?.c} symUntuk={symUntukNegara} />
      </div>

      <div className="panel">
        {/* Jumlah negara dihitung dari data, bukan ditulis tetap: judul lama
            berbunyi "36 Negara" padahal berkas harian berisi 35 baris. */}
        <div className="panel-h">
          {/* Judul penuh membungkus jadi dua baris di telepon dan mendorong
              kepala tabel turun. Bagian "— 33 Negara" yang paling dulu
              dikorbankan: jumlahnya bisa dihitung dari tabel di bawahnya,
              sedangkan tanggalnya tidak ada di tempat lain. */}
          <span className="lbl">
            <span className="hanya-lebar">Perbandingan </span>Indeks Dunia
            <span className="hanya-lebar"> — {world.length} Negara</span>
            {' '}({hari.date_id})
          </span>
        </div>
        <div className="board-tbl-wrap">
          <table className="tbl w-tbl">
            <thead>
              <tr>
                <th>Negara</th><th>Indeks</th><th className="r">Nilai</th>
                <th className="r">{LABEL_RENTANG.hariIni}</th><th className="r">{LABEL_RENTANG.ytd}</th>
                <th className="r">A</th><th className="r">AP</th><th className="r">W</th>
              </tr>
            </thead>
            <tbody>
              {world.flatMap((w) => {
                const rows = []
                if (w.r !== curR) {
                  curR = w.r
                  rows.push(<tr key={`r-${w.r}`} className="kawasan"><td colSpan={8}>{w.r}</td></tr>)
                }
                // #5: sym null (negara tanpa simbol TV terverifikasi) → baris
                // biasa, tidak diklik — jangan menautkan ke chart yang salah.
                const sym = symUntukNegara(w.c)
                rows.push(
                  <tr
                    key={`${w.r}-${w.c}`}
                    className={`${w.is_idx ? 'kita' : ''}${sym ? ' klik' : ''}`}
                    onClick={sym ? () => navigate(`/chart?sym=${sym}`) : undefined}
                    title={sym ? `Buka chart ${w.c} — ${w.idx}` : undefined}
                  >
                    <td>{w.c}</td>
                    <td className="rk">{w.idx}</td>
                    <td className="r num">{fN(w.v)}</td>
                    <td className={`r num ${w.d >= 0 ? 'up' : 'dn'}`}>{fp(w.d)}</td>
                    <td className="r">
                      <span className={`ytd-bdg ${w.ytd >= 0 ? 'u' : 'd'}`}>{fp(w.ytd)}</span>
                    </td>
                    <td className="r rk">{w.ra ?? '-'}</td>
                    <td className="r rk">{w.rap ?? '-'}</td>
                    <td className="r rk">{w.rw ?? '-'}</td>
                  </tr>,
                )
                return rows
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
