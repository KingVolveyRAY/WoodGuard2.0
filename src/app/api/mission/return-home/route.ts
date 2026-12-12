import { NextResponse } from "next/server";
import { returnMissionHome } from "@/lib/db/queries";
import { handleRouteError } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    return NextResponse.json(await returnMissionHome());
  } catch (err) {
    return handleRouteError(err);
  }
}
