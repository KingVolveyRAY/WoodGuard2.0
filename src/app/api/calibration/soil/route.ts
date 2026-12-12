import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { calibrateSoil } from "@/lib/db/queries";
import { handleRouteError, jsonError } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

const calSchema = z.object({
  point: z.enum(["dry", "wet"]),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = calSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Parameter point harus 'dry' atau 'wet'", 400);
    }
    return NextResponse.json(await calibrateSoil(parsed.data.point));
  } catch (err) {
    return handleRouteError(err);
  }
}
