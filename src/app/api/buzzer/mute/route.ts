import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { muteBuzzer } from "@/lib/db/queries";
import { handleRouteError, jsonError } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

const muteSchema = z.object({
  seconds: z.number().int().min(5).max(600).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const parsed = muteSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Durasi bisukan harus 5 hingga 600 detik", 400);
    }
    return NextResponse.json(await muteBuzzer(parsed.data.seconds));
  } catch (err) {
    return handleRouteError(err);
  }
}
