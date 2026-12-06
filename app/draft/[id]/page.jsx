
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import styles from "./page.module.css";

async function bacaResponse(response) {
  const text = await response.text();

  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`Respons server tidak valid (HTTP ${response.status}).`);
  }
}

function rupiah(angka) {
  return `Rp ${Number(angka || 0).toLocaleString("id-ID")}`;
}

function tanggalIndonesia(tanggal) {
  if (!tanggal) return "-";

  return new Date(tanggal).toLocaleDateString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export default function DetailDraftPage() {
  const { id } = useParams();
  const router = useRouter();

  const [draft, setDraft] = useState(null);
  const [loading, setLoading] = useState(true);
  const [proses, setProses] = useState(false);
  const [uangDiterima, setUangDiterima] = useState("");
  const [itemTerpilih, setItemTerpilih] = useState([]);
  const [error, setError] = useState("");
  const [pesan, setPesan] = useState("");

  const daftarItem = Array.isArray(draft?.items) ? draft.items : [];

  const totalPembayaran = useMemo(() => {
    return daftarItem
      .filter((item) => itemTerpilih.includes(String(item.id)))
      .reduce(
        (total, item) =>
          total + Number(item.harga || 0) * Number(item.jumlah || 0),
        0
      );
  }, [daftarItem, itemTerpilih]);

  const semuaTerpilih =
    daftarItem.length > 0 &&
    daftarItem.every((item) =>
      itemTerpilih.includes(String(item.id))
    );

  const nominalDiterima =
    uangDiterima === "" ? 0 : Number(uangDiterima);

  const kembalian =
    nominalDiterima >= totalPembayaran
      ? nominalDiterima - totalPembayaran
      : 0;

  const uangKurang =
    uangDiterima !== "" && nominalDiterima < totalPembayaran;

  const ambilDetail = useCallback(async () => {
    try {
      setError("");

      const response = await fetch(`/api/draft/${id}`, {
        cache: "no-store",
      });

      const hasil = await bacaResponse(response);

      if (!response.ok || hasil.success === false || !hasil.data) {
        throw new Error(
          hasil.message || "Gagal mengambil detail Draft."
        );
      }

      const data = hasil.data;
      const items = Array.isArray(data.items) ? data.items : [];

      setDraft({ ...data, items });

      // Pertahankan pilihan yang item-nya masih tersedia.
      setItemTerpilih((sebelumnya) =>
        sebelumnya.filter((itemId) =>
          items.some((item) => String(item.id) === itemId)
        )
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) ambilDetail();
  }, [id, ambilDetail]);

  function toggleItem(itemId) {
    const idItem = String(itemId);

    setItemTerpilih((sebelumnya) =>
      sebelumnya.includes(idItem)
        ? sebelumnya.filter((item) => item !== idItem)
        : [...sebelumnya, idItem]
    );
  }

  function toggleSemua() {
    if (semuaTerpilih) {
      setItemTerpilih([]);
    } else {
      setItemTerpilih(daftarItem.map((item) => String(item.id)));
    }
  }

  async function ubahJumlah(item, jumlah) {
    if (jumlah < 1 || proses) return;

    try {
      setProses(true);
      setError("");
      setPesan("");

      const response = await fetch(`/api/draft/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemId: item.id,
          jumlah,
        }),
      });

      const hasil = await bacaResponse(response);

      if (!response.ok || hasil.success === false) {
        throw new Error(hasil.message || "Gagal mengubah jumlah.");
      }

      await ambilDetail();
    } catch (err) {
      setError(err.message);
    } finally {
      setProses(false);
    }
  }

  async function hapusProduk(item) {
    if (proses) return;

    const yakin = window.confirm(
      `Hapus ${item.namaProduk} dari Draft?`
    );

    if (!yakin) return;

    try {
      setProses(true);
      setError("");
      setPesan("");

      const response = await fetch(
        `/api/draft/${id}?itemId=${encodeURIComponent(item.id)}`,
        { method: "DELETE" }
      );

      const hasil = await bacaResponse(response);

      if (!response.ok || hasil.success === false) {
        throw new Error(hasil.message || "Gagal menghapus produk.");
      }

      setItemTerpilih((sebelumnya) =>
        sebelumnya.filter((itemId) => itemId !== String(item.id))
      );

      await ambilDetail();
      setPesan("Produk berhasil dihapus dari Draft.");
    } catch (err) {
      setError(err.message);
    } finally {
      setProses(false);
    }
  }

  async function selesaikanPembayaran() {
    if (!itemTerpilih.length || proses) return;

    const nominal = Number(uangDiterima);

    if (
      uangDiterima.trim() === "" ||
      !Number.isSafeInteger(nominal) ||
      nominal < 0
    ) {
      setError("Masukkan nominal uang yang diterima dengan benar.");
      return;
    }

    if (nominal < totalPembayaran) {
      setError("Nominal uang yang diterima belum mencukupi.");
      return;
    }

    const konfirmasi = window.confirm(
      `Konfirmasi pembayaran?\n\n` +
      `Total: ${rupiah(totalPembayaran)}\n` +
      `Uang diterima: ${rupiah(nominal)}\n` +
      `Kembalian: ${rupiah(nominal - totalPembayaran)}`
    );

    if (!konfirmasi) return;

    try {
      setProses(true);
      setError("");

      const response = await fetch("/api/penjualan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          draftId: id,
          itemIds: itemTerpilih,
          uangDiterima: nominal,
        }),
      });

      const result = await bacaResponse(response);

      if (!response.ok || result.success === false || !result.data) {
        throw new Error(result.message || "Pembayaran gagal.");
      }

      const nota = result.data;

      setPesan(
        `Pembayaran berhasil! Nomor nota: ${nota.nomorNota || "-"}`
      );

      window.alert(
        `Pembayaran berhasil!\n\n` +
        `Nomor Nota: ${nota.nomorNota || "-"}\n` +
        `Total: ${rupiah(nota.total)}\n` +
        `Uang diterima: ${rupiah(nota.uangDiterima)}\n` +
        `Kembalian: ${rupiah(nota.kembalian)}`
      );

      router.replace("/penjualan");
    } catch (err) {
      setError(err.message);
    } finally {
      setProses(false);
    }
  }

  if (loading) {
    return (
      <main className={styles.center}>
        Memuat detail Draft...
      </main>
    );
  }

  if (!draft) {
    return (
      <main className={styles.center}>
        <p>{error || "Draft tidak ditemukan."}</p>
        <button onClick={() => router.back()}>Kembali</button>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <button
          className={styles.backButton}
          onClick={() => router.back()}
          disabled={proses}
        >
          ←
        </button>

        <div className={styles.headerInfo}>
          <h1>Detail Draft</h1>
          <p>{draft.namaPembeli || "Pembeli tanpa nama"}</p>
        </div>

        <button
          className={styles.refreshButton}
          onClick={ambilDetail}
          disabled={proses}
        >
          ↻ Muat ulang
        </button>
      </header>

      {error && (
        <div className={styles.error}>
          <span>{error}</span>
          <button onClick={() => setError("")}>×</button>
        </div>
      )}

      {pesan && (
        <div className={styles.success}>
          <span>{pesan}</span>
          <button onClick={() => setPesan("")}>×</button>
        </div>
      )}

      <section className={styles.selectAll}>
        <span>Pilih produk yang akan dibuat Nota</span>

        <button
          onClick={toggleSemua}
          disabled={!daftarItem.length || proses}
        >
          <span className={styles.checkbox}>
            {semuaTerpilih ? "☑" : "□"}
          </span>
          {semuaTerpilih ? "Batal semua" : "Pilih semua"}
        </button>
      </section>

      <section className={styles.list}>
        {daftarItem.length > 0 ? (
          daftarItem.map((item) => {
            const terpilih = itemTerpilih.includes(String(item.id));

            return (
              <article className={styles.card} key={item.id}>
                <button
                  className={styles.itemCheckbox}
                  onClick={() => toggleItem(item.id)}
                  disabled={proses}
                  aria-label={terpilih ? "Batalkan pilihan" : "Pilih item"}
                >
                  {terpilih ? "☑" : "□"}
                </button>

                <div className={styles.itemContent}>
                  <div className={styles.date}>
                    ◷ {tanggalIndonesia(item.createdAt)}
                  </div>

                  <h2>{item.namaProduk}</h2>

                  {item.namaVarian && (
                    <p className={styles.variant}>
                      Varian: {item.namaVarian}
                    </p>
                  )}

                  <p className={styles.price}>
                    {rupiah(item.harga)} / produk
                  </p>

                  <strong className={styles.subtotal}>
                    Subtotal: {rupiah(Number(item.harga || 0) * Number(item.jumlah || 0))}
                  </strong>

                  <div className={styles.itemActions}>
                    <div className={styles.quantity}>
                      <button
                        onClick={() => ubahJumlah(item, Number(item.jumlah) - 1)}
                        disabled={proses || Number(item.jumlah) <= 1}
                        aria-label="Kurangi jumlah"
                      >
                        −
                      </button>

                      <strong>{item.jumlah}</strong>

                      <button
                        onClick={() => ubahJumlah(item, Number(item.jumlah) + 1)}
                        disabled={proses}
                        aria-label="Tambah jumlah"
                      >
                        +
                      </button>
                    </div>

                    <button
                      className={styles.deleteButton}
                      onClick={() => hapusProduk(item)}
                      disabled={proses}
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        ) : (
          <div className={styles.empty}>
            <h2>Draft kosong</h2>
            <p>Belum ada produk dalam Draft ini.</p>
          </div>
        )}
      </section>

      <section className={styles.payment}>
        <div className={styles.totalRow}>
          <span>Total Produk Dipilih ({itemTerpilih.length})</span>
          <strong>{rupiah(totalPembayaran)}</strong>
        </div>

        <label htmlFor="uangDiterima">Uang Diterima</label>
        <input
          id="uangDiterima"
          type="text"
          inputMode="numeric"
          placeholder="Masukkan nominal uang"
          value={uangDiterima}
          onChange={(e) =>
            setUangDiterima(e.target.value.replace(/[^0-9]/g, ""))
          }
          disabled={proses}
        />

        {uangKurang && (
          <p className={styles.moneyError}>
            Uang diterima masih kurang.
          </p>
        )}

        <div className={styles.changeRow}>
          <span>Kembalian</span>
          <strong>{rupiah(kembalian)}</strong>
        </div>

        <button
          className={styles.payButton}
          onClick={selesaikanPembayaran}
          disabled={!itemTerpilih.length || proses || !daftarItem.length}
        >
          {proses
            ? "Memproses pembayaran..."
            : `Buat Nota dari ${itemTerpilih.length} Produk`}
        </button>
      </section>
    </main>
  );
}
