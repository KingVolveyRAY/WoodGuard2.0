import { NextRequest, NextResponse } from "next/server";
import { recordDetection } from "@/lib/db/queries";
import { handleRouteError, jsonError } from "@/lib/api-utils";
import type { DetectionBox } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return jsonError("File gambar wajib dikirim pada field 'file'", 400);
    }

    const arrayBuffer = await file.arrayBuffer();
    const base64Thumb =
      arrayBuffer.byteLength <= 220_000
        ? `data:${file.type || "image/jpeg"};base64,${Buffer.from(arrayBuffer).toString("base64")}`
        : null;

    const detectorUrl = process.env.DETECTOR_URL?.trim();

    if (detectorUrl) {
      const upstreamForm = new FormData();
      upstreamForm.append("file", new Blob([arrayBuffer], { type: file.type || "image/jpeg" }), "webcam.jpg");
      upstreamForm.append("pest_labels", "hama,bird,cat,dog,mouse,bug,person");

      const detRes = await fetch(detectorUrl, {
        method: "POST",
        body: upstreamForm,
        signal: AbortSignal.timeout(5000),
      }).catch(() => null);

      if (detRes && detRes.ok) {
        const result = (await detRes.json()) as {
          detected: boolean;
          label: string | null;
          confidence: number;
          boxes: DetectionBox[];
        };
        await recordDetection({
          detected: Boolean(result.detected),
          label: result.label ?? null,
          confidence: Number(result.confidence ?? 0),
          boxes: Array.isArray(result.boxes) ? result.boxes : [],
          imageData: base64Thumb,
          source: "yolo",
        });
        return NextResponse.json({
          success: true,
          source: "yolo",
          detected: Boolean(result.detected),
          label: result.label ?? null,
          confidence: Number(result.confidence ?? 0),
          boxes: Array.isArray(result.boxes) ? result.boxes : [],
        });
      }
    }

    // Fallback: Mode Mock/Simulasi saat layanan YOLOv8 eksternal tidak dihubungkan
    const simulate = formData.get("simulate_pest") === "true";
    const boxes: DetectionBox[] = simulate
      ? [{ label: "ulat_daun", confidence: 0.91, box: [140, 90, 420, 310] }]
      : [];

    await recordDetection({
      detected: simulate,
      label: simulate ? "ulat_daun" : null,
      confidence: simulate ? 0.91 : 0.05,
      boxes,
      imageData: simulate ? base64Thumb : null,
      source: "mock",
    });

    return NextResponse.json({
      success: true,
      source: "mock",
      detected: simulate,
      label: simulate ? "ulat_daun" : null,
      confidence: simulate ? 0.91 : 0.05,
      boxes,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
