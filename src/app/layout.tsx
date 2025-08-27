import type {Metadata} from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import { cn } from '@/lib/utils';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

export const metadata: Metadata = {
  title: 'Gestión de Pagos',
  description: 'Aplicación para la gestión de compras y proyección de pagos.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {

  const firebaseDefaults = (() => {
    // Studio/GCP suele exponer FIREBASE_CONFIG como JSON string
    let cfg: any = {};
    try {
      if (process.env.FIREBASE_CONFIG) {
        cfg = JSON.parse(process.env.FIREBASE_CONFIG);
      }
    } catch {}

    const projectId =
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
      cfg.projectId ||
      process.env.GCLOUD_PROJECT ||
      process.env.GOOGLE_CLOUD_PROJECT ||
      "";

    return {
      // Sólo seteamos lo que tengamos; con projectId alcanza para la mayoría de llamadas
      projectId,
      apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || cfg.apiKey || "",
      appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || cfg.appId || "",
      authDomain:
        process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || cfg.authDomain || "",
    };
  })();

  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
        <script
          id="__FIREBASE_DEFAULTS__"
          type="application/json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(firebaseDefaults),
          }}
        />
      </head>
      <body className={cn("min-h-screen bg-background font-body antialiased", inter.variable)}>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
