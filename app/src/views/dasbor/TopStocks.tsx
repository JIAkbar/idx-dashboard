import { lazy, useEffect, useMemo, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { BilahTanggal } from '../../components/dasbor/BilahTanggal'
import { fmtTanggalPendek } from '../../components/dasbor/Kalender'
import { KonteksData } from '../../components/dasbor/KonteksData'
import { useDataHarian, fetchHari, cariHariResmiTerakhir, type DataHarian } from '../../lib/dasbor/dataHarian'
import type { RentangTanggal } from '../../lib/dasbor/periode'
import { useUrut } from '../../lib/dasbor/useUrut'
import { ringkasDariIndex } from '../../lib/dasbor/rentangPasar'
import { fN, fp, persen } from '../../lib/dasbor/format'
import type { StockContribRow, StockMoveRow } from '../../lib/dasbor/dataHarian'
import { IkonMenu, IKON_PERINGATAN } from '../../components/dasbor/IkonMenu'
import { useTheme } from '../../context/ThemeContext'
import { SisipKanvas } from '../baru/SisipKanvas'

// #228: ringkasan susunan kanvas PAPAN Baru — dimuat hanya di tampilan Baru.
const RingkasKanvas = lazy(() => import('../baru/L2Peringkat'))

/**
 * Reset tombol judul kolom ke tampilan teks polos — padanan `button{font:
 * inherit;color:inherit;background:none;border:none;cursor:pointer;padding:0}`
 * (docs/desain/design-lantai-bursa-reimagined.html:55). Aturan itu ada di "BASE" milik
 * artifact tapi TIDAK ikut disalin ke lantai.css (komentar lantai.css bilang
 * "sudah ditangani di luar .lantai", nyatanya belum — dasbor.css juga tidak
 * punya reset button global). Ditaruh inline di sini, bukan di lantai.css,
 * karena file itu di luar cakupan Task 6.
 */

// Kolom presisi lintas tabel bertumpuk (kemampuan-web-dev §141): table-layout:fixed
// + colgroup proporsi sama + minWidth di <table> supaya menyempit = scroll, bukan kompres.
const tbl3: CSSProperties = { tableLayout: 'fixed', width: '100%', minWidth: 280 }
const tbl4: CSSProperties = { tableLayout: 'fixed', width: '100%', minWidth: 340 }
const kol3 = (
  <colgroup><col style={{ width: '40%' }} /><col style={{ width: '30%' }} /><col style={{ width: '30%' }} /></colgroup>
)
const kol4 = (
  <colgroup><col style={{ width: '28%' }} /><col style={{ width: '24%' }} /><col style={{ width: '24%' }} /><col style={{ width: '24%' }} /></colgroup>
)

type UrutState<T> = { kunci: keyof T; arah: 'naik' | 'turun'; klik: (k: keyof T) => void }

/** Judul kolom yang bisa diklik untuk mengurutkan; teks & makna kolom tetap sama. */
function thSort<T extends object>(s: UrutState<T>, k: keyof T, label: string, kanan = false) {
  const aktif = s.kunci === k
  return (
    <th className={kanan ? 'r' : undefined}>
      <button type="button" className="th-sort" onClick={() => s.klik(k)}>
        {label}{aktif ? (s.arah === 'naik' ? ' ▲' : ' ▼') : ''}
      </button>
    </th>
  )
}

/**
 * Panel "Top Stocks" — port buildStocksPanel() index_live.html baris 2839-2916,
 * bergaya papan "Lantai Bursa" (docs/desain/design-lantai-bursa-reimagined.html
 * baris 497-557).
 *
 * Enam blok dan urutannya beku — hanya lapisan tampilan yang berubah: Top 10
 * Market Capitalization, Top Gainers, Top Losers, Top Leaders (Kontribusi),
 * Top Leaders YTD, Top Laggards (Kontribusi), Top Laggards YTD.
 *
 * Pengurutan lewat judul kolom (useUrut, Task 6) dipasang di keenam tabel di
 * bawah — TIDAK di Top 10 Market Cap, itu daftar peringkat ber-.mc-row, bukan
 * tabel biasa.
 */
export function TopStocks() {
  const { tanggalTersedia, hari, tanggalAktif, pilihTanggal, loading, error } = useDataHarian()
  const { tampilan } = useTheme()

  // ─── Mode RENTANG (#75) — JUJUR: daftar top-10 adalah snapshot per-hari
  // (IDX tidak menerbitkan top-10 agregat lintas hari), jadi yang diagregat
  // hanya ringkasan pasar (vol/val/frek harian dari tiap berkas); daftar
  // top-10 tetap tampil untuk tanggal AKHIR rentang, dilabeli banner jelas. ──
  const [rentang, setRentang] = useState<RentangTanggal | null>(null)
  function gantiRentang(r: RentangTanggal | null) {
    setRentang(r)
    if (r) pilihTanggal(r.akhir)
  }
  const rentangTanggal = useMemo(
    () => (rentang ? tanggalTersedia.filter((t) => t.date_iso >= rentang.mulai && t.date_iso <= rentang.akhir) : []),
    [rentang, tanggalTersedia],
  )
  // Agregat ringkasan pasar dibaca dari MANIFEST (#117 D2), bukan dari satu
  // berkas harian per hari bursa: ketiga ruas ini memang sudah disalin ke sana.
  //
  // Penghitungnya `ringkasDariIndex()` — fungsi YANG SAMA dengan kartu
  // Ringkasan rentang di Indeks Dunia (#144 A). Sebelumnya panel ini menghitung
  // sendiri, dan dua jalur hitung berdampingan menyimpang persis seperti yang
  // sudah diperingatkan di komentar fungsi itu: "6 Bulan" terbaca -8,87% di
  // satu halaman dan -10,14% di halaman lain, karena yang satu memulai dari
  // penutupan hari SEBELUM rentang dan yang lain dari penutupan hari pertama.
  // Keduanya berlabel, tapi pembaca melihat dua angka untuk satu pertanyaan.
  //
  // Ikutannya: cakupan dihitung PER RUAS. Penghitung lama menambah `n` bila
  // salah satu dari tiga ruas ada, jadi hari bervolume 0 masuk sebagai hari
  // berdata dan menekan rata-rata harian diam-diam.
  const r = useMemo(() => ringkasDariIndex(rentangTanggal), [rentangTanggal])

  // Fallback P1 (27 Agu): hari.sementara = ruas peringkat cuma berisi IHSG
  // (cadangan Yahoo minimal) — panel-panel di bawah pakai hari RESMI terakhir
  // sebelum tanggalAktif, bukan array kosong yang membisu.
  const tglResmiTerakhir = useMemo(() => {
    if (!hari?.sementara || !tanggalAktif) return null
    return cariHariResmiTerakhir(tanggalTersedia, tanggalAktif)
  }, [hari?.sementara, tanggalAktif, tanggalTersedia])
  const [hariResmi, setHariResmi] = useState<DataHarian | null>(null)
  useEffect(() => {
    if (!tglResmiTerakhir) {
      setHariResmi(null)
      return
    }
    let batal = false
    fetchHari(tglResmiTerakhir.stem).then((d) => { if (!batal) setHariResmi(d) })
    return () => { batal = true }
  }, [tglResmiTerakhir])
  // Selama hari.sementara, panelHari = hari resmi terakhir (kalau sudah
  // termuat); sebelum termuat pakai `hari` apa adanya (array kosong) supaya
  // tidak flash-error — banner di bawah tetap menjelaskan keadaannya.
  const panelHari = hari?.sementara ? (hariResmi ?? hari) : hari
  /** Tanggal yang benar-benar sedang ditampilkan di panel. Judul panel dulu
   *  tertulis "Hari Ini", padahal strip kalender membiarkan pembaca menggeser
   *  ke tanggal mana pun — dan begitu digeser, judulnya berbohong. Saat
   *  fallback P1 aktif, ini WAJIB tanggal panel yang benar-benar dirender
   *  (hari resmi terakhir), bukan tanggalAktif — banner sudah bilang
   *  keduanya beda, label di bawahnya jangan menyangkalnya. */
  const labelTanggal = hari?.sementara
    ? (tglResmiTerakhir ? fmtTanggalPendek(tglResmiTerakhir.date_iso) : '')
    : (tanggalAktif ? fmtTanggalPendek(tanggalAktif) : '')

  // Hooks dipanggil tanpa syarat sebelum return dini loading/error (Rules of
  // Hooks) — pola sama dengan SektorIndeks.tsx.
  const gainersS = useUrut<StockMoveRow>(panelHari?.gainers ?? [], 'p')
  const losersS = useUrut<StockMoveRow>(panelHari?.losers ?? [], 'p')
  const leadersTodayS = useUrut<StockContribRow>(panelHari?.leaders_today ?? [], 'ih')
  const leadersYtdS = useUrut<StockContribRow>(panelHari?.leaders_ytd ?? [], 'ih')
  const laggardsTodayS = useUrut<StockContribRow>(panelHari?.laggards_today ?? [], 'ih')
  const laggardsYtdS = useUrut<StockContribRow>(panelHari?.laggards_ytd ?? [], 'ih')

  // Judul = label menu resmi rute /stocks (lib/dasbor/menu.ts) — dipakai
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
      <h1>Top Stocks</h1>
      <KonteksData tanggal={tgl} sementara={sementara} />
    </div>
  )

  if (loading && !hari) {
    return (
      <div className="lantai hal-top-stocks">
        {vhead()}
        <BilahTanggal tanggalTersedia={tanggalTersedia} tanggalAktif={tanggalAktif} onPilih={pilihTanggal} onRentang={gantiRentang} rentangAktif={rentang} />
        <div className="panel panel-b" style={{ textAlign: 'center', padding: '40px 20px' }}>
          <p style={{ fontSize: 28 }}>⏳</p>
          <p className="lbl">Memuat data…</p>
        </div>
      </div>
    )
  }

  if (error || !hari) {
    return (
      <div className="lantai hal-top-stocks">
        {vhead()}
        <BilahTanggal tanggalTersedia={tanggalTersedia} tanggalAktif={tanggalAktif} onPilih={pilihTanggal} onRentang={gantiRentang} rentangAktif={rentang} />
        <div className="panel panel-b" style={{ textAlign: 'center', padding: '40px 20px' }}>
          <p><IkonMenu d={IKON_PERINGATAN} size={28} /></p>
          <p className="lbl">Data tidak tersedia untuk tanggal ini</p>
        </div>
      </div>
    )
  }

  const mcap = panelHari?.mcap ?? []
  const mx = mcap[0]?.v || 1

  const contribRow = (x: StockContribRow, dir: 'up' | 'dn') => (
    <tr key={x.c}>
      <td><Link to={`/grafik?kode=${x.c}`} className={`tick ${dir}`}>{x.c}</Link></td>
      <td className={`r num ${x.p >= 0 ? 'up' : 'dn'}`}>{fp(x.p)}</td>
      <td className={`r num ${x.ih >= 0 ? 'up' : 'dn'}`}>{x.ih >= 0 ? '+' : ''}{x.ih.toFixed(2)}</td>
    </tr>
  )

  const labelRentang = rentang ? `${fmtTanggalPendek(rentang.mulai)} – ${fmtTanggalPendek(rentang.akhir)}` : null

  return (
    <div className="lantai hal-top-stocks">
      {vhead(tanggalAktif, hari?.sementara === true)}
      {/* #228: ringkasan kanvas PAPAN Baru (tampilan Baru saja); fitur lama tetap di bawah. */}
      {tampilan === 'baru' && (
        <SisipKanvas kunci="peringkat" label="Ringkasan peringkat">
          <RingkasKanvas sisip />
        </SisipKanvas>
      )}
      <BilahTanggal tanggalTersedia={tanggalTersedia} tanggalAktif={tanggalAktif} onPilih={pilihTanggal} onRentang={gantiRentang} rentangAktif={rentang} />

      {hari.sementara === true && (
        <div className="chip warn" style={{ display: 'flex', whiteSpace: 'normal', height: 'auto', lineHeight: 1.5 }}>
          <span>
            <IkonMenu d={IKON_PERINGATAN} size={14} />{' '}
            {tglResmiTerakhir ? (
              <>Statistik resmi bursa untuk <strong>{String(hari.date_id)}</strong> belum terbit — panel di bawah menampilkan data resmi terakhir (<strong>{fmtTanggalPendek(tglResmiTerakhir.date_iso)}</strong>).</>
            ) : (
              <>Statistik resmi bursa untuk <strong>{String(hari.date_id)}</strong> belum terbit, dan belum ada hari resmi sebelumnya untuk ditampilkan.</>
            )}
          </span>
        </div>
      )}

      {rentang && (
        <div className="panel">
          <div className="panel-h">
            <span className="lbl">Agregat Pasar — {labelRentang} ({rentangTanggal.length} hari bursa)</span>
          </div>
          <div className="panel-b">
            {/* Tak ada lagi keadaan memuat maupun galat di sini: angkanya datang
                dari manifest yang sudah ada di tangan saat halaman terbuka. */}
            {r && (
              <div className="grid3">
                <div className="vcard">
                  <span className="lbl">IHSG Rentang</span>
                  <span className={`v-num num ${(r.ihsg_pct ?? 0) >= 0 ? 'up' : 'dn'}`}>
                    {r.ihsg_pct === null ? '—' : fp(r.ihsg_pct)}
                  </span>
                  {/* Titik awalnya dinyatakan: penutupan hari SEBELUM rentang,
                      bukan penutupan hari pertama. Tanpa itu rentang satu hari
                      selalu terbaca 0%. */}
                  <span className="v-note">
                    {r.ihsg_awal != null ? `dari ${fN(r.ihsg_awal, 2)} (penutupan sebelum rentang)` : `close ${labelRentang}`}
                  </span>
                </div>
                <div className="vcard">
                  <span className="lbl">Total Volume</span>
                  <span className="v-num num">{r.vol == null ? '—' : `${fN(r.vol / 1e3, 1)} M lembar`}</span>
                  <span className="v-note">
                    rata-rata {fN((r.vol_rerata ?? 0) / 1e3, 1)} M/hari · {r.n_vol} dari {r.n_hari} hari berdata
                  </span>
                </div>
                <div className="vcard">
                  <span className="lbl">Total Nilai Transaksi</span>
                  <span className="v-num num">{r.val == null ? '—' : `Rp ${fN(r.val / 1e3, 1)} T`}</span>
                  <span className="v-note">
                    rata-rata Rp {fN((r.val_rerata ?? 0) / 1e3, 1)} T/hari · {r.n_val} dari {r.n_hari} hari berdata
                  </span>
                </div>
                <div className="vcard">
                  <span className="lbl">Total Frekuensi</span>
                  <span className="v-num num">{r.frek == null ? '—' : `${fN(r.frek / 1e3, 1)} jt`}</span>
                  <span className="v-note">
                    rata-rata {fN((r.frek_rerata ?? 0) / 1e3, 2)} jt/hari · {r.n_frek} dari {r.n_hari} hari berdata
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {rentang && (
        <div className="chip warn" style={{ display: 'flex', whiteSpace: 'normal', height: 'auto', lineHeight: 1.5 }}>
          <span>
            Daftar Top di bawah adalah <strong>snapshot per-hari</strong> (tidak bisa diagregat lintas hari) —
            menampilkan tanggal akhir rentang, <strong>{String(hari.date_id)}</strong>. Pilih mode Hari untuk menelusuri harian.
          </span>
        </div>
      )}

      <div className="panel">
        <div className="panel-h"><span className="lbl">Top 10 Market Capitalization (Triliun IDR)</span></div>
        <div className="panel-b">
          {mcap.map((m, i) => (
            <div className="mc-row" key={m.c}>
              <span className={'mc-rk' + (i < 3 ? ` rk${i + 1}` : '')}>{i + 1}</span>
              <Link to={`/grafik?kode=${m.c}`} className="tick">{m.c}</Link>
              <div className="bar-tr"><div className="bar-fl" style={{ width: `${persen(m.v / mx * 100, 0)}` }} /></div>
              <span className="mc-v num">{m.v}T</span>
              {/* Badge, bukan angka telanjang (#107): kolom ini bersebelahan
                  dengan nilai kapitalisasi yang juga angka, dan dua angka
                  berdampingan tanpa pembeda bentuk terbaca sebagai satu deret.
                  Warnanya juga menjawab "naik atau turun?" tanpa harus membaca
                  tanda minusnya. */}
              <span className={`ytd-bdg mc-p ${m.p >= 0 ? 'u' : 'd'}`}>{fp(m.p)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid2">
        <div className="panel">
          <div className="panel-h teks-11"><span className="lbl">Top Gainers</span><span className="muted">{labelTanggal}</span></div>
          <div className="board-tbl-wrap">
            <table className="tbl" style={tbl4}>
              {kol4}
              <thead><tr>
                {thSort(gainersS, 'c', 'Kode')}
                {thSort(gainersS, 'pr', 'Prev', true)}
                {thSort(gainersS, 'td', 'Today', true)}
                {thSort(gainersS, 'p', '% Change', true)}
              </tr></thead>
              <tbody>
                {gainersS.urut.map((x) => (
                  <tr key={x.c}>
                    <td><Link to={`/grafik?kode=${x.c}`} className="tick up">{x.c}</Link></td>
                    <td className="r num muted">{fN(x.pr, 0)}</td>
                    <td className="r num green">{fN(x.td, 0)}</td>
                    <td className="r"><span className={`ytd-bdg ${x.p >= 0 ? 'u' : 'd'}`}>{fp(x.p)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="panel">
          <div className="panel-h teks-11"><span className="lbl">Top Losers</span><span className="muted">{labelTanggal}</span></div>
          <div className="board-tbl-wrap">
            <table className="tbl" style={tbl4}>
              {kol4}
              <thead><tr>
                {thSort(losersS, 'c', 'Kode')}
                {thSort(losersS, 'pr', 'Prev', true)}
                {thSort(losersS, 'td', 'Today', true)}
                {thSort(losersS, 'p', '% Change', true)}
              </tr></thead>
              <tbody>
                {losersS.urut.map((x) => (
                  <tr key={x.c}>
                    <td><Link to={`/grafik?kode=${x.c}`} className="tick dn">{x.c}</Link></td>
                    <td className="r num muted">{fN(x.pr, 0)}</td>
                    <td className="r num red">{fN(x.td, 0)}</td>
                    <td className="r"><span className={`ytd-bdg ${x.p >= 0 ? 'u' : 'd'}`}>{fp(x.p)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="grid2">
        <div className="panel">
          <div className="panel-h teks-11"><span className="lbl">Top Leaders — Kontribusi IHSG</span><span className="muted">{labelTanggal}</span></div>
          <div className="panel-b">
            <div className="board-tbl-wrap">
              <table className="tbl" style={tbl3}>
                {kol3}
                <thead><tr>
                  {thSort(leadersTodayS, 'c', 'Kode')}
                  {thSort(leadersTodayS, 'p', '%Saham', true)}
                  {thSort(leadersTodayS, 'ih', '+IHSG', true)}
                </tr></thead>
                <tbody>{leadersTodayS.urut.map((x) => contribRow(x, 'up'))}</tbody>
              </table>
            </div>
            <hr className="divider" />
            <div className="lbl" style={{ margin: '10px 0 8px' }}>Top Leaders YTD</div>
            <div className="board-tbl-wrap">
              <table className="tbl" style={tbl3}>
                {kol3}
                <thead><tr>
                  {thSort(leadersYtdS, 'c', 'Kode')}
                  {thSort(leadersYtdS, 'p', '%YTD', true)}
                  {thSort(leadersYtdS, 'ih', '+IHSG', true)}
                </tr></thead>
                <tbody>{leadersYtdS.urut.map((x) => contribRow(x, 'up'))}</tbody>
              </table>
            </div>
          </div>
        </div>
        <div className="panel">
          <div className="panel-h teks-11"><span className="lbl">Top Laggards — Kontribusi IHSG</span><span className="muted">{labelTanggal}</span></div>
          <div className="panel-b">
            <div className="board-tbl-wrap">
              <table className="tbl" style={tbl3}>
                {kol3}
                <thead><tr>
                  {thSort(laggardsTodayS, 'c', 'Kode')}
                  {thSort(laggardsTodayS, 'p', '%Saham', true)}
                  {thSort(laggardsTodayS, 'ih', 'IHSG', true)}
                </tr></thead>
                <tbody>{laggardsTodayS.urut.map((x) => contribRow(x, 'dn'))}</tbody>
              </table>
            </div>
            <hr className="divider" />
            <div className="lbl" style={{ margin: '10px 0 8px' }}>Top Laggards YTD</div>
            <div className="board-tbl-wrap">
              <table className="tbl" style={tbl3}>
                {kol3}
                <thead><tr>
                  {thSort(laggardsYtdS, 'c', 'Kode')}
                  {thSort(laggardsYtdS, 'p', '%YTD', true)}
                  {thSort(laggardsYtdS, 'ih', 'IHSG', true)}
                </tr></thead>
                <tbody>{laggardsYtdS.urut.map((x) => contribRow(x, 'dn'))}</tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
