import type { Metadata } from "next";
import { Manrope, Space_Grotesk } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-body",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: 'Shop Stax — Tu tienda en línea',
    template: '%s — Shop Stax',
  },
  description: 'Descubre los mejores productos en Shop Stax. Compra fácil y rápido con asesoría personalizada por WhatsApp.',
  openGraph: {
    title: 'Shop Stax — Tu tienda en línea',
    description: 'Descubre los mejores productos en Shop Stax. Compra fácil y rápido con asesoría personalizada por WhatsApp.',
    type: 'website',
    siteName: 'Shop Stax',
    locale: 'es_VE',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${manrope.variable} ${spaceGrotesk.variable} h-full antialiased`}>
      <head>
        <link
          rel="stylesheet"
          href="/fonts/remixicon.css"
        />
        <link
          rel="icon"
          href="/favicon.png"
        />
      </head>
      <body className="min-h-full flex flex-col">
        <Suspense fallback={null}>{children}</Suspense>
      </body>
    </html>
  );
}
