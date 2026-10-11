import type { Metadata } from "next";
import { getSystemConfigAction } from "@/actions/system.action";
import { IBM_Plex_Mono, Manrope } from "next/font/google";
import "./globals.css";
import DraftNotification from "@/components/DraftNotification";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-ibm-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

import { Viewport } from "next";

export const viewport: Viewport = {
  themeColor: "#0f766e",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export async function generateMetadata(): Promise<Metadata> {
  let title = "Gampong Digital";
  let description = "Platform website desa modern untuk layanan warga, informasi publik, dan promosi potensi gampong.";

  try {
    const { data, success } = await getSystemConfigAction();

    if (success && data) {
      if (data['label']) title = data['label'];
      if (data['deskripsi']) description = data['deskripsi'];
    }
  } catch (error) {
    console.error("Gagal mengambil metadata dinamis:", error);
  }

  return {
    title,
    description,
    manifest: '/manifest.webmanifest',
    appleWebApp: {
      capable: true,
      statusBarStyle: 'default',
      title: title,
    },
    formatDetection: {
      telephone: false,
    },
    icons: {
      apple: '/icons/icon-192x192.png',
    }
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${manrope.variable} ${ibmPlexMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <DraftNotification />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').then(
                    function(registration) {
                      console.log('ServiceWorker registration successful');
                    },
                    function(err) {
                      console.log('ServiceWorker registration failed: ', err);
                    }
                  );
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
