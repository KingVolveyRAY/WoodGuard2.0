import { NextResponse } from "next/server";
import { resumeMission } from "@/lib/db/queries";
import { handleRouteError } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    return NextResponse.json(await resumeMission());
  } catch (err) {
    return handleRouteError(err);
  }
}
