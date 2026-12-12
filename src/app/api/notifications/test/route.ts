import { NextResponse } from "next/server";
import { sendTelegramNotification } from "@/lib/db/queries";
import { handleRouteError } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const record = await sendTelegramNotification({
      type: "test",
      message: "✅ Pesan tes WoodGuard 2.0: koneksi notifikasi Telegram berfungsi normal.",
      force: true,
    });
    return NextResponse.json(record);
  } catch (err) {
    return handleRouteError(err);
  }
}
