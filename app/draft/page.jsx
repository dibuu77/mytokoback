
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./page.module.css";

async function bacaResponse(response) {
  const text = await response.text();

  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`Respons server tidak valid (HTTP ${response.status}).`);
  }
}

export default function DraftPage() {
  const router = useRouter();

  const [daftarDraft, setDaftarDraft] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const ambilDraft = useCallback(async () => {
    try {
      setError("");

      const response = await fetch("/api/draft", {
        cache: "no-store",
      });

      const result = await bacaResponse(response);

      if (!response.ok || result.success === false) {
        throw new Error(result.message || "Gagal mengambil daftar Draft.");
      }

      const data = Array.isArray(result) ? result : result.data;

      if (!Array.isArray(data)) {
        throw new Error("Format data Draft tidak sesuai.");
      }

      setDaftarDraft(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    ambilDraft();
  }, [ambilDraft]);

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>MANAJEMEN TRANSAKSI</p>
          <h1>Draft Pembeli</h1>
          <p className={styles.subtitle}>
            Kelola daftar produk yang belum diselesaikan pembayarannya.
          </p>
        </div>

        <button
          className={styles.backButton}
          onClick={() => router.push("/")}
        >
          ← Katalog
        </button>
      </header>

      <div className={styles.toolbar}>
        <div>
          <strong>{daftarDraft.length}</strong>
          <span> daftar pembeli</span>
        </div>

        <button onClick={ambilDraft} disabled={loading}>
          {loading ? "Memuat..." : "↻ Muat ulang"}
        </button>
      </div>

      {error && (
        <div className={styles.error}>
          <span>{error}</span>
          <button onClick={ambilDraft}>Coba lagi</button>
        </div>
      )}

      {loading ? (
        <div className={styles.state}>Memuat daftar Draft...</div>
      ) : daftarDraft.length === 0 ? (
        <div className={styles.empty}>
          <div className={styles.emptyIcon}>🛒</div>
          <h2>Belum ada Draft</h2>
          <p>
            Draft pembeli yang dibuat dari halaman produk akan muncul di sini.
          </p>
          <button onClick={() => router.push("/")}>
            Lihat Katalog Produk
          </button>
        </div>
      ) : (
        <section className={styles.grid}>
          {daftarDraft.map((draft) => (
            <button
              type="button"
              className={styles.card}
              key={draft.id}
              onClick={() => router.push(`/draft/${draft.id}`)}
            >
              <div className={styles.cardTop}>
                <div className={styles.avatar}>
                  {(draft.namaPembeli || "T").charAt(0).toUpperCase()}
                </div>

                <span className={styles.arrow}>→</span>
              </div>

              <h2>{draft.namaPembeli || "Tanpa nama"}</h2>

              <p className={styles.itemCount}>
                {draft.items?.length || 0} jenis produk
              </p>

              <div className={styles.cardBottom}>
                <span>Lihat detail Draft</span>
                <span>›</span>
              </div>
            </button>
          ))}
        </section>
      )}
    </main>
  );
}
