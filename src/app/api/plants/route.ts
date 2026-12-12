import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createPlant, getPlantsWithState } from "@/lib/db/queries";
import { handleRouteError, jsonError } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

const createPlantSchema = z.object({
  code: z.string().regex(/^[pP]\d{2,3}$/, "Kode wajib format P01 hingga P999"),
  name: z.string().min(1).max(80).optional(),
  location: z.string().max(120).nullable().optional(),
  includeInRoute: z.boolean().optional(),
});

export async function GET() {
  try {
    return NextResponse.json(await getPlantsWithState());
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createPlantSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues.map((i) => i.message).join(", "), 400);
    }
    const created = await createPlant(parsed.data);
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
