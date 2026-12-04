
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

import {
  withCors,
  corsOptionsResponse,
} from "@/lib/cors";

// Helper response JSON + CORS
function jsonResponse(request, data, options = {}) {
  return withCors(
    request,
    NextResponse.json(data, options)
  );
}

// OPTIONS: CORS preflight
export async function OPTIONS(request) {
  return corsOptionsResponse(request);
}

// DELETE: Hapus nota
export async function DELETE(request, { params }) {
  try {
    const { id } = await params;

    await prisma.nota.delete({
      where: { id },
    });

    return jsonResponse(request, {
      success: true,
      message: "Nota berhasil dihapus",
    });
  } catch (error) {
    console.error("DELETE Nota:", error);

    if (error.code === "P2025") {
      return jsonResponse(
        request,
        {
          success: false,
          message: "Nota tidak ditemukan",
        },
        { status: 404 }
      );
    }

    return jsonResponse(
      request,
      {
        success: false,
        message: "Gagal menghapus nota",
      },
      { status: 500 }
    );
  }
}
