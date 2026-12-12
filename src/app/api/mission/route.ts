import { NextResponse } from "next/server";
import { getActiveMission } from "@/lib/db/queries";
import { handleRouteError } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await getActiveMission());
  } catch (err) {
    return handleRouteError(err);
  }
}
