
"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import styles from "./page.module.css";

const rupiah = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const tanggal = (value) => {
  if (!value) return "-";

  return new Date(value).toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const nilaiProduk = (item) => ({
  nama:
    item.produk?.nama ||
    item.namaProduk ||
    item.produk?.namaProduk ||
    "Produk",
  varian: item.varian?.nama || item.namaVarian || "-",
  harga: Number(item.harga) || 0,
  jumlah: Number(item.jumlah) || 0,
});

export default function DetailRiwayatPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id;

  const [sesi, setSesi] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);

  const ambilDetail = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`/api/kasir/riwayat/${id}`, {
        cache: "no-store",
      });

      const hasil = await response.json();

      if (!response.ok || hasil.success === false) {
        throw new Error(hasil.message || "Gagal mengambil detail riwayat.");
      }

      setSesi(hasil.data || hasil.sesi || null);
    } catch (err) {
      setError(err.message || "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) ambilDetail();
  }, [id, ambilDetail]);

const transaksi =
  sesi?.pesanan ||
  sesi?.penjualan ||
  sesi?.transaksi ||
  [];
  const semuaItem = transaksi.flatMap((pesanan) =>
    pesanan.detailItems || pesanan.items || []
  );

  const jumlahProduk = semuaItem.reduce(
    (total, item) => total + nilaiProduk(item).jumlah,
    0
  );

  const eksporExcel = async () => {
    if (!sesi) return;

    setExporting(true);

    try {
      const XLSX = await import("xlsx");

      const informasi = [
        ["INFORMASI SESI KASIR"],
        ["ID Sesi", sesi.id || id],
        ["Status", sesi.status || "-"],
        ["Waktu dibuka", tanggal(sesi.dibukaPada)],
        ["Waktu ditutup", tanggal(sesi.ditutupPada)],
        ["Modal awal", Number(sesi.modalAwal) || 0],
        ["Total penjualan", Number(sesi.totalJual) || 0],
        ["Uang seharusnya", Number(sesi.uangSeharusnya) || 0],
        ["Uang akhir", Number(sesi.uangAkhir) || 0],
        ["Selisih", Number(sesi.selisih) || 0],
        ["Total transaksi", Number(sesi.totalTransaksi) || transaksi.length],
        ["Jenis produk", new Set(semuaItem.map((item) => nilaiProduk(item).nama)).size],
        ["Total kuantitas produk", jumlahProduk],
        ["Total detail penjualan", semuaItem.reduce(
          (total, item) => total + nilaiProduk(item).harga * nilaiProduk(item).jumlah,
          0
        )],
      ];

      const rekapMap = new Map();

      semuaItem.forEach((item) => {
        const produk = nilaiProduk(item);
        const key = `${produk.nama}|${produk.varian}|${produk.harga}`;

        const sebelumnya = rekapMap.get(key) || {
          nama: produk.nama,
          varian: produk.varian,
          harga: produk.harga,
          jumlah: 0,
          total: 0,
        };

        sebelumnya.jumlah += produk.jumlah;
        sebelumnya.total += produk.harga * produk.jumlah;

        rekapMap.set(key, sebelumnya);
      });

      const rekap = [
        ["Nama Produk", "Varian", "Harga Satuan", "Jumlah Terjual", "Total"],
        ...Array.from(rekapMap.values()).map((item) => [
          item.nama,
          item.varian,
          item.harga,
          item.jumlah,
          item.total,
        ]),
      ];

      const workbook = XLSX.utils.book_new();

      const sheetInformasi = XLSX.utils.aoa_to_sheet(informasi);
      const sheetRekap = XLSX.utils.aoa_to_sheet(rekap);

      sheetInformasi["!cols"] = [
        { wch: 28 },
        { wch: 30 },
      ];

      sheetRekap["!cols"] = [
        { wch: 28 },
        { wch: 20 },
        { wch: 18 },
        { wch: 18 },
        { wch: 20 },
      ];

      XLSX.utils.book_append_sheet(workbook, sheetInformasi, "Informasi Sesi");
      XLSX.utils.book_append_sheet(workbook, sheetRekap, "Rekap Produk");

      XLSX.writeFile(
        workbook,
        `Riwayat-Kasir-${String(sesi.id || id).slice(0, 12)}.xlsx`
      );
    } catch (err) {
      alert(err.message || "Gagal mengekspor Excel.");
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return <main className={styles.container}>Memuat detail riwayat...</main>;
  }

  if (error || !sesi) {
    return (
      <main className={styles.container}>
        <div className={styles.errorCard}>
          <h2>Riwayat tidak ditemukan</h2>
          <p>{error || "Data sesi kasir tidak tersedia."}</p>
          <button onClick={() => router.push("/riwayat")}>
            Kembali ke riwayat
          </button>
        </div>
      </main>
    );
  }

  const selisih = Number(sesi.selisih) || 0;

  return (
    <main className={styles.container}>
      <header className={styles.header}>
        <button
          className={styles.backButton}
          onClick={() => router.push("/riwayat")}
        >
          ← Kembali ke riwayat
        </button>

        <div className={styles.titleRow}>
          <div>
            <span className={styles.eyebrow}>RIWAYAT KASIR</span>
            <h1>Detail Sesi Kasir</h1>
            <p>Informasi lengkap aktivitas dan penjualan sesi ini.</p>
          </div>

          <button
            className={styles.exportButton}
            onClick={eksporExcel}
            disabled={exporting}
          >
            {exporting ? "Mengekspor..." : "↓ Ekspor Excel"}
          </button>
        </div>
      </header>

      <section className={styles.summaryGrid}>
        <article className={styles.summaryCard}>
          <span>Status sesi</span>
          <strong className={styles.closed}>TUTUP</strong>
          <small>{tanggal(sesi.ditutupPada)}</small>
        </article>

        <article className={styles.summaryCard}>
          <span>Total penjualan</span>
          <strong>{rupiah(sesi.totalJual)}</strong>
          <small>{Number(sesi.totalTransaksi) || transaksi.length} transaksi</small>
        </article>

        <article className={styles.summaryCard}>
          <span>Selisih uang kas</span>
          <strong className={selisih < 0 ? styles.negative : selisih > 0 ? styles.positive : ""}>
            {rupiah(Math.abs(selisih))}
          </strong>
          <small>
            {selisih < 0
              ? "Uang kurang"
              : selisih > 0
                ? "Uang lebih"
                : "Uang sesuai"}
          </small>
        </article>
      </section>

      <section className={styles.card}>
        <h2>Informasi sesi</h2>

        <div className={styles.infoGrid}>
          <div><span>Waktu dibuka</span><strong>{tanggal(sesi.dibukaPada)}</strong></div>
          <div><span>Waktu ditutup</span><strong>{tanggal(sesi.ditutupPada)}</strong></div>
          <div><span>Modal awal</span><strong>{rupiah(sesi.modalAwal)}</strong></div>
          <div><span>Total penjualan</span><strong>{rupiah(sesi.totalJual)}</strong></div>
          <div><span>Uang seharusnya</span><strong>{rupiah(sesi.uangSeharusnya)}</strong></div>
          <div><span>Uang akhir</span><strong>{rupiah(sesi.uangAkhir)}</strong></div>
          <div><span>Selisih</span><strong>{rupiah(sesi.selisih)}</strong></div>
          <div><span>Total transaksi</span><strong>{Number(sesi.totalTransaksi) || transaksi.length}</strong></div>
          <div><span>Jenis produk</span><strong>{new Set(semuaItem.map((item) => nilaiProduk(item).nama)).size}</strong></div>
          <div><span>Total kuantitas produk</span><strong>{jumlahProduk}</strong></div>
        </div>
      </section>

      <section className={styles.card}>
        <div className={styles.sectionHeader}>
          <div>
            <h2>Transaksi dalam sesi</h2>
            <p>Semua transaksi yang tercatat pada sesi kasir ini.</p>
          </div>
          <span className={styles.countBadge}>{transaksi.length} transaksi</span>
        </div>

        {transaksi.length === 0 ? (
          <div className={styles.empty}>Tidak ada transaksi pada sesi ini.</div>
        ) : (
          <div className={styles.transactionList}>
            {transaksi.map((pesanan, index) => {
              const items = pesanan.detailItems || pesanan.items || [];

              return (
                <article className={styles.transaction} key={pesanan.id || index}>
                  <div className={styles.transactionHeader}>
                    <div>
                      <strong>{pesanan.nomorNota || pesanan.nota || "Transaksi"}</strong>
                      <span>{pesanan.namaPembeli || "Pelanggan umum"}</span>
                      <small>{tanggal(pesanan.createdAt || pesanan.tanggal)}</small>
                    </div>
                    <strong>{rupiah(pesanan.total)}</strong>
                  </div>

                  <div className={styles.productList}>
                    {items.map((item, itemIndex) => {
                      const produk = nilaiProduk(item);

                      return (
                        <div className={styles.productRow} key={item.id || itemIndex}>
                          <span>
                            {produk.nama}
                            {produk.varian !== "-" ? ` (${produk.varian})` : ""}
                            {" · "}
                            {produk.jumlah} × {rupiah(produk.harga)}
                          </span>
                          <strong>{rupiah(produk.jumlah * produk.harga)}</strong>
                        </div>
                      );
                    })}
                  </div>

                  <button
                    className={styles.detailButton}
                    onClick={() => router.push(`/penjualan/${pesanan.id}`)}
                  >
                    Lihat detail nota →
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
