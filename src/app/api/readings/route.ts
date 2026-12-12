import { NextRequest, NextResponse } from "next/server";
import { getReadingsRange } from "@/lib/db/queries";
import { handleRouteError } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const rangeParam = req.nextUrl.searchParams.get("range") || "1h";
    const range =
      rangeParam === "24h" || rangeParam === "7d" ? rangeParam : "1h";
    const format = req.nextUrl.searchParams.get("format");
    const readings = await getReadingsRange(range);

    if (format === "csv") {
      const header =
        "id,waktu_utc,tanaman,nav_state,suhu_c,kelembapan_udara_pct,soil_raw,soil_pct,soil_valid,pompa,buzzer\n";
      const lines = readings
        .map((r) =>
          [
            r.id,
            r.created_at,
            r.plant_code ?? "",
            r.nav_state,
            r.temp_c ?? "",
            r.air_humidity_pct ?? "",
            r.soil_raw,
            r.soil_pct,
            r.soil_valid ? "1" : "0",
            r.pump_on ? "1" : "0",
            r.buzzer_on ? "1" : "0",
          ].join(",")
        )
        .join("\n");
      return new NextResponse(header + lines, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="woodguard-readings-${range}.csv"`,
        },
      });
    }

    return NextResponse.json(readings);
  } catch (err) {
    return handleRouteError(err);
  }
}
