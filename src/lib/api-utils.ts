import { NextResponse } from "next/server";

export function jsonError(message: string, status = 400) {
  const errorMap: Record<number, string> = {
    400: "Bad Request",
    401: "Unauthorized",
    404: "Not Found",
    409: "Conflict",
    500: "Internal Server Error",
    503: "Service Unavailable",
  };
  return NextResponse.json(
    {
      statusCode: status,
      message,
      error: errorMap[status] ?? "Error",
    },
    { status }
  );
}

export function handleRouteError(err: unknown) {
  const typed = err as Error & { status?: number; code?: string };
  if (typed?.code === "23505") {
    return jsonError("Data dengan kode tersebut sudah terdaftar", 409);
  }
  const status = typed?.status ?? 500;
  const message = typed?.message || "Terjadi kesalahan pada server";
  return jsonError(message, status);
}
