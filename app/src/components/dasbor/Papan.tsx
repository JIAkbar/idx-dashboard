import { useEffect, useRef, useState } from 'react'

/** Total durasi riak (delay tahap terakhir + durasi animasinya sendiri) —
 *  dipakai timer JS & disamakan komentar dgn nilai di CSS (.riak di lantai.css). */
const RIAK_STEP = 0.03
const RIAK_DUR = 0.28

/**
 * Papan split-flap — tiap karakter angka jadi satu kartu .flap, pemisah ribuan
 * dan koma memakai varian .sym. Port docs/desain/design-lantai-bursa-reimagined.html
 * baris 121-129 (animasi flip + jeda bertahap per kartu ada di CSS).
 *
 * Riak (#3): saat `nilai` BERUBAH (bukan saat mount pertama — itu jatah
 * animasi .flip yang sudah ada), tiap kartu digit dapat sentuhan naik-turun
 * halus (transform+opacity, TANPA reflow) menjalar kiri→kanan lewat
 * animationDelay per-indeks — gelombang lembut, bukan flip 80° yang dipakai
 * animasi mount (itu terasa "kedip" kalau dipakai ulang tiap update harga).
 * Kelas 'riak' dilepas otomatis via timer sesudah gelombang kelar, supaya
 * animation restart bersih di perubahan nilai berikutnya (CSS tidak
 * memutar ulang animasi kalau classname-nya tidak sempat hilang & muncul lagi).
 */
export function Papan({ nilai }: { nilai: number }) {
  const teks = nilai.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const chars = [...teks]
  const nilaiSebelumnya = useRef(nilai)
  // Menyala sejak awal: kemunculan pertama memakai gelombang yang sama dengan
  // perubahan harga, bukan animasi kedua yang berbeda bahasa geraknya.
  const [riak, setRiak] = useState(true)

  useEffect(() => {
    const pertama = nilaiSebelumnya.current === nilai
    if (!pertama) {
      nilaiSebelumnya.current = nilai
      setRiak(true)
    }
    // Dilepas juga sesudah gelombang KEMUNCULAN, bukan cuma sesudah perubahan:
    // kelas yang menempel selamanya membuat perubahan harga pertama tak
    // beranimasi sama sekali (CSS tak memutar ulang kalau nama kelasnya tak
    // sempat hilang lalu muncul lagi).
    const totalMs = (chars.length * RIAK_STEP + RIAK_DUR) * 1000
    const t = setTimeout(() => setRiak(false), totalMs)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nilai])

  return (
    <div className="flap-row">
      {chars.map((ch, i) => (
        <span
          key={i}
          className={`${/\d/.test(ch) ? 'flap' : 'flap sym'}${riak ? ' riak' : ''}`}
          style={riak ? { animationDelay: `${i * RIAK_STEP}s` } : undefined}
        >
          {ch}
        </span>
      ))}
    </div>
  )
}
