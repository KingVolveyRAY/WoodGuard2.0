import { NextRequest, NextResponse } from "next/server";
import { getSettings, updateSettings } from "@/lib/db/queries";
import { handleRouteError } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await getSettings());
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const updated = await updateSettings(body);
    return NextResponse.json(updated);
  } catch (err) {
    return handleRouteError(err);
  }
}
