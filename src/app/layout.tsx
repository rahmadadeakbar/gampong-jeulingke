import type { Metadata } from "next";
import { getSystemConfigAction } from "@/actions/system.action";
import { IBM_Plex_Mono, Manrope } from "next/font/google";
import "./globals.css";
import DraftNotification from "@/components/DraftNotification";
import SyncNotification from "@/components/SyncNotification";
import OfflineConnectionNotifier from "@/components/OfflineConnectionNotifier";
import UpdateNotification from "@/components/UpdateNotification";
import SystemMetadataSync from "@/components/SystemMetadataSync";
import { APP_CACHE_VERSION, withCacheVersion } from "@/lib/version";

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
    manifest: withCacheVersion('/manifest.webmanifest'),
    appleWebApp: {
      capable: true,
      statusBarStyle: 'default',
      title: title,
    },
    formatDetection: {
      telephone: false,
    },
    icons: {
      apple: withCacheVersion('/icons/icon-192x192.png'),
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
      <head>
        <link rel="stylesheet" href="/offline-status.css" />
      </head>
      <body className="min-h-full flex flex-col">
        {children}
        <DraftNotification />
        <SyncNotification />
        <OfflineConnectionNotifier />
        <UpdateNotification />
        <SystemMetadataSync />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  var isDev = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
                  if (isDev) {
                    // Di environment development (localhost), unregister Service Worker agar tidak bentrok dengan hot-reload/Turbopack
                    navigator.serviceWorker.getRegistrations().then(function(registrations) {
                      for (var i = 0; i < registrations.length; i++) {
                        registrations[i].unregister();
                      }
                    }).catch(function() {});
                    return;
                  }

                  navigator.serviceWorker.register('/sw.js?v=${APP_CACHE_VERSION}').then(
                    function(registration) {
                      console.log('[PWA] ServiceWorker registration successful');
                      if (navigator.onLine && registration.update) {
                        registration.update().catch(function(err) {
                          console.debug('[PWA] ServiceWorker update check skipped:', err);
                        });
                      }
                    },
                    function(err) {
                      console.warn('[PWA] ServiceWorker registration failed: ', err);
                    }
                  ).catch(function(err) {
                    console.debug('[PWA] ServiceWorker error:', err);
                  });
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
