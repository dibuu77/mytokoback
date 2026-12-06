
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

const formatTanggal = (value) => {
  if (!value) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
};

export default function PenjualanPage() {
  const router = useRouter();

  const [sesi, setSesi] = useState(null);
  const [transaksi, setTransaksi] = useState([]);
  const [totalTransaksi, setTotalTransaksi] = useState(0);
  const [totalPenjualan, setTotalPenjualan] = useState(0);

  const [modalAwal, setModalAwal] = useState("");
  const [uangAkhir, setUangAkhir] = useState("");

  const [loading, setLoading] = useState(true);
  const [proses, setProses] = useState(false);
  const [error, setError] = useState("");

  const kasirBuka = Boolean(sesi && sesi.status === "BUKA");

  const ambilData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const responseKasir = await fetch("/api/kasir", {
        cache: "no-store",
      });

      const hasilKasir = await responseKasir.json();

      if (!responseKasir.ok || hasilKasir.success === false) {
        throw new Error(hasilKasir.message || "Gagal mengambil status kasir");
      }

      const sesiAktif = hasilKasir.sesi || null;
      setSesi(hasilKasir.kasirBuka ? sesiAktif : null);

      if (hasilKasir.kasirBuka && sesiAktif) {
        const responsePenjualan = await fetch("/api/penjualan", {
          cache: "no-store",
        });

        const hasilPenjualan = await responsePenjualan.json();

        if (!responsePenjualan.ok || hasilPenjualan.success === false) {
          throw new Error(
            hasilPenjualan.message || "Gagal mengambil data penjualan"
          );
        }

        setTransaksi(
          Array.isArray(hasilPenjualan.data) ? hasilPenjualan.data : []
        );
        setTotalTransaksi(Number(hasilPenjualan.totalTransaksi) || 0);
        setTotalPenjualan(Number(hasilPenjualan.totalPenjualan) || 0);
      } else {
        setTransaksi([]);
        setTotalTransaksi(0);
        setTotalPenjualan(0);
      }
    } catch (err) {
      setError(err.message || "Terjadi kesalahan saat mengambil data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    ambilData();
  }, [ambilData]);

  const bukaKasir = async (event) => {
    event.preventDefault();

    const nominal = Number(modalAwal);

    if (!Number.isSafeInteger(nominal) || nominal < 0) {
      alert("Modal awal harus berupa angka bulat dan tidak boleh negatif.");
      return;
    }

    setProses(true);
    setError("");

    try {
      const response = await fetch("/api/kasir", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ modalAwal: nominal }),
      });

      const hasil = await response.json();

      if (!response.ok || hasil.success === false) {
        throw new Error(hasil.message || "Gagal membuka kasir.");
      }

      setModalAwal("");
      await ambilData();
      alert(hasil.message || "Kasir berhasil dibuka.");
    } catch (err) {
      setError(err.message || "Gagal membuka kasir.");
    } finally {
      setProses(false);
    }
  };

  const tutupKasir = async (event) => {
    event.preventDefault();

    const nominal = Number(uangAkhir);

    if (!Number.isSafeInteger(nominal) || nominal < 0) {
      alert("Uang akhir harus berupa angka bulat dan tidak boleh negatif.");
      return;
    }

    const konfirmasi = window.confirm(
      "Yakin ingin menutup sesi kasir? Pastikan uang tunai sudah dihitung."
    );

    if (!konfirmasi) return;

    setProses(true);
    setError("");

    try {
      const response = await fetch("/api/kasir", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uangAkhir: nominal }),
      });

      const hasil = await response.json();

      if (!response.ok || hasil.success === false) {
        throw new Error(hasil.message || "Gagal menutup kasir.");
      }

      const sesiTutup = hasil.sesi || {};
      const ringkasan = [
        "Kasir berhasil ditutup.",
        `Uang seharusnya: ${rupiah(sesiTutup.uangSeharusnya)}`,
        `Uang akhir: ${rupiah(sesiTutup.uangAkhir ?? nominal)}`,
        `Selisih: ${rupiah(sesiTutup.selisih)}`,
      ].join("\n");

      setUangAkhir("");
      await ambilData();
      alert(ringkasan);
    } catch (err) {
      setError(err.message || "Gagal menutup kasir.");
    } finally {
      setProses(false);
    }
  };

  if (loading) {
    return (
      <main className={styles.container}>
        <div className={styles.state}>Memuat data kasir...</div>
      </main>
    );
  }

  return (
    <main className={styles.container}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>MANAJEMEN TOKO</p>
          <h1>Kasir & Penjualan</h1>
          <p className={styles.subtitle}>
            Kelola sesi kasir dan pantau transaksi penjualan.
          </p>
        </div>

        <button
          type="button"
          className={styles.refreshButton}
          onClick={ambilData}
          disabled={proses}
        >
          ↻ Refresh
        </button>
      </header>

      {error && (
        <div className={styles.error}>
          {error}
        </div>
      )}

      <section className={styles.sessionCard}>
        <div className={styles.sessionHeader}>
          <div>
            <span className={styles.sectionLabel}>STATUS KASIR</span>
            <div className={styles.statusLine}>
              <span
                className={`${styles.statusDot} ${
                  kasirBuka ? styles.statusOpen : styles.statusClosed
                }`}
              />
              <h2>{kasirBuka ? "Kasir sedang terbuka" : "Kasir belum dibuka"}</h2>
            </div>
            <p className={styles.muted}>
              {kasirBuka
                ? `Dimulai ${formatTanggal(sesi.dibukaPada)}`
                : "Buka sesi kasir terlebih dahulu sebelum melakukan transaksi."}
            </p>
          </div>

          <span
            className={`${styles.statusBadge} ${
              kasirBuka ? styles.badgeOpen : styles.badgeClosed
            }`}
          >
            {kasirBuka ? "BUKA" : "TUTUP"}
          </span>
        </div>

        {!kasirBuka ? (
          <form className={styles.cashForm} onSubmit={bukaKasir}>
            <div className={styles.formGroup}>
              <label htmlFor="modalAwal">Modal awal kasir</label>
              <div className={styles.inputWrapper}>
                <span>Rp</span>
                <input
                  id="modalAwal"
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  placeholder="Contoh: 100000"
                  value={modalAwal}
                  onChange={(event) => setModalAwal(event.target.value)}
                  required
                />
              </div>
              <small>Masukkan jumlah uang tunai yang tersedia di awal.</small>
            </div>

            <button
              type="submit"
              className={styles.primaryButton}
              disabled={proses}
            >
              {proses ? "Memproses..." : "Buka Kasir"}
            </button>
          </form>
        ) : (
          <div className={styles.sessionInfo}>
            <div>
              <span>Modal awal</span>
              <strong>{rupiah(sesi.modalAwal)}</strong>
            </div>
            <div>
              <span>Total penjualan</span>
              <strong>{rupiah(totalPenjualan)}</strong>
            </div>
          </div>
        )}
      </section>

      {kasirBuka && (
        <>
          <section className={styles.statsGrid}>
            <article className={styles.statCard}>
              <span>Total transaksi</span>
              <strong>{totalTransaksi}</strong>
              <small>Transaksi pada sesi aktif</small>
            </article>

            <article className={styles.statCard}>
              <span>Total penjualan</span>
              <strong>{rupiah(totalPenjualan)}</strong>
              <small>Akumulasi penjualan sesi ini</small>
            </article>

            <article className={styles.statCard}>
              <span>Perkiraan uang kas</span>
              <strong>
                {rupiah(Number(sesi.modalAwal || 0) + totalPenjualan)}
              </strong>
              <small>Modal awal + total penjualan</small>
            </article>
          </section>

          <section className={styles.transactionSection}>
            <div className={styles.sectionHeader}>
              <div>
                <h2>Transaksi sesi ini</h2>
                <p>Daftar transaksi selama kasir sedang terbuka.</p>
              </div>
              <span className={styles.countBadge}>
                {transaksi.length} transaksi
              </span>
            </div>

            {transaksi.length === 0 ? (
              <div className={styles.empty}>
                <div className={styles.emptyIcon}>▤</div>
                <h3>Belum ada transaksi</h3>
                <p>Transaksi yang dilakukan akan muncul di sini.</p>
              </div>
            ) : (
              <div className={styles.transactionList}>
                {transaksi.map((item) => (
                  <button
                    type="button"
                    className={styles.transactionItem}
                    key={item.id}
                    onClick={() => router.push(`/penjualan/${item.id}`)}
                  >
                    <div className={styles.transactionMain}>
                      <strong>{item.nomorNota || "Transaksi"}</strong>
                      <span>{item.namaPembeli || "Pelanggan umum"}</span>
                      <small>{formatTanggal(item.createdAt)}</small>
                    </div>

                    <div className={styles.transactionRight}>
                      <strong>{rupiah(item.total)}</strong>
                      <span>Lihat detail →</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className={styles.closeCard}>
            <div>
              <h2>Tutup sesi kasir</h2>
              <p>
                Hitung seluruh uang tunai yang tersedia, lalu masukkan jumlah
                uang akhir untuk menghitung selisih kas.
              </p>
            </div>

            <form className={styles.cashForm} onSubmit={tutupKasir}>
              <div className={styles.formGroup}>
                <label htmlFor="uangAkhir">Uang akhir kasir</label>
                <div className={styles.inputWrapper}>
                  <span>Rp</span>
                  <input
                    id="uangAkhir"
                    type="number"
                    min="0"
                    step="1"
                    inputMode="numeric"
                    placeholder="Masukkan uang hasil perhitungan"
                    value={uangAkhir}
                    onChange={(event) => setUangAkhir(event.target.value)}
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className={styles.dangerButton}
                disabled={proses}
              >
                {proses ? "Memproses..." : "Tutup Kasir"}
              </button>
            </form>
          </section>
        </>
      )}

      <button
        type="button"
        className={styles.backButton}
        onClick={() => router.push("/")}
      >
        ← Kembali ke katalog
      </button>
    </main>
  );
}
