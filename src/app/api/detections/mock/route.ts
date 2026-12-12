import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { setMockPest } from "@/lib/db/queries";
import { handleRouteError, jsonError } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

const mockSchema = z.object({
  detected: z.boolean(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = mockSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Payload wajib { detected: boolean }", 400);
    }
    const result = await setMockPest(parsed.data.detected);
    return NextResponse.json({ ok: true, detected: parsed.data.detected, ...result });
  } catch (err) {
    return handleRouteError(err);
  }
}
