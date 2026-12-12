import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ingestTelemetry } from "@/lib/db/queries";
import { handleRouteError, jsonError } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

const telemetrySchema = z.object({
  device_id: z.string().min(1).max(64).optional(),
  nav_state: z.enum([
    "idle_home",
    "following",
    "at_station",
    "turning",
    "returning",
    "paused",
    "blocked",
    "lost_line",
    "error",
    "offline",
  ]),
  station_index: z.number().int().min(0).max(999),
  mission_id: z.number().int().nullable().optional(),
  ack_seq: z.number().int().min(0).optional(),
  moving: z.boolean(),
  temp_c: z.number().nullable(),
  air_humidity_pct: z.number().nullable(),
  soil_raw: z.number().int().min(0).max(4095),
  pump_on: z.boolean().default(false),
  buzzer_on: z.boolean().default(false),
  obstacle_cm: z.number().nullable().optional(),
  uptime_s: z.number().optional(),
  rssi: z.number().int().nullable().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const expectedKey = process.env.DEVICE_KEY || "woodguard-device-key-2026";
    const providedKey = req.headers.get("x-device-key");
    if (!providedKey || providedKey !== expectedKey) {
      return jsonError("Header X-Device-Key tidak valid", 401);
    }

    const body = await req.json();
    const parsed = telemetrySchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues.map((i) => i.message).join(", "), 400);
    }

    const result = await ingestTelemetry(parsed.data);
    return NextResponse.json(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
