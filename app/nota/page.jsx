
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./page.module.css";

const rupiah = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

export default function NotaPage() {
  const router = useRouter();

  const [produk, setProduk] = useState(null);
  const [uangDiterima, setUangDiterima] = useState("");
  const [loading, setLoading] = useState(true);
  const [proses, setProses] = useState(false);
  const [error, setError] = useState("");
  const [hasilBayar, setHasilBayar] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    const produkId = params.get("produkId");
    const namaProduk = params.get("namaProduk");
    const varianId = params.get("varianId");
    const namaVarian = params.get("namaVarian");
    const jumlah = Number(params.get("jumlah"));
    const harga = Number(params.get("harga"));

    if (
      !produkId ||
      !namaProduk ||
      !Number.isSafeInteger(jumlah) ||
      jumlah <= 0 ||
      !Number.isSafeInteger(harga) ||
      harga <= 0
    ) {
      setError("Data transaksi tidak lengkap atau tidak valid.");
      setLoading(false);
      return;
    }

    setProduk({
      produkId,
      namaProduk,
      varianId: varianId || null,
      namaVarian: namaVarian || null,
      jumlah,
      harga,
      total: jumlah * harga,
    });

    setLoading(false);
  }, []);

  const nominalDiterima = Number(uangDiterima);
  const total = produk?.total || 0;
  const kembalian = Math.max(0, nominalDiterima - total);

  const bayar = async (event) => {
    event.preventDefault();
    setError("");

    if (!produk) return;

    if (
      !Number.isSafeInteger(nominalDiterima) ||
      nominalDiterima < total
    ) {
      setError("Uang yang diterima harus berupa angka bulat dan minimal sebesar total pembayaran.");
      return;
    }

    setProses(true);

    try {
      const response = await fetch("/api/penjualan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          produkId: produk.produkId,
          varianId: produk.varianId,
          jumlah: produk.jumlah,
          uangDiterima: nominalDiterima,
        }),
      });

      const hasil = await response.json();

      if (!response.ok || hasil.success === false) {
        throw new Error(hasil.message || "Transaksi gagal diproses.");
      }

      setHasilBayar({
        ...hasil,
        total,
        uangDiterima: nominalDiterima,
        kembalian,
        nomorNota:
          hasil.data?.nomorNota ||
          hasil.data?.nota ||
          hasil.nomorNota ||
          hasil.nota ||
          null,
      });
    } catch (err) {
      setError(err.message || "Terjadi kesalahan saat memproses pembayaran.");
    } finally {
      setProses(false);
    }
  };

  if (loading) {
    return <main className={styles.container}>Memuat transaksi...</main>;
  }

  if (hasilBayar) {
    return (
      <main className={styles.container}>
        <section className={styles.successCard}>
          <div className={styles.successIcon}>✓</div>
          <h1>Pembayaran Berhasil</h1>
          <p className={styles.subtitle}>
            Transaksi berhasil disimpan.
          </p>

          <div className={styles.receipt}>
            <div className={styles.receiptHeader}>
              <strong>MyToko</strong>
              <span>Ringkasan pembayaran</span>
              {hasilBayar.nomorNota && (
                <small>Nota: {hasilBayar.nomorNota}</small>
              )}
            </div>

            <div className={styles.receiptLine}>
              <span>Produk</span>
              <strong>{produk.namaProduk}</strong>
            </div>

            {produk.namaVarian && (
              <div className={styles.receiptLine}>
                <span>Varian</span>
                <strong>{produk.namaVarian}</strong>
              </div>
            )}

            <div className={styles.receiptLine}>
              <span>Jumlah</span>
              <strong>{produk.jumlah}</strong>
            </div>

            <div className={styles.receiptLine}>
              <span>Harga satuan</span>
              <strong>{rupiah(produk.harga)}</strong>
            </div>

            <div className={styles.receiptLine}>
              <span>Total</span>
              <strong>{rupiah(hasilBayar.total)}</strong>
            </div>

            <div className={styles.receiptLine}>
              <span>Uang diterima</span>
              <strong>{rupiah(hasilBayar.uangDiterima)}</strong>
            </div>

            <div className={`${styles.receiptLine} ${styles.changeLine}`}>
              <span>Kembalian</span>
              <strong>{rupiah(hasilBayar.kembalian)}</strong>
            </div>
          </div>

          <button
            className={styles.primaryButton}
            onClick={() => router.replace("/penjualan")}
          >
            Kembali ke Kasir
          </button>
        </section>
      </main>
    );
  }

  if (!produk) {
    return (
      <main className={styles.container}>
        <section className={styles.errorCard}>
          <h1>Data transaksi tidak ditemukan</h1>
          <p>{error}</p>
          <button
            className={styles.secondaryButton}
            onClick={() => router.push("/")}
          >
            Kembali ke Katalog
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className={styles.container}>
      <header className={styles.header}>
        <button
          type="button"
          className={styles.backButton}
          onClick={() => router.back()}
        >
          ← Kembali
        </button>
        <span className={styles.eyebrow}>CHECKOUT</span>
        <h1>Pembayaran</h1>
        <p>Periksa pesanan dan masukkan uang yang diterima.</p>
      </header>

      {error && <div className={styles.error}>{error}</div>}

      <div className={styles.content}>
        <section className={styles.card}>
          <h2>Detail pesanan</h2>

          <div className={styles.product}>
            <div className={styles.productIcon}>▣</div>
            <div className={styles.productInfo}>
              <strong>{produk.namaProduk}</strong>
              {produk.namaVarian && <span>{produk.namaVarian}</span>}
              <small>
                {produk.jumlah} × {rupiah(produk.harga)}
              </small>
            </div>
            <strong>{rupiah(total)}</strong>
          </div>

          <div className={styles.totalLine}>
            <span>Total pembayaran</span>
            <strong>{rupiah(total)}</strong>
          </div>
        </section>

        <section className={styles.card}>
          <h2>Pembayaran tunai</h2>

          <form onSubmit={bayar}>
            <label htmlFor="uangDiterima">Uang diterima</label>
            <div className={styles.inputWrapper}>
              <span>Rp</span>
              <input
                id="uangDiterima"
                type="number"
                min={total}
                step="1"
                inputMode="numeric"
                placeholder="Masukkan nominal uang"
                value={uangDiterima}
                onChange={(event) => setUangDiterima(event.target.value)}
                required
              />
            </div>

            <div className={styles.changePreview}>
              <span>Uang kembalian</span>
              <strong>{rupiah(kembalian)}</strong>
            </div>

            <button
              type="submit"
              className={styles.primaryButton}
              disabled={proses || !uangDiterima}
            >
              {proses ? "Memproses pembayaran..." : "Konfirmasi Pembayaran"}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
