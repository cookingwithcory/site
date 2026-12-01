import type { Metadata } from "next";
import { Geist, Oswald } from "next/font/google";
import Link from "next/link";
import { Analytics } from "@vercel/analytics/next";
import { AdminLink } from "@/components/AdminLink";
import { SignInOut } from "@/components/SignInOut";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const oswald = Oswald({
  variable: "--font-oswald",
  subsets: ["latin"],
});

// Vercel sets this to the production domain, so link previews get full addresses.
const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Cooking With Cory",
  description: "Cory's recipes and cooking videos",
  openGraph: {
    type: "website",
    siteName: "Cooking With Cory",
    title: "Cooking With Cory",
    description: "Cory's recipes and cooking videos",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${oswald.variable} antialiased`}>
      <body className="flex min-h-screen flex-col bg-white font-sans text-navy">
        <header className="border-b-4 border-silver bg-navy text-white print:hidden">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-5">
            <Link href="/" className="font-display text-3xl font-bold uppercase tracking-wider sm:text-4xl">
              Cooking With Cory
            </Link>
            <form action="/search" role="search" className="ml-auto flex min-w-48 flex-1 gap-2 sm:max-w-sm">
              <input
                name="q"
                type="search"
                aria-label="Search recipes"
                placeholder="Search recipes"
                className="w-full rounded-lg bg-white px-3 py-2 text-lg text-navy focus:outline-2 focus:outline-silver"
              />
              <button className="rounded-lg border border-silver px-4 py-2 font-semibold hover:bg-white hover:text-navy">
                Search
              </button>
            </form>
            <AdminLink href="/admin">Add recipe</AdminLink>
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 print:max-w-none print:p-0">{children}</main>
        <footer className="border-t border-silver print:hidden">
          <div className="mx-auto flex max-w-5xl justify-between px-4 py-6 text-sm text-navy/70">
            <span>Cooking With Cory</span>
            <div className="flex items-center gap-6">
              <a
                href="https://www.instagram.com/coryunhski/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 hover:text-navy hover:underline"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                </svg>
                <span>
                  <span className="sr-only">Cory on Instagram, </span>@coryunhski
                </span>
              </a>
              <SignInOut />
            </div>
          </div>
        </footer>
        <Analytics />
      </body>
    </html>
  );
}
