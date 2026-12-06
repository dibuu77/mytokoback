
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

const escapeHTML = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  })[char]);

export default function DetailPenjualanPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id;

  const [penjualan, setPenjualan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const ambilDetail = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`/api/penjualan/${id}`, {
        cache: "no-store",
      });

      const hasil = await response.json();

      if (!response.ok || hasil.success === false) {
        throw new Error(hasil.message || "Gagal mengambil detail transaksi.");
      }

      setPenjualan(hasil.data || hasil.penjualan || null);
    } catch (err) {
      setError(err.message || "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) ambilDetail();
  }, [id, ambilDetail]);

  const cetakNota = () => {
    if (!penjualan) return;

    const items = penjualan.detailItems || penjualan.items || [];

    const daftarProduk = items.map((item) => {
      const namaProduk =
        item.produk?.nama ||
        item.namaProduk ||
        item.produk?.namaProduk ||
        "Produk";

      const namaVarian =
        item.varian?.nama ||
        item.namaVarian ||
        "";

      const jumlah = Number(item.jumlah) || 0;
      const harga = Number(item.harga) || 0;
      const subtotal = jumlah * harga;

      return `
        <div class="item">
          <div>${escapeHTML(namaProduk)}</div>
          ${namaVarian ? `<div class="muted">${escapeHTML(namaVarian)}</div>` : ""}
          <div class="row">
            <span>${jumlah} x ${escapeHTML(rupiah(harga))}</span>
            <span>${escapeHTML(rupiah(subtotal))}</span>
          </div>
        </div>
      `;
    }).join("");

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8" />
        <title>Nota MyToko</title>
        <style>
          @page {
            size: 58mm auto;
            margin: 3mm;
          }
          * { box-sizing: border-box; }
          body {
            width: 52mm;
            margin: 0 auto;
            color: #000;
            font-family: monospace;
            font-size: 11px;
          }
          .center { text-align: center; }
          .brand { font-size: 19px; font-weight: bold; }
          .muted { color: #444; font-size: 10px; }
          .divider {
            border-top: 1px dashed #000;
            margin: 9px 0;
          }
          .row {
            display: flex;
            justify-content: space-between;
            gap: 5px;
            margin-top: 4px;
          }
          .item { margin: 8px 0; }
          .total {
            font-weight: bold;
            font-size: 13px;
          }
          .footer { margin-top: 16px; }
        </style>
      </head>
      <body>
        <div class="center">
          <div class="brand">MyToko</div>
          <div>Terima kasih telah berbelanja</div>
        </div>

        <div class="divider"></div>

        <div>Nota: ${escapeHTML(penjualan.nomorNota || penjualan.nota || "-")}</div>
        <div>Tanggal: ${escapeHTML(tanggal(penjualan.createdAt || penjualan.tanggal))}</div>
        <div>Pembeli: ${escapeHTML(penjualan.namaPembeli || "Pelanggan umum")}</div>
        <div>Sumber: ${escapeHTML(penjualan.draftId ? "DRAFT" : "TRANSAKSI LANGSUNG")}</div>

        <div class="divider"></div>

        ${daftarProduk}

        <div class="divider"></div>

        <div class="row total">
          <span>Total</span>
          <span>${escapeHTML(rupiah(penjualan.total))}</span>
        </div>
        <div class="row">
          <span>Uang diterima</span>
          <span>${escapeHTML(rupiah(penjualan.uangDiterima))}</span>
        </div>
        <div class="row">
          <span>Kembalian</span>
          <span>${escapeHTML(rupiah(penjualan.kembalian))}</span>
        </div>

        <div class="divider"></div>
        <div class="center footer">
          Terima kasih
          <br />Selamat berbelanja kembali
        </div>
      </body>
      </html>
    `;

    const printWindow = window.open("", "_blank", "width=400,height=650");

    if (!printWindow) {
      alert("Pop-up diblokir browser. Izinkan pop-up untuk mencetak nota.");
      return;
    }

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();

    printWindow.onload = () => {
      printWindow.focus();
      printWindow.print();
    };
  };

  if (loading) {
    return <main className={styles.container}>Memuat detail transaksi...</main>;
  }

  if (error || !penjualan) {
    return (
      <main className={styles.container}>
        <div className={styles.errorCard}>
          <h2>Detail transaksi tidak ditemukan</h2>
          <p>{error || "Data transaksi tidak tersedia."}</p>
          <button onClick={() => router.push("/penjualan")}>
            Kembali ke kasir
          </button>
        </div>
      </main>
    );
  }

  const items = penjualan.detailItems || penjualan.items || [];

  return (
    <main className={styles.container}>
      <header className={styles.header}>
        <button
          className={styles.backButton}
          onClick={() => router.push("/penjualan")}
        >
          ← Kembali ke kasir
        </button>

        <div className={styles.titleRow}>
          <div>
            <span className={styles.eyebrow}>RIWAYAT TRANSAKSI</span>
            <h1>Detail Nota</h1>
            <p>Informasi lengkap transaksi penjualan.</p>
          </div>
          <span className={styles.successBadge}>Berhasil</span>
        </div>
      </header>

      <section className={styles.card}>
        <div className={styles.receiptHeader}>
          <div>
            <span>Nomor nota</span>
            <strong>{penjualan.nomorNota || penjualan.nota || "-"}</strong>
          </div>
          <div>
            <span>Tanggal transaksi</span>
            <strong>{tanggal(penjualan.createdAt || penjualan.tanggal)}</strong>
          </div>
          <div>
            <span>Pembeli</span>
            <strong>{penjualan.namaPembeli || "Pelanggan umum"}</strong>
          </div>
          <div>
            <span>Sumber transaksi</span>
            <strong>{penjualan.draftId ? "DRAFT" : "TRANSAKSI LANGSUNG"}</strong>
          </div>
        </div>

        <h2>Daftar produk</h2>

        <div className={styles.tableWrap}>
          <table>
            <thead>
              <tr>
                <th>Produk</th>
                <th>Jumlah</th>
                <th>Harga</th>
                <th>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => {
                const namaProduk =
                  item.produk?.nama ||
                  item.namaProduk ||
                  item.produk?.namaProduk ||
                  "Produk";

                const namaVarian = item.varian?.nama || item.namaVarian || "";
                const jumlah = Number(item.jumlah) || 0;
                const harga = Number(item.harga) || 0;

                return (
                  <tr key={item.id || index}>
                    <td>
                      <strong>{namaProduk}</strong>
                      {namaVarian && <small>{namaVarian}</small>}
                    </td>
                    <td>{jumlah}</td>
                    <td>{rupiah(harga)}</td>
                    <td>{rupiah(jumlah * harga)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className={styles.paymentSummary}>
          <div><span>Total</span><strong>{rupiah(penjualan.total)}</strong></div>
          <div><span>Uang diterima</span><strong>{rupiah(penjualan.uangDiterima)}</strong></div>
          <div className={styles.change}>
            <span>Kembalian</span>
            <strong>{rupiah(penjualan.kembalian)}</strong>
          </div>
        </div>

        <button className={styles.printButton} onClick={cetakNota}>
          Cetak Nota
        </button>
      </section>
    </main>
  );
}
