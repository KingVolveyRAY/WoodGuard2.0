import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getRoute, updateRoute } from "@/lib/db/queries";
import { handleRouteError, jsonError } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

const routeSchema = z.object({
  plants: z.array(z.string().min(2).max(10)),
});

export async function GET() {
  try {
    return NextResponse.json({ plants: await getRoute() });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = routeSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Format rute harus berupa { plants: string[] }", 400);
    }
    const updated = await updateRoute(parsed.data.plants);
    return NextResponse.json({ plants: updated });
  } catch (err) {
    return handleRouteError(err);
  }
}
