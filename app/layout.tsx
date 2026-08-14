import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "127.0.0.1:5173";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? (host.startsWith("127.0.0.1") || host.startsWith("localhost") ? "http" : "https");
  const metadataBase = new URL(`${protocol}://${host}`);

  return {
    metadataBase,
    title: "5秒Wikipedia｜記憶ゲーム",
    description: "Wikipediaを5秒だけ読んで、3つのクイズに挑戦する記憶ゲーム。",
    openGraph: {
      type: "website",
      locale: "ja_JP",
      title: "5秒Wikipedia",
      description: "5秒だけ、世界を読む。3つのクイズで記憶力に挑戦。",
      images: [{ url: "/og.png", width: 1536, height: 1024, alt: "5秒Wikipedia" }],
    },
    twitter: {
      card: "summary_large_image",
      title: "5秒Wikipedia",
      description: "5秒だけ、世界を読む。3つのクイズで記憶力に挑戦。",
      images: ["/og.png"],
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
