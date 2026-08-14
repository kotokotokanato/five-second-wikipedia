const LOCAL_ORIGINS = new Set([
  "http://127.0.0.1:5173",
  "http://localhost:5173",
  "https://five-second-wikipedia.knt0414knt.chatgpt.site",
]);

const MAX_BODY_BYTES = 16_384;

function allowedOrigins(): Set<string> {
  const configured = (Deno.env.get("ALLOWED_ORIGINS") ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  return new Set([...LOCAL_ORIGINS, ...configured]);
}

function corsHeaders(request: Request): HeadersInit {
  const origin = request.headers.get("origin");
  const allow = origin && allowedOrigins().has(origin) ? origin : LOCAL_ORIGINS.values().next().value;
  return {
    "access-control-allow-origin": allow ?? "http://127.0.0.1:5173",
    "access-control-allow-headers": "authorization, apikey, content-type, x-client-info",
    "access-control-allow-methods": "POST, OPTIONS",
    "access-control-max-age": "86400",
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    "vary": "Origin",
  };
}

export function preflight(request: Request): Response | null {
  const origin = request.headers.get("origin");
  if (origin && !allowedOrigins().has(origin)) {
    return new Response(JSON.stringify({ error: "ORIGIN_NOT_ALLOWED" }), {
      status: 403,
      headers: corsHeaders(request),
    });
  }
  return request.method === "OPTIONS"
    ? new Response(null, { status: 204, headers: corsHeaders(request) })
    : null;
}

export function json(request: Request, value: unknown, status = 200): Response {
  return new Response(JSON.stringify(value), { status, headers: corsHeaders(request) });
}

export function apiError(request: Request, error: unknown): Response {
  const message = error instanceof Error ? error.message : String(error);
  const safeCode = [
    "AUTH_REQUIRED",
    "INVALID_REQUEST",
    "INVALID_NICKNAME",
    "NICKNAME_REQUIRED",
    "RATE_LIMIT",
    "SESSION_NOT_FOUND",
    "SESSION_EXPIRED",
    "READING_TIME_NOT_FINISHED",
    "INVALID_QUESTION_ORDER",
    "INVALID_OPTION",
    "RESULT_NOT_FOUND",
  ].find((code) => message.includes(code)) ?? "SERVER_ERROR";
  const status = safeCode === "AUTH_REQUIRED" ? 401
    : safeCode === "RATE_LIMIT" ? 429
    : safeCode === "SERVER_ERROR" ? 500
    : 400;
  console.error("ranking-api", safeCode, message);
  return json(request, { error: safeCode }, status);
}

export async function body(request: Request): Promise<Record<string, unknown>> {
  if (request.method !== "POST") throw new Error("INVALID_REQUEST");
  const declaredLength = request.headers.get("content-length");
  if (declaredLength && (!/^\d+$/.test(declaredLength) || Number(declaredLength) > MAX_BODY_BYTES)) {
    throw new Error("INVALID_REQUEST");
  }
  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) throw new Error("INVALID_REQUEST");
  const value = (() => {
    try {
      return JSON.parse(raw) as unknown;
    } catch {
      return null;
    }
  })();
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("INVALID_REQUEST");
  return value as Record<string, unknown>;
}
