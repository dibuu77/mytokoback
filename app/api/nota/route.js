
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

import {
  withCors,
  corsOptionsResponse,
} from "@/lib/cors";

// ==========================================
// HELPER: RESPONSE JSON + CORS
// ==========================================
function jsonResponse(request, data, options = {}) {
  return withCors(
    request,
    NextResponse.json(data, options)
  );
}

// ==========================================
// OPTIONS: CORS PREFLIGHT
// ==========================================
export async function OPTIONS(request) {
  return corsOptionsResponse(request);
}

// ==========================================
// GET: AMBIL NOTA PEMBELIAN
// ==========================================
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const produkId = searchParams.get("produkId");

    const data = await prisma.nota.findMany({
      where: produkId ? { produkId } : {},
      include: {
        produk: {
          select: {
            id: true,
            nama: true,
            fotoUrl: true,
          },
        },
        varian: {
          select: {
            id: true,
            nama: true,
            stok: true,
          },
        },
      },
      orderBy: {
        tanggal: "desc",
      },
    });

    return jsonResponse(request, {
      success: true,
      data,
    });
  } catch (error) {
    console.error("GET Nota:", error);

    return jsonResponse(
      request,
      {
        success: false,
        message: "Gagal mengambil data nota",
      },
      { status: 500 }
    );
  }
}

// ==========================================
// POST: TAMBAH NOTA DAN STOK PEMBELIAN
// ==========================================
export async function POST(request) {
  try {
    const body = await request.json();

    const {
      produkId,
      varianId,
      buyyer,
      jumlahbeli,
      tanggal,
      fotonota,
    } = body;

    // Validasi data wajib
    if (
      !produkId ||
      !buyyer?.trim() ||
      jumlahbeli === undefined ||
      jumlahbeli === null ||
      !tanggal
    ) {
      return jsonResponse(
        request,
        {
          success: false,
          message: "Lengkapi semua data wajib",
        },
        { status: 400 }
      );
    }

    const jumlah = Number(jumlahbeli);
    const tanggalNota = new Date(tanggal);
    const idVarian = varianId?.trim() || null;

    // Validasi jumlah pembelian
    if (!Number.isSafeInteger(jumlah) || jumlah < 1) {
      return jsonResponse(
        request,
        {
          success: false,
          message: "Jumlah pembelian minimal 1",
        },
        { status: 400 }
      );
    }

    // Validasi tanggal
    if (Number.isNaN(tanggalNota.getTime())) {
      return jsonResponse(
        request,
        {
          success: false,
          message: "Tanggal tidak valid",
        },
        { status: 400 }
      );
    }

    // Transaksi database
    const hasil = await prisma.$transaction(async (tx) => {
      const produk = await tx.produk.findUnique({
        where: { id: produkId },
        select: { id: true },
      });

      if (!produk) {
        throw new Error("PRODUK_NOT_FOUND");
      }

      let stokTerbaru;

      // Pembelian produk dengan varian
      if (idVarian) {
        const varian = await tx.varianProduk.findFirst({
          where: {
            id: idVarian,
            produkId,
          },
        });

        if (!varian) {
          throw new Error("VARIAN_NOT_FOUND");
        }

        const updated = await tx.varianProduk.update({
          where: { id: idVarian },
          data: {
            stok: { increment: jumlah },
          },
          select: { stok: true },
        });

        stokTerbaru = updated.stok;
      } else {
        // Pembelian produk tanpa varian
        const updated = await tx.produk.update({
          where: { id: produkId },
          data: {
            stok: { increment: jumlah },
          },
          select: { stok: true },
        });

        stokTerbaru = updated.stok;
      }

      // Simpan catatan pembelian
      const notaBaru = await tx.nota.create({
        data: {
          produkId,
          varianId: idVarian,
          buyyer: buyyer.trim(),
          jumlahbeli: jumlah,
          tanggal: tanggalNota,
          fotonota: fotonota?.trim() || null,
        },
        include: {
          produk: {
            select: {
              id: true,
              nama: true,
            },
          },
          varian: {
            select: {
              id: true,
              nama: true,
            },
          },
        },
      });

      return {
        nota: notaBaru,
        stokTerbaru,
      };
    });

    return jsonResponse(
      request,
      {
        success: true,
        message: "Nota berhasil ditambahkan dan stok diperbarui",
        data: hasil.nota,
        stokTerbaru: hasil.stokTerbaru,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST Nota:", error);

    if (error.message === "PRODUK_NOT_FOUND") {
      return jsonResponse(
        request,
        {
          success: false,
          message: "Produk tidak ditemukan",
        },
        { status: 404 }
      );
    }

    if (error.message === "VARIAN_NOT_FOUND") {
      return jsonResponse(
        request,
        {
          success: false,
          message: "Varian tidak ditemukan pada produk tersebut",
        },
        { status: 404 }
      );
    }

    return jsonResponse(
      request,
      {
        success: false,
        message: "Gagal menambahkan nota pembelian",
      },
      { status: 500 }
    );
  }
}
