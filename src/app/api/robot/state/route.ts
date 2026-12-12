import { NextResponse } from "next/server";
import { getRobotState } from "@/lib/db/queries";
import { handleRouteError } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await getRobotState());
  } catch (err) {
    return handleRouteError(err);
  }
}
