import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Lyzr Enterprise Search",
  description: "AI-powered enterprise search across all your knowledge sources",
  icons: {
    icon: [
      {
        url: "https://benhamouglobalventures.com/wp-content/uploads/2024/12/18.-Lyzr-500px.png",
        type: "image/png",
      },
    ],
    shortcut: "https://benhamouglobalventures.com/wp-content/uploads/2024/12/18.-Lyzr-500px.png",
    apple: "https://benhamouglobalventures.com/wp-content/uploads/2024/12/18.-Lyzr-500px.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link href="https://api.fontshare.com/v2/css?f[]=switzer@1,2&display=swap" rel="stylesheet"></link>
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
