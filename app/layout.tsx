import type { Metadata } from "next";
import Link from "next/link";
import { Instrument_Sans } from "next/font/google";
import { AuthProvider } from "@/components/AuthProvider";
import AuthStatus from "@/components/AuthStatus";
import ServiceWorker from "@/components/ServiceWorker";
import ThemeToggle from "@/components/ThemeToggle";
import "./globals.css";

const font = Instrument_Sans({ subsets: ["latin"] });
export const metadata: Metadata = { title: "Catatan Uang", description: "Expenditure tracker pribadi" };

const themeScript = `try{var t=localStorage.getItem("theme")||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.dataset.theme=t}catch(e){}`;
const showPreview = process.env.NODE_ENV === "development";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body className={`${font.className} antialiased`}>
        <AuthProvider>
          <div className="mx-auto max-w-6xl px-4 sm:px-8">
            <header className="grid gap-2 border-b border-line py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-4 sm:py-4">
              <nav aria-label="Navigasi utama" className={`grid ${showPreview ? "grid-cols-4" : "grid-cols-3"} gap-2 sm:flex`}>
                <Link href="/" className="flex min-h-11 items-center justify-center whitespace-nowrap rounded-xl border border-line px-2 py-2 text-xs font-semibold transition-colors hover:bg-fg hover:text-bg sm:px-4 sm:text-sm">Wallet</Link>
                <Link href="/chat" className="flex min-h-11 items-center justify-center whitespace-nowrap rounded-xl border border-line px-2 py-2 text-xs font-semibold transition-colors hover:bg-fg hover:text-bg sm:px-4 sm:text-sm">Chat</Link>
                <Link href="/dashboard" className="flex min-h-11 items-center justify-center whitespace-nowrap rounded-xl border border-line px-2 py-2 text-xs font-semibold transition-colors hover:bg-fg hover:text-bg sm:px-4 sm:text-sm">Dashboard</Link>
                {showPreview && <Link href="/preview" className="flex min-h-11 items-center justify-center whitespace-nowrap rounded-xl border border-line px-2 py-2 text-xs font-semibold transition-colors hover:bg-fg hover:text-bg sm:px-4 sm:text-sm">Pratinjau</Link>}
              </nav>
              <div className="flex min-h-11 items-center justify-end gap-2">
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
