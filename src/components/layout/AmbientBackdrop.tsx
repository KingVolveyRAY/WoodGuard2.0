"use client";

export function AmbientBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {/* Slow-drifting Canopy Emerald Light Pool */}
      <div
        className="animate-float-slow absolute -top-28 -left-24 h-[460px] w-[460px] rounded-full opacity-35 blur-[110px] dark:opacity-28"
        style={{
          background:
            "radial-gradient(circle, rgba(16,185,129,0.58) 0%, rgba(5,150,105,0.12) 60%, transparent 78%)",
        }}
      />

      {/* Warm Teak Sunlight Pool */}
      <div
        className="animate-float-reverse absolute top-[22%] -right-28 h-[420px] w-[420px] rounded-full opacity-28 blur-[120px] dark:opacity-22"
        style={{
          background:
            "radial-gradient(circle, rgba(217,119,6,0.48) 0%, rgba(180,83,9,0.12) 55%, transparent 78%)",
        }}
      />

      {/* Lower Conservatory Canopy Glow */}
      <div
        className="animate-float-slow absolute -bottom-32 left-[28%] h-[380px] w-[520px] rounded-full opacity-25 blur-[125px] dark:opacity-20"
        style={{
          background:
            "radial-gradient(circle, rgba(52,211,153,0.42) 0%, rgba(6,95,70,0.08) 65%, transparent 80%)",
        }}
      />

      {/* Floating Botanical Light Motes */}
      <span className="animate-spore absolute top-[18%] left-[14%] h-2 w-2 rounded-full bg-emerald-400/50 blur-[1px]" />
      <span
        className="animate-spore absolute top-[44%] left-[78%] h-2.5 w-2.5 rounded-full bg-amber-400/45 blur-[1px]"
        style={{ animationDelay: "-3.5s" }}
      />
      <span
        className="animate-spore absolute top-[72%] left-[22%] h-1.5 w-1.5 rounded-full bg-emerald-300/60"
        style={{ animationDelay: "-6s" }}
      />
      <span
        className="animate-spore absolute top-[62%] left-[64%] h-2 w-2 rounded-full bg-amber-300/40 blur-[1px]"
        style={{ animationDelay: "-2s" }}
      />
    </div>
  );
}
