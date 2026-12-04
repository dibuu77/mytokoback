
import { NextResponse } from "next/server";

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

// GET: Cek API laporan
export async function GET(request) {
  return jsonResponse(request, {
    success: true,
    message: "API laporan aktif",
  });
}
