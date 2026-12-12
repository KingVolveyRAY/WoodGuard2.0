import { NextResponse } from "next/server";
import { startMission } from "@/lib/db/queries";
import { handleRouteError } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const mission = await startMission("manual");
    return NextResponse.json(mission);
  } catch (err) {
    return handleRouteError(err);
  }
}
