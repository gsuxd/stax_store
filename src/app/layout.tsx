import type { Metadata } from "next";
import { Manrope, Space_Grotesk } from "next/font/google";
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
    default: 'StaxShop — Tu tienda en línea',
    template: '%s — StaxShop',
  },
  description: 'Descubre los mejores productos en StaxShop. Compra fácil y rápido con asesoría personalizada por WhatsApp.',
  openGraph: {
    title: 'StaxShop — Tu tienda en línea',
    description: 'Descubre los mejores productos en StaxShop. Compra fácil y rápido con asesoría personalizada por WhatsApp.',
    type: 'website',
    siteName: 'StaxShop',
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
          href="https://cdn.jsdelivr.net/npm/remixicon@4.3.0/fonts/remixicon.css"
        />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
