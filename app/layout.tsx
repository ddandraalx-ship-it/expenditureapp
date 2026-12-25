import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Instrument_Sans } from "next/font/google";
import { AuthProvider } from "@/components/AuthProvider";
import AuthStatus from "@/components/AuthStatus";
import ServiceWorker from "@/components/ServiceWorker";
import ThemeToggle from "@/components/ThemeToggle";
import "./globals.css";

const font = Instrument_Sans({ subsets: ["latin"] });
export const metadata: Metadata = {
  title: "Catatan Uang",
  description: "Catat dan atur uangmu dengan mudah.",
  icons: { icon: "/logo.svg" },
};

const themeScript = `try{var t=localStorage.getItem("theme")||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.dataset.theme=t}catch(e){}`;
const showPreview = process.env.NODE_ENV === "development";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body className={`${font.className} antialiased`}>
        <AuthProvider>
          <div className="mx-auto max-w-6xl px-4 sm:px-8">
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-3 sm:gap-4 sm:py-4">
              <Link href="/" className="flex min-h-11 items-center gap-2 font-semibold tracking-tight" aria-label="Catatan Uang, beranda">
                <Image src="/logo.svg" alt="" width={40} height={40} priority />
                <span>Catatan Uang</span>
              </Link>
              <nav aria-label="Navigasi utama" className={`order-3 grid w-full ${showPreview ? "grid-cols-4" : "grid-cols-3"} gap-2 sm:order-none sm:ml-auto sm:flex sm:w-auto`}>
                <Link href="/" className="flex min-h-11 items-center justify-center whitespace-nowrap rounded-xl border-2 border-line bg-surface px-2 py-2 text-xs font-semibold shadow-sm transition-colors hover:bg-fg hover:text-bg sm:px-4 sm:text-sm">Wallet</Link>
                <Link href="/chat" className="flex min-h-11 items-center justify-center whitespace-nowrap rounded-xl border-2 border-line bg-surface px-2 py-2 text-xs font-semibold shadow-sm transition-colors hover:bg-fg hover:text-bg sm:px-4 sm:text-sm">Chat</Link>
                <Link href="/dashboard" className="flex min-h-11 items-center justify-center whitespace-nowrap rounded-xl border-2 border-line bg-surface px-2 py-2 text-xs font-semibold shadow-sm transition-colors hover:bg-fg hover:text-bg sm:px-4 sm:text-sm">Dashboard</Link>
                {showPreview && <Link href="/preview" className="flex min-h-11 items-center justify-center whitespace-nowrap rounded-xl border-2 border-line bg-surface px-2 py-2 text-xs font-semibold shadow-sm transition-colors hover:bg-fg hover:text-bg sm:px-4 sm:text-sm">Pratinjau</Link>}
              </nav>
              <div className="flex min-h-11 items-center justify-end gap-2 sm:order-last">
                <AuthStatus />
                <ThemeToggle />
              </div>
            </header>
            <ServiceWorker />
            {children}
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}
