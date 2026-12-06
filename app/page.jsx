
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./page.module.css";

const API_URL = "/api/produk";

async function bacaResponse(response) {
  const text = await response.text();

  try {
    return JSON.parse(text);
  } catch {
    throw new Error("Backend mengirim respons yang tidak valid.");
  }
}

function ambilDaftarProduk(result) {
  if (Array.isArray(result)) return result;
  if (Array.isArray(result?.data)) return result.data;
  if (Array.isArray(result?.produk)) return result.produk;
  if (Array.isArray(result?.products)) return result.products;
  return [];
}

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

export default function HomePage() {
  const router = useRouter();

  const [produk, setProduk] = useState([]);
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState("user");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const ambilProduk = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(API_URL, {
        method: "GET",
        cache: "no-store",
      });

      const result = await bacaResponse(response);

      if (!response.ok || result?.success === false) {
        throw new Error(
          result?.message || "Gagal mengambil data produk."
        );
      }

      setProduk(ambilDaftarProduk(result));
    } catch (err) {
      setError(err.message || "Terjadi kesalahan saat mengambil produk.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    ambilProduk();
  }, [ambilProduk]);

  const produkAktif = useMemo(() => {
    return produk.filter((item) => item.isAktif !== false);
  }, [produk]);

  const hasilPencarian = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) return produkAktif;

    const hasilNama = [];
    const hasilDeskripsi = [];

    produkAktif.forEach((item) => {
      const nama = String(item.nama || "").toLowerCase();
      const deskripsi = String(item.deskripsi || "").toLowerCase();

      if (nama.includes(keyword)) {
        hasilNama.push(item);
      } else if (deskripsi.includes(keyword)) {
        hasilDeskripsi.push(item);
      }
    });

    return [...hasilNama, ...hasilDeskripsi];
  }, [produkAktif, search]);

  function bukaDetail(item) {
    router.push(`/produk/${item.id}?mode=${mode}`);
  }

  function bukaHalaman(path) {
    router.push(path);
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <button
            className={styles.brand}
            onClick={() => router.push("/")}
            aria-label="Kembali ke katalog"
          >
            <span className={styles.brandIcon}>M</span>
            <span>MyToko</span>
          </button>

          <div className={styles.headerActions}>
            <div className={styles.modeSwitcher}>
              <button
                className={mode === "user" ? styles.modeActive : ""}
                onClick={() => setMode("user")}
              >
                Pengguna
              </button>
              <button
                className={mode === "admin" ? styles.modeActive : ""}
                onClick={() => setMode("admin")}
              >
                Admin
              </button>
            </div>

            {mode === "admin" && (
              <button
                className={styles.addButton}
                onClick={() => bukaHalaman("/produk/tambah")}
              >
                <span>＋</span> Tambah Produk
              </button>
            )}
          </div>
        </div>
      </header>

      <section className={styles.container}>
        <div className={styles.intro}>
          <div>
            <p className={styles.eyebrow}>KATALOG TOKO</p>
            <h1>Daftar Produk</h1>
            <p className={styles.subtitle}>
              Temukan dan kelola produk tokomu dengan mudah.
            </p>
          </div>

          <div className={styles.productCount}>
            <span>{produkAktif.length}</span>
            <small>Produk aktif</small>
          </div>
        </div>

        {mode === "admin" && (
          <nav className={styles.quickNavigation}>
            <button onClick={() => bukaHalaman("/draft")}>
              <span>📋</span>
              <span>Draft</span>
            </button>
            <button onClick={() => bukaHalaman("/penjualan")}>
              <span>🛒</span>
              <span>Penjualan</span>
            </button>
            <button onClick={() => bukaHalaman("/riwayat")}>
              <span>🕘</span>
              <span>Riwayat Kasir</span>
            </button>
            <button onClick={() => bukaHalaman("/laporan")}>
              <span>📊</span>
              <span>Laporan</span>
            </button>
          </nav>
        )}

        <div className={styles.searchSection}>
          <div className={styles.searchBox}>
            <span className={styles.searchIcon}>⌕</span>
            <input
              type="search"
              placeholder="Cari nama atau deskripsi produk..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            {search && (
              <button
                className={styles.clearSearch}
                onClick={() => setSearch("")}
                aria-label="Hapus pencarian"
              >
                ✕
              </button>
            )}
          </div>

          <button
            className={styles.refreshButton}
            onClick={ambilProduk}
            disabled={loading}
          >
            ↻ <span>Segarkan</span>
          </button>
        </div>

        {loading ? (
          <div className={styles.stateContainer}>
            <div className={styles.loader} />
            <p>Memuat produk...</p>
          </div>
        ) : error ? (
          <div className={styles.stateContainer}>
            <div className={styles.stateIcon}>!</div>
            <h3>Produk gagal dimuat</h3>
            <p>{error}</p>
            <button className={styles.retryButton} onClick={ambilProduk}>
              Coba Lagi
            </button>
          </div>
        ) : hasilPencarian.length === 0 ? (
          <div className={styles.stateContainer}>
            <div className={styles.stateIcon}>⌕</div>
            <h3>
              {search ? "Produk tidak ditemukan" : "Belum ada produk"}
            </h3>
            <p>
              {search
                ? "Coba gunakan kata kunci pencarian yang berbeda."
                : "Produk yang aktif akan ditampilkan di sini."}
            </p>
            {search && (
              <button
                className={styles.retryButton}
                onClick={() => setSearch("")}
              >
                Hapus Pencarian
              </button>
            )}
          </div>
        ) : (
          <>
            <div className={styles.resultInfo}>
              Menampilkan <strong>{hasilPencarian.length}</strong> produk
              {search && (
                <span>
                  {" "}untuk pencarian <strong>"{search}"</strong>
                </span>
              )}
            </div>

            <div className={styles.productGrid}>
              {hasilPencarian.map((item) => (
                <button
                  key={item.id}
                  className={styles.productCard}
                  onClick={() => bukaDetail(item)}
                >
                  <div className={styles.productImage}>
                    {item.fotoUrl ? (
                      <img
                        src={item.fotoUrl}
                        alt={item.nama || "Foto produk"}
                      />
                    ) : (
                      <div className={styles.imagePlaceholder}>
                        <span>📦</span>
                        <small>Foto tidak tersedia</small>
                      </div>
                    )}
                  </div>

                  <div className={styles.productInfo}>
                    <h2>{item.nama || "Tanpa nama"}</h2>

                    {item.deskripsi && (
                      <p className={styles.description}>
                        {item.deskripsi}
                      </p>
                    )}

                    <div className={styles.productFooter}>
                      <strong>{formatRupiah(item.harga)}</strong>
                      <span
                        className={
                          Number(item.stok) > 0
                            ? styles.stockAvailable
                            : styles.stockEmpty
                        }
                      >
                        Stok: {Number(item.stok) || 0}
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </>
        )}
      </section>
    </main>
  );
}
