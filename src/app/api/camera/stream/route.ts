import { NextResponse } from "next/server";
import { getSettings } from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const settings = await getSettings();
    const camHost = process.env.CAM_HOST || settings.cam_host;
    const camPort = process.env.CAM_PORT || "81";
    const upstreamUrl = `http://${camHost}:${camPort}/stream`;

    const res = await fetch(upstreamUrl, {
      signal: AbortSignal.timeout(4000),
      cache: "no-store",
    }).catch(() => null);

    if (!res || !res.ok || !res.body) {
      return NextResponse.json(
        {
          statusCode: 503,
          message: "Kamera ESP32-CAM tidak dapat dijangkau dari server ini",
          error: "Service Unavailable",
        },
        { status: 503 }
      );
    }

    return new Response(res.body, {
      headers: {
        "Content-Type":
          res.headers.get("content-type") || "multipart/x-mixed-replace; boundary=frame",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      {
        statusCode: 503,
        message: "Gagal membuka stream kamera",
        error: "Service Unavailable",
      },
      { status: 503 }
    );
  }
}
