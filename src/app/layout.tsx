import type { Metadata, Viewport } from "next";
import {
  Bricolage_Grotesque,
  JetBrains_Mono,
  Plus_Jakarta_Sans,
} from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import { SmoothScroll } from "@/components/layout/SmoothScroll";
import { AmbientBackdrop } from "@/components/layout/AmbientBackdrop";
import { AdaptiveNavbar } from "@/components/layout/AdaptiveNavbar";
import { Footer } from "@/components/layout/Footer";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "WoodGuard 2.0 | Patroli Tanaman Otomatis & Deteksi Hama",
  description:
    "Dashboard kendali real-time robot patroli WoodGuard: pemantauan suhu, kelembapan tanah, penyiraman otomatis berinterlock, dan deteksi hama berbasis kamera.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eef4f0" },
    { media: "(prefers-color-scheme: dark)", color: "#06100c" },
  ],
};

const themeInitScript = `
(function(){
  try {
    var saved = localStorage.getItem('woodguard-theme');
    var dark = saved === 'dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (dark) document.documentElement.classList.add('dark');
  } catch(e){}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${bricolage.variable} ${jakarta.variable} ${jetbrains.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="antialiased selection:bg-emerald-500/25 selection:text-emerald-950 dark:selection:text-emerald-100">
        <ThemeProvider>
          <SmoothScroll>
            <AmbientBackdrop />
            <div className="relative flex min-h-screen flex-col overflow-x-clip">
              <AdaptiveNavbar />
              <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-6 pb-12 sm:px-6 lg:px-8">
                {children}
              </main>
              <Footer />
            </div>
          </SmoothScroll>
        </ThemeProvider>
      </body>
    </html>
  );
}
