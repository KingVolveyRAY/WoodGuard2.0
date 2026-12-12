import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <div className="wg-glass rounded-3xl p-8">
        <img
          src="/brand/wogu-mascot.png"
          alt="Maskot Wogu WoodGuard"
          className="mx-auto h-28 w-28 object-contain"
        />
        <h1 className="font-display mt-4 text-3xl font-extrabold text-[var(--ink-primary)]">
          Halaman Tidak Ditemukan
        </h1>
        <p className="mt-2 text-sm text-[var(--ink-secondary)]">
          Rute yang Anda buka tidak tersedia di dek kendali WoodGuard 2.0.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-[44px] items-center rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
        >
          Kembali ke Dashboard
        </Link>
      </div>
    </div>
  );
}
