
"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import styles from "./page.module.css";

const API_URL = "/api/produk";
const DRAFT_URL = "/api/draft";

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

function rupiah(value) {
  return `Rp ${Number(value || 0).toLocaleString("id-ID")}`;
}

export default function DetailProdukPage() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();

  const mode = searchParams.get("mode");
  const isAdmin = mode === "admin";

  const [produk, setProduk] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pesan, setPesan] = useState("");

  // Edit produk
  const [modalEditProduk, setModalEditProduk] = useState(false);
  const [editNama, setEditNama] = useState("");
  const [editDeskripsi, setEditDeskripsi] = useState("");
  const [editTempat, setEditTempat] = useState("");
  const [editHarga, setEditHarga] = useState("");
  const [editStok, setEditStok] = useState("");
  const [loadingProduk, setLoadingProduk] = useState(false);

  // Tambah/edit varian
  const [modalVarian, setModalVarian] = useState(false);
  const [editingVarianId, setEditingVarianId] = useState(null);
  const [namaVarian, setNamaVarian] = useState("");
  const [hargaVarian, setHargaVarian] = useState("");
  const [stokVarian, setStokVarian] = useState("0");
  const [fotoVarian, setFotoVarian] = useState(null);
  const [previewVarian, setPreviewVarian] = useState("");
  const [loadingVarian, setLoadingVarian] = useState(false);

  // Draft dan nota
  const [modalTambahDraft, setModalTambahDraft] = useState(false);
  const [modalBuatNota, setModalBuatNota] = useState(false);
  const [modalPilihPembeli, setModalPilihPembeli] = useState(false);
  const [modalPembeliBaru, setModalPembeliBaru] = useState(false);

  const [varianDipilih, setVarianDipilih] = useState(null);
  const [jumlahProduk, setJumlahProduk] = useState("1");
  const [namaPembeli, setNamaPembeli] = useState("");
  const [daftarDraft, setDaftarDraft] = useState([]);
  const [loadingDraft, setLoadingDraft] = useState(false);
  const [loadingTambah, setLoadingTambah] = useState(false);

  const varians = produk?.varians || [];

  const stokTersedia = varianDipilih
    ? Number(varianDipilih.stok || 0)
    : Number(produk?.stok || 0);

  const hargaAktif = Number(
    varianDipilih?.harga ?? produk?.harga ?? 0
  );

  const total = useMemo(() => {
    return hargaAktif * Number(jumlahProduk || 0);
  }, [hargaAktif, jumlahProduk]);

  async function getDetailProduk() {
    try {
      setError("");

      const response = await fetch(`${API_URL}/${id}`, {
        cache: "no-store",
      });

      const result = await bacaResponse(response);

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal mengambil detail produk");
      }

      setProduk(result.data);
    } catch (err) {
      setError(err.message);
      setProduk(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (id) getDetailProduk();
  }, [id]);

  function bukaEditProduk() {
    if (!isAdmin) return;

    setEditNama(produk.nama || "");
    setEditDeskripsi(produk.deskripsi || "");
    setEditTempat(produk.tempat || "");
    setEditHarga(String(produk.harga ?? ""));
    setEditStok(String(produk.stok ?? ""));
    setModalEditProduk(true);
  }

  async function simpanEditProduk(e) {
    e.preventDefault();

    if (!editNama.trim() || editHarga === "" || editStok === "") {
      setPesan("Lengkapi data produk.");
      return;
    }

    const harga = Number(editHarga);
    const stok = Number(editStok);

    if (!Number.isInteger(harga) || harga < 1) {
      setPesan("Harga harus bilangan bulat lebih dari 0.");
      return;
    }

    if (!Number.isInteger(stok) || stok < 0) {
      setPesan("Stok harus bilangan bulat minimal 0.");
      return;
    }

    try {
      setLoadingProduk(true);
      setPesan("");

      const response = await fetch(`${API_URL}/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: editNama.trim(),
          harga,
          stok,
          deskripsi: editDeskripsi.trim(),
          tempat: editTempat.trim(),
        }),
      });

      const result = await bacaResponse(response);

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal mengedit produk");
      }

      setModalEditProduk(false);
      setPesan("Produk berhasil diperbarui.");
      await getDetailProduk();
    } catch (err) {
      setPesan(err.message);
    } finally {
      setLoadingProduk(false);
    }
  }

  function bukaTambahVarian() {
    if (!isAdmin) return;

    setEditingVarianId(null);
    setNamaVarian("");
    setHargaVarian("");
    setStokVarian("0");
    setFotoVarian(null);
    setPreviewVarian("");
    setModalVarian(true);
  }

  function bukaEditVarian(varian) {
    if (!isAdmin) return;

    setEditingVarianId(varian.id);
    setNamaVarian(varian.nama || "");
    setHargaVarian(String(varian.harga ?? ""));
    setStokVarian(String(varian.stok ?? 0));
    setFotoVarian(null);
    setPreviewVarian(varian.fotoUrl || "");
    setModalVarian(true);
  }

  function pilihFoto(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setPesan("File harus berupa gambar.");
      return;
    }

    setFotoVarian(file);
    setPreviewVarian(URL.createObjectURL(file));
  }

  async function simpanVarian(e) {
    e.preventDefault();

    if (!namaVarian.trim() || hargaVarian === "" || stokVarian === "") {
      setPesan("Lengkapi nama, harga, dan stok varian.");
      return;
    }

    const harga = Number(hargaVarian);
    const stok = Number(stokVarian);

    if (!Number.isInteger(harga) || harga < 1) {
      setPesan("Harga harus bilangan bulat lebih dari 0.");
      return;
    }

    if (!Number.isInteger(stok) || stok < 0) {
      setPesan("Stok harus bilangan bulat minimal 0.");
      return;
    }

    if (!editingVarianId && !fotoVarian) {
      setPesan("Pilih foto varian terlebih dahulu.");
      return;
    }

    try {
      setLoadingVarian(true);
      setPesan("");

      const sedangEdit = Boolean(editingVarianId);
      const formData = new FormData();

      formData.append("nama", namaVarian.trim());
      formData.append("harga", String(harga));
      formData.append("stok", String(stok));

      if (fotoVarian) {
        formData.append("foto", fotoVarian);
      }

      const endpoint = sedangEdit
        ? `${API_URL}/${id}/varian/${editingVarianId}`
        : `${API_URL}/${id}`;

      const response = await fetch(endpoint, {
        method: sedangEdit ? "PATCH" : "POST",
        body: formData,
      });

      const result = await bacaResponse(response);

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal menyimpan varian");
      }

      setModalVarian(false);
      setPesan(
        sedangEdit
          ? "Varian berhasil diperbarui."
          : "Varian berhasil ditambahkan."
      );

      await getDetailProduk();
    } catch (err) {
      setPesan(err.message);
    } finally {
      setLoadingVarian(false);
    }
  }

  async function hapusVarian(varianId) {
    if (!isAdmin) return;

    const yakin = window.confirm("Yakin ingin menghapus varian ini?");
    if (!yakin) return;

    try {
      const response = await fetch(
        `${API_URL}/${id}/varian/${varianId}`,
        { method: "DELETE" }
      );

      const result = await bacaResponse(response);

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal menghapus varian");
      }

      setPesan("Varian berhasil dihapus.");
      await getDetailProduk();
    } catch (err) {
      setPesan(err.message);
    }
  }

  async function hapusProduk() {
    if (!isAdmin) return;

    const yakin = window.confirm("Yakin ingin menghapus produk ini?");
    if (!yakin) return;

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
      });

      const result = await bacaResponse(response);

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal menghapus produk");
      }

      router.push("/");
      router.refresh();
    } catch (err) {
      setPesan(err.message);
    }
  }

  function bukaModalTambahDraft() {
    setVarianDipilih(null);
    setJumlahProduk("1");
    setModalTambahDraft(true);
  }

  function bukaModalBuatNota() {
    setVarianDipilih(null);
    setJumlahProduk("1");
    setModalBuatNota(true);
  }

  function validasiJumlah() {
    const jumlah = Number(jumlahProduk);

    if (varians.length > 0 && !varianDipilih) {
      setPesan("Silakan pilih varian produk terlebih dahulu.");
      return null;
    }

    if (!Number.isInteger(jumlah) || jumlah < 1) {
      setPesan("Jumlah produk minimal 1.");
      return null;
    }

    if (jumlah > stokTersedia) {
      setPesan(`Stok tidak cukup. Stok tersedia: ${stokTersedia}`);
      return null;
    }

    return jumlah;
  }

  function lanjutKeNota() {
    const jumlah = validasiJumlah();
    if (!jumlah) return;

    const params = new URLSearchParams({
      produkId: String(id),
      namaProduk: produk.nama,
      varianId: varianDipilih?.id ? String(varianDipilih.id) : "",
      namaVarian: varianDipilih?.nama || "",
      jumlah: String(jumlah),
      harga: String(hargaAktif),
    });

    setModalBuatNota(false);
    router.push(`/nota?${params.toString()}`);
  }

  async function ambilDaftarDraft() {
    if (varians.length > 0 && !varianDipilih) {
      setPesan("Silakan pilih varian terlebih dahulu.");
      return;
    }

    try {
      setLoadingDraft(true);
      setPesan("");

      const response = await fetch(DRAFT_URL, {
        cache: "no-store",
      });

      const result = await bacaResponse(response);

      if (
        !response.ok ||
        (!Array.isArray(result) && !result.success)
      ) {
        throw new Error(result.message || "Gagal mengambil daftar pembeli");
      }

      const dataDraft = Array.isArray(result) ? result : result.data;

      setDaftarDraft(Array.isArray(dataDraft) ? dataDraft : []);
      setModalTambahDraft(false);
      setModalPilihPembeli(true);
    } catch (err) {
      setPesan(err.message);
    } finally {
      setLoadingDraft(false);
    }
  }

  async function tambahKeDraft(nama) {
    const jumlah = validasiJumlah();
    if (!jumlah) return;

    if (!nama.trim()) {
      setPesan("Nama pembeli harus diisi.");
      return;
    }

    try {
      setLoadingTambah(true);
      setPesan("");

      const response = await fetch(DRAFT_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          namaPembeli: nama.trim(),
          produkId: id,
          varianId: varianDipilih?.id || null,
          jumlah,
        }),
      });

      const result = await bacaResponse(response);

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Gagal menambahkan produk ke draft"
        );
      }

      setModalPilihPembeli(false);
      setModalPembeliBaru(false);
      setModalTambahDraft(false);
      setNamaPembeli("");

      router.push("/draft");
    } catch (err) {
      setPesan(err.message);
    } finally {
      setLoadingTambah(false);
    }
  }

  if (loading) {
    return <main className={styles.center}>Memuat detail produk...</main>;
  }

  if (!produk) {
    return (
      <main className={styles.center}>
        <p>{error || "Produk tidak ditemukan."}</p>
        <button onClick={() => router.back()}>Kembali</button>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <div className={styles.topbar}>
        <button className={styles.backButton} onClick={() => router.back()}>
          ← Kembali
        </button>
        <span className={styles.mode}>
          {isAdmin ? "Mode Admin" : "Mode Pengguna"}
        </span>
      </div>

      {pesan && (
        <div className={styles.notice}>
          <span>{pesan}</span>
          <button onClick={() => setPesan("")}>×</button>
        </div>
      )}

      <section className={styles.productLayout}>
        <div className={styles.mainImage}>
          {produk.fotoUrl ? (
            <img src={produk.fotoUrl} alt={produk.nama} />
          ) : (
            <div className={styles.noImage}>Tidak ada gambar</div>
          )}
        </div>

        <div className={styles.productInfo}>
          <p className={styles.eyebrow}>DETAIL PRODUK</p>
          <h1>{produk.nama}</h1>
          <p className={styles.price}>{rupiah(produk.harga)}</p>

          <div className={styles.infoGroup}>
            <span>Deskripsi</span>
            <p>{produk.deskripsi || "Tidak ada deskripsi"}</p>
          </div>

          <div className={styles.infoGrid}>
            <div>
              <span>Tempat</span>
              <strong>{produk.tempat || "-"}</strong>
            </div>
            <div>
              <span>Stok</span>
              <strong>{produk.stok ?? 0}</strong>
            </div>
          </div>

          {isAdmin && (
            <div className={styles.adminActions}>
              <button onClick={bukaEditProduk}>Edit Produk</button>
              <button onClick={bukaTambahVarian}>Tambah Varian</button>
              <button className={styles.danger} onClick={hapusProduk}>
                Hapus Produk
              </button>
            </div>
          )}
        </div>
      </section>

      <section className={styles.variantSection}>
        <div className={styles.sectionHeader}>
          <div>
            <p className={styles.eyebrow}>PILIHAN PRODUK</p>
            <h2>Varian Produk</h2>
          </div>
        </div>

        {varians.length > 0 ? (
          <div className={styles.variantGrid}>
            {varians.map((varian) => (
              <article className={styles.variantCard} key={varian.id}>
                {varian.fotoUrl ? (
                  <img src={varian.fotoUrl} alt={varian.nama} />
                ) : (
                  <div className={styles.variantNoImage}>Foto</div>
                )}

                <div className={styles.variantInfo}>
                  <h3>{varian.nama}</h3>
                  <strong>{rupiah(varian.harga)}</strong>
                  <span>Stok: {varian.stok ?? 0}</span>

                  {isAdmin && (
                    <div className={styles.variantActions}>
                      <button onClick={() => bukaEditVarian(varian)}>
                        Edit
                      </button>
                      <button
                        className={styles.danger}
                        onClick={() => hapusVarian(varian.id)}
                      >
                        Hapus
                      </button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className={styles.empty}>Belum ada varian produk.</p>
        )}
      </section>

      {!isAdmin && (
        <section className={styles.userActions}>
          <button onClick={bukaModalTambahDraft}>Tambah ke Draft</button>
          <button onClick={bukaModalBuatNota}>Buat Nota</button>
        </section>
      )}

      {/* MODAL EDIT PRODUK */}
      {modalEditProduk && isAdmin && (
        <div className={styles.overlay}>
          <form className={styles.modal} onSubmit={simpanEditProduk}>
            <h2>Edit Produk</h2>

            <label>Nama Produk</label>
            <input
              value={editNama}
              onChange={(e) => setEditNama(e.target.value)}
              required
            />

            <label>Deskripsi</label>
            <textarea
              value={editDeskripsi}
              onChange={(e) => setEditDeskripsi(e.target.value)}
            />

            <label>Tempat</label>
            <input
              value={editTempat}
              onChange={(e) => setEditTempat(e.target.value)}
            />

            <label>Harga</label>
            <input
              type="number"
              min="1"
              value={editHarga}
              onChange={(e) => setEditHarga(e.target.value)}
              required
            />

            <label>Stok</label>
            <input
              type="number"
              min="0"
              value={editStok}
              onChange={(e) => setEditStok(e.target.value)}
              required
            />

            <div className={styles.modalActions}>
              <button type="button" className={styles.secondary}
                onClick={() => setModalEditProduk(false)}>
                Batal
              </button>
              <button disabled={loadingProduk}>
                {loadingProduk ? "Menyimpan..." : "Simpan Perubahan"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL TAMBAH / EDIT VARIAN */}
      {modalVarian && isAdmin && (
        <div className={styles.overlay}>
          <form className={styles.modal} onSubmit={simpanVarian}>
            <h2>{editingVarianId ? "Edit Varian" : "Tambah Varian"}</h2>

            <label>Foto Varian</label>
            <input type="file" accept="image/*" onChange={pilihFoto} />

            {previewVarian && (
              <img className={styles.preview} src={previewVarian} alt="Preview varian" />
            )}

            <small>
              {editingVarianId
                ? "Foto baru opsional. Kosongkan jika tidak ingin mengganti."
                : "Foto wajib dipilih untuk varian baru."}
            </small>

            <label>Nama Varian</label>
            <input
              value={namaVarian}
              onChange={(e) => setNamaVarian(e.target.value)}
              required
            />

            <label>Harga Varian</label>
            <input
              type="number"
              min="1"
              value={hargaVarian}
              onChange={(e) => setHargaVarian(e.target.value)}
              required
            />

            <label>Stok Varian</label>
            <input
              type="number"
              min="0"
              value={stokVarian}
              onChange={(e) => setStokVarian(e.target.value)}
              required
            />

            <div className={styles.modalActions}>
              <button type="button" className={styles.secondary}
                onClick={() => setModalVarian(false)}>
                Batal
              </button>
              <button disabled={loadingVarian}>
                {loadingVarian ? "Menyimpan..." : "Simpan Varian"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL PILIH VARIAN DAN JUMLAH */}
      {(modalTambahDraft || modalBuatNota) && (
        <div className={styles.overlay}>
          <div className={styles.modal}>
            <h2>{modalBuatNota ? "Buat Nota" : "Tambah ke Draft"}</h2>
            <p>{produk.nama}</p>

            {varians.length > 0 && (
              <>
                <label>Pilih Varian</label>
                <div className={styles.variantChoices}>
                  {varians.map((varian) => (
                    <button
                      type="button"
                      key={varian.id}
                      className={
                        varianDipilih?.id === varian.id
                          ? styles.selectedVariant
                          : ""
                      }
                      onClick={() => setVarianDipilih(varian)}
                    >
                      <strong>{varian.nama}</strong>
                      <span>{rupiah(varian.harga)}</span>
                      <small>Stok: {varian.stok ?? 0}</small>
                    </button>
                  ))}
                </div>
              </>
            )}

            <label>Jumlah</label>
            <input
              type="number"
              min="1"
              value={jumlahProduk}
              onChange={(e) => setJumlahProduk(e.target.value)}
            />

            <div className={styles.summary}>
              <span>
                Stok tersedia:{" "}
                {varians.length > 0 && !varianDipilih
                  ? "Pilih varian terlebih dahulu"
                  : stokTersedia}
              </span>
              <span>Harga: {rupiah(hargaAktif)}</span>
              <strong>Subtotal: {rupiah(total)}</strong>
            </div>

            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.secondary}
                onClick={() => {
                  setModalTambahDraft(false);
                  setModalBuatNota(false);
                }}
              >
                Batal
              </button>

              {modalBuatNota ? (
                <button type="button" onClick={lanjutKeNota}>
                  Lanjut ke Pembayaran
                </button>
              ) : (
                <button
                  type="button"
                  onClick={ambilDaftarDraft}
                  disabled={
                    loadingDraft ||
                    (varians.length > 0 && !varianDipilih)
                  }
                >
                  {loadingDraft ? "Memuat..." : "Pilih Pembeli"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL PILIH PEMBELI */}
      {modalPilihPembeli && (
        <div className={styles.overlay}>
          <div className={styles.modal}>
            <h2>Pilih Pembeli</h2>

            <div className={styles.buyerList}>
              {daftarDraft.length > 0 ? (
                daftarDraft.map((draft) => (
                  <button
                    type="button"
                    key={draft.id}
                    disabled={loadingTambah}
                    onClick={() => tambahKeDraft(draft.namaPembeli || "")}
                  >
                    <strong>
                      {draft.namaPembeli || "Pembeli tanpa nama"}
                    </strong>
                    <span>{draft.items?.length || 0} jenis produk</span>
                  </button>
                ))
              ) : (
                <p>Belum ada pembeli dengan draft aktif.</p>
              )}
            </div>

            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.secondary}
                onClick={() => setModalPilihPembeli(false)}
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  setModalPilihPembeli(false);
                  setNamaPembeli("");
                  setModalPembeliBaru(true);
                }}
              >
                + Pembeli Baru
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PEMBELI BARU */}
      {modalPembeliBaru && (
        <div className={styles.overlay}>
          <form
            className={styles.modal}
            onSubmit={(e) => {
              e.preventDefault();
              tambahKeDraft(namaPembeli);
            }}
          >
            <h2>Tambah Pembeli Baru</h2>

            <label>Nama Pembeli</label>
            <input
              value={namaPembeli}
              onChange={(e) => setNamaPembeli(e.target.value)}
              placeholder="Masukkan nama pembeli"
              required
            />

            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.secondary}
                onClick={() => {
                  setModalPembeliBaru(false);
                  setModalPilihPembeli(true);
                }}
                disabled={loadingTambah}
              >
                Kembali
              </button>
              <button disabled={loadingTambah}>
                {loadingTambah ? "Menambahkan..." : "Buat Draft"}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
