import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { controlPump, getPumpStatus } from "@/lib/db/queries";
import { handleRouteError, jsonError } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

const pumpSchema = z.object({
  mode: z.enum(["auto", "manual"]).optional(),
  on: z.boolean().optional(),
});

export async function GET() {
  try {
    return NextResponse.json(await getPumpStatus());
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = pumpSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Payload pompa tidak valid", 400);
    }
    return NextResponse.json(await controlPump(parsed.data));
  } catch (err) {
    return handleRouteError(err);
  }
}
