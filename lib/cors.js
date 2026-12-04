// lib/cors.js

const normalizeOrigin = (value) =>
  value?.trim().replace(/\/+$/, "");

const allowedOrigins = [
  "http://localhost:8081",
  "http://127.0.0.1:8081",
  "http://localhost:19006",
  "https://mytokofront.vercel.app",
  ...(process.env.FRONTEND_URL || "").split(","),
]
  .map(normalizeOrigin)
  .filter(Boolean);

export function getCorsHeaders(request) {
  const origin = normalizeOrigin(request.headers.get("origin"));

  const headers = new Headers({
    "Access-Control-Allow-Methods":
      "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers":
      "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  });

  if (origin && allowedOrigins.includes(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Credentials", "true");
  }

  return headers;
}

export function corsOptionsResponse(request) {
  return new Response(null, {
    status: 204,
    headers: getCorsHeaders(request),
  });
}

export function withCors(request, response) {
  const corsHeaders = getCorsHeaders(request);

  for (const [key, value] of corsHeaders.entries()) {
    response.headers.set(key, value);
  }

  return response;
}