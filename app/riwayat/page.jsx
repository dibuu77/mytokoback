
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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

export default function RiwayatPage() {
  const router = useRouter();

  const [riwayat, setRiwayat] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const ambilRiwayat = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/kasir/riwayat", {
        cache: "no-store",
      });

      const hasil = await response.json();

      if (!response.ok || hasil.success === false) {
        throw new Error(hasil.message || "Gagal mengambil riwayat kasir.");
      }

      const data = Array.isArray(hasil.data)
        ? hasil.data
        : Array.isArray(hasil.riwayat)
          ? hasil.riwayat
          : Array.isArray(hasil)
            ? hasil
            : [];

      setRiwayat(data.filter((item) => item.status === "TUTUP"));
    } catch (err) {
      setError(err.message || "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    ambilRiwayat();
  }, [ambilRiwayat]);

  const totalPenjualan = riwayat.reduce(
    (total, item) => total + (Number(item.totalJual) || 0),
    0
  );

  const totalTransaksi = riwayat.reduce(
    (total, item) => total + (Number(item.totalTransaksi) || 0),
    0
  );

  return (
    <main className={styles.container}>
      <header className={styles.header}>
        <div>
          <span className={styles.eyebrow}>MANAJEMEN TOKO</span>
          <h1>Riwayat Kasir</h1>
          <p>Rekap sesi kasir yang sudah selesai.</p>
        </div>

        <button
          className={styles.refreshButton}
          onClick={ambilRiwayat}
          disabled={loading}
        >
          ↻ Refresh
        </button>
      </header>

      {error && <div className={styles.error}>{error}</div>}

      <section className={styles.statsGrid}>
        <article className={styles.statCard}>
          <span>Sesi kasir ditutup</span>
          <strong>{riwayat.length}</strong>
        </article>

        <article className={styles.statCard}>
          <span>Total transaksi</span>
          <strong>{totalTransaksi}</strong>
        </article>

        <article className={styles.statCard}>
          <span>Total penjualan</span>
          <strong>{rupiah(totalPenjualan)}</strong>
        </article>
      </section>

      <section className={styles.listSection}>
        <div className={styles.sectionHeader}>
          <div>
            <h2>Daftar sesi kasir</h2>
            <p>Pilih sesi untuk melihat laporan lebih lengkap.</p>
          </div>
          <span className={styles.countBadge}>
            {riwayat.length} sesi
          </span>
        </div>

        {loading ? (
          <div className={styles.state}>Memuat riwayat kasir...</div>
        ) : riwayat.length === 0 ? (
          <div className={styles.empty}>
            <div className={styles.emptyIcon}>▤</div>
            <h3>Belum ada riwayat kasir</h3>
            <p>Sesi kasir yang sudah ditutup akan muncul di sini.</p>
          </div>
        ) : (
          <div className={styles.list}>
            {riwayat.map((item) => (
              <button
                type="button"
                className={styles.item}
                key={item.id}
                onClick={() => router.push(`/riwayat/${item.id}`)}
              >
                <div className={styles.itemTop}>
                  <div>
                    <strong>Sesi kasir</strong>
                    <span>{tanggal(item.dibukaPada)}</span>
                  </div>
                  <span className={styles.closedBadge}>DITUTUP</span>
                </div>

                <div className={styles.itemStats}>
                  <div>
                    <small>Modal awal</small>
                    <strong>{rupiah(item.modalAwal)}</strong>
                  </div>
                  <div>
                    <small>Total penjualan</small>
                    <strong>{rupiah(item.totalJual)}</strong>
                  </div>
                  <div>
                    <small>Transaksi</small>
                    <strong>{Number(item.totalTransaksi) || 0}</strong>
                  </div>
                </div>

                <div className={styles.itemFooter}>
                  <span>Ditutup: {tanggal(item.ditutupPada)}</span>
                  <strong>Lihat detail →</strong>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      <button
        className={styles.backButton}
        onClick={() => router.push("/")}
      >
        ← Kembali ke katalog
      </button>
    </main>
  );
}
