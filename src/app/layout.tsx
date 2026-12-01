import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EstudioPro MIR — Apuntes Autosuficientes + Test Oposición",
  description:
    "Sube un PDF o pega apuntes y obtén un resumen de estudio completo sin lagunas más un examen tipo test nivel oposición de medicina (MIR).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
