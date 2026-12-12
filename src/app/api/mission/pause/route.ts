import { NextResponse } from "next/server";
import { pauseMission } from "@/lib/db/queries";
import { handleRouteError } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    return NextResponse.json(await pauseMission());
  } catch (err) {
    return handleRouteError(err);
  }
}
