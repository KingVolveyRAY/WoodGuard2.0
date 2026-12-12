import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { deletePlant, getPlantByCode, updatePlant } from "@/lib/db/queries";
import { handleRouteError, jsonError } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

const patchPlantSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  location: z.string().max(120).nullable().optional(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const plant = await getPlantByCode(code);
    if (!plant) return jsonError("Tanaman tidak ditemukan", 404);
    return NextResponse.json(plant);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const body = await req.json();
    const parsed = patchPlantSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues.map((i) => i.message).join(", "), 400);
    }
    return NextResponse.json(await updatePlant(code, parsed.data));
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    await deletePlant(code);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleRouteError(err);
  }
}
