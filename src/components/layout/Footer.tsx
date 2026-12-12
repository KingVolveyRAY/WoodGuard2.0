import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-[var(--border-glass)] px-4 py-8 sm:px-6">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 text-sm text-[var(--ink-secondary)] sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <img
            src="/brand/wogu-mascot.png"
            alt="Wogu WoodGuard"
            className="h-8 w-8 rounded-lg object-contain"
          />
          <div>
            <p className="font-display font-bold text-[var(--ink-primary)]">
              WoodGuard 2.0
            </p>
            <p className="text-xs text-[var(--ink-secondary)]">
              Sistem Patroli Tanaman IoT &amp; Deteksi Hama · Zona Waktu Asia/Jakarta (WIB)
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
          <Link href="/" className="hover:text-[var(--ink-primary)] transition-colors">
            Dashboard
          </Link>
          <Link href="/patroli" className="hover:text-[var(--ink-primary)] transition-colors">
            Riwayat Patroli
          </Link>
          <Link href="/hama" className="hover:text-[var(--ink-primary)] transition-colors">
            Galeri Hama
          </Link>
          <Link href="/pengaturan" className="hover:text-[var(--ink-primary)] transition-colors">
            Pengaturan &amp; Kalibrasi
          </Link>
        </div>
      </div>
    </footer>
  );
}
