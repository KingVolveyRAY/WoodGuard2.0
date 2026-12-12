import { NextResponse } from "next/server";
import { getOverview } from "@/lib/db/queries";
import { handleRouteError } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getOverview();
    return NextResponse.json(data);
  } catch (err) {
    return handleRouteError(err);
  }
}
