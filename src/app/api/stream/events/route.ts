import { NextRequest } from "next/server";
import { getActiveMission, getHealth, getOverview, getPlantsWithState } from "@/lib/db/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      const sendEvent = (event: string, data: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
          );
        } catch {
          closed = true;
        }
      };

      const pushSnapshot = async () => {
        if (closed) return;
        try {
          const [overview, health, mission, plants] = await Promise.all([
            getOverview(),
            getHealth(),
            getActiveMission(),
            getPlantsWithState(),
          ]);
          sendEvent("overview", overview);
          sendEvent("connection", {
            robot: health.robot,
            camera: health.camera,
          });
          sendEvent("mission", mission);
          sendEvent("plants", plants);
        } catch {
          // Keep stream alive and let client reconnect cleanly on error
        }
      };

      await pushSnapshot();

      // Stream live snapshots every 3 seconds + heartbeat ping every 15s (max 45s per serverless invocation)
      const startedAt = Date.now();
      const pollTimer = setInterval(() => {
        if (closed || Date.now() - startedAt > 45_000) {
          clearInterval(pollTimer);
          clearInterval(pingTimer);
          if (!closed) {
            closed = true;
            try {
              controller.close();
            } catch {
              // ignore already closed
            }
          }
          return;
        }
        void pushSnapshot();
      }, 3000);

      const pingTimer = setInterval(() => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(": ping\n\n"));
        } catch {
          closed = true;
        }
      }, 15_000);

      req.signal.addEventListener("abort", () => {
        closed = true;
        clearInterval(pollTimer);
        clearInterval(pingTimer);
        try {
          controller.close();
        } catch {
          // ignore
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
