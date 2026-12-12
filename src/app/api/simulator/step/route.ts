import { NextResponse } from "next/server";
import { advanceSimulatorStep } from "@/lib/db/queries";
import { handleRouteError } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const res = await advanceSimulatorStep();
    return NextResponse.json(res);
  } catch (err) {
    return handleRouteError(err);
  }
}
