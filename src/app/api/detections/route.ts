import { NextRequest, NextResponse } from "next/server";
import { getDetections } from "@/lib/db/queries";
import { handleRouteError } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const limit = Number(req.nextUrl.searchParams.get("limit") ?? 24);
    const offset = Number(req.nextUrl.searchParams.get("offset") ?? 0);
    const plant = req.nextUrl.searchParams.get("plant");
    return NextResponse.json(
      await getDetections({ limit, offset, plantCode: plant })
    );
  } catch (err) {
    return handleRouteError(err);
  }
}
