
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./page.module.css";

const API_URL = "/api/produk";

const pilihanTempat = [
  "Rak 1",
  "Rak 2",
  "Rak 3",
  "Rak 4",
  "Rak 5",
  "Rak 6",
  "Etalase 1",
  "Etalase 2",
  "Etalase 3",
  "Gudang",
];

async function bacaResponse(response) {
  const text = await response.text();

  try {
    return JSON.parse(text);
  } catch {
    throw new Error(
      `Backend mengirim respons bukan JSON (HTTP ${response.status}).`
    );
  }
}

export default function TambahProdukPage() {
  const router = useRouter();

  const [nama, setNama] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [tempat, setTempat] = useState("");
  const [harga, setHarga] = useState("");
  const [stok, setStok] = useState("");
  const [foto, setFoto] = useState(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (!foto) {
      setPreview("");
      return;
    }

    const objectUrl = URL.createObjectURL(foto);
    setPreview(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [foto]);

  function pilihFoto(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("File harus berupa gambar.");
      event.target.value = "";
      return;
    }

    setError("");
    setFoto(file);
  }

  async function tambahProduk(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (
      !nama.trim() ||
      !harga ||
      !stok ||
      !tempat ||
      !foto
    ) {
      setError("Lengkapi semua data dan pilih foto produk.");
      return;
    }

    const hargaAngka = Number(harga);
    const stokAngka = Number(stok);

    if (!Number.isSafeInteger(hargaAngka) || hargaAngka < 1) {
      setError("Harga harus berupa bilangan bulat lebih dari 0.");
      return;
    }

    if (!Number.isSafeInteger(stokAngka) || stokAngka < 0) {
      setError("Stok harus berupa bilangan bulat minimal 0.");
      return;
    }

    try {
      setLoading(true);

      const formData = new FormData();
      formData.append("nama", nama.trim());
      formData.append("deskripsi", deskripsi.trim());
      formData.append("tempat", tempat);
      formData.append("harga", String(hargaAngka));
      formData.append("stok", String(stokAngka));
      formData.append("foto", foto);

      const response = await fetch(API_URL, {
        method: "POST",
        body: formData,
      });

      const result = await bacaResponse(response);

      if (!response.ok || result?.success === false) {
        throw new Error(
          result?.message || "Gagal menambahkan produk."
        );
      }

      setSuccess("Produk berhasil ditambahkan.");

      window.setTimeout(() => {
        router.push("/");
        router.refresh();
      }, 900);
    } catch (err) {
      setError(err.message || "Terjadi kesalahan saat menyimpan produk.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <button
            type="button"
            className={styles.backButton}
            onClick={() => router.push("/")}
          >
            <span>←</span> Kembali ke Katalog
          </button>

          <strong className={styles.brand}>MyToko</strong>
        </div>
      </header>

      <section className={styles.container}>
        <div className={styles.heading}>
          <p className={styles.eyebrow}>MANAJEMEN PRODUK</p>
          <h1>Tambah Produk</h1>
          <p>
            Lengkapi informasi produk yang ingin ditambahkan ke tokomu.
          </p>
        </div>

        <form className={styles.form} onSubmit={tambahProduk}>
          <div className={styles.section}>
            <h2>Foto Produk</h2>
            <p className={styles.sectionDescription}>
              Pilih gambar produk dari perangkatmu.
            </p>

            <label className={styles.uploadArea}>
              {preview ? (
                <img
                  src={preview}
                  alt="Preview produk"
                  className={styles.preview}
                />
              ) : (
                <div className={styles.uploadPlaceholder}>
                  <span className={styles.uploadIcon}>＋</span>
                  <strong>Pilih Foto Produk</strong>
                  <span>Format gambar seperti JPG, PNG, atau WebP</span>
                </div>
              )}

              <input
                type="file"
                accept="image/*"
                onChange={pilihFoto}
                hidden
              />
            </label>

            {foto && (
              <div className={styles.fileInfo}>
                <span>{foto.name}</span>
                <button
                  type="button"
                  onClick={() => setFoto(null)}
                >
                  Hapus foto
                </button>
              </div>
            )}
          </div>

          <div className={styles.section}>
            <h2>Informasi Produk</h2>

            <div className={styles.field}>
              <label htmlFor="nama">Nama Produk *</label>
              <input
                id="nama"
                type="text"
                placeholder="Contoh: Kopi Susu"
                value={nama}
                onChange={(event) => setNama(event.target.value)}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="deskripsi">Deskripsi</label>
              <textarea
                id="deskripsi"
                placeholder="Masukkan deskripsi produk"
                value={deskripsi}
                onChange={(event) => setDeskripsi(event.target.value)}
                rows={4}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="tempat">Tempat Penyimpanan *</label>
              <select
                id="tempat"
                value={tempat}
                onChange={(event) => setTempat(event.target.value)}
              >
                <option value="">Pilih Tempat Penyimpanan</option>
                {pilihanTempat.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.fieldGrid}>
              <div className={styles.field}>
                <label htmlFor="harga">Harga (Rp) *</label>
                <input
                  id="harga"
                  type="number"
                  min="1"
                  step="1"
                  placeholder="Contoh: 15000"
                  value={harga}
                  onChange={(event) => setHarga(event.target.value)}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="stok">Stok *</label>
                <input
                  id="stok"
                  type="number"
                  min="0"
                  step="1"
                  placeholder="Contoh: 20"
                  value={stok}
                  onChange={(event) => setStok(event.target.value)}
                />
              </div>
            </div>
          </div>

          {error && (
            <div className={styles.errorMessage} role="alert">
              {error}
            </div>
          )}

          {success && (
            <div className={styles.successMessage} role="status">
              {success}
            </div>
          )}

          <div className={styles.formActions}>
            <button
              type="button"
              className={styles.cancelButton}
              onClick={() => router.push("/")}
              disabled={loading}
            >
              Batal
            </button>

            <button
              type="submit"
              className={styles.submitButton}
              disabled={loading}
            >
              {loading ? "Menyimpan..." : "Simpan Produk"}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
