
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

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
// DETAIL DATA PENJUALAN
// ==========================================
const detailInclude = {
  detailItems: {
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
        },
      },
    },
  },
  sesiKasir: true,
};

// ==========================================
// GET: DETAIL PENJUALAN
// ==========================================
export async function GET(request, { params }) {
  try {
    const { id } = await params;

    if (!id) {
      return jsonResponse(
        request,
        {
          success: false,
          message: "ID penjualan tidak ditemukan",
        },
        { status: 400 }
      );
    }

    const penjualan = await prisma.pesanan.findUnique({
      where: { id },
      include: detailInclude,
    });

    if (!penjualan) {
      return jsonResponse(
        request,
        {
          success: false,
          message: "Data penjualan tidak ditemukan",
        },
        { status: 404 }
      );
    }

    return jsonResponse(request, {
      success: true,
      data: penjualan,
    });
  } catch (error) {
    console.error("GET DETAIL PENJUALAN ERROR:", error);

    return jsonResponse(
      request,
      {
        success: false,
        message: "Gagal mengambil detail penjualan",
      },
      { status: 500 }
    );
  }
}
