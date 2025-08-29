
'use client';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutGrid,
  Settings,
  ShoppingCart,
  Wallet,
  CalendarCheck,
  PiggyBank,
  DollarSign,
} from 'lucide-react';

import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Toaster } from "@/components/ui/toaster";
import { cn } from '@/lib/utils';
import { Inter } from 'next/font/google';


const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutGrid },
  { href: '/ventas', label: 'Ventas', icon: DollarSign },
  { href: '/compras', label: 'Compras', icon: ShoppingCart },
  { href: '/compromisos', label: 'Compromisos', icon: CalendarCheck },
  { href: '/presupuesto', label: 'Presupuesto', icon: PiggyBank },
  { href: '/configuracion', label: 'Configuración', icon: Settings },
];

function Nav() {
  const pathname = usePathname();

  return (
    <nav>
      <SidebarMenu>
        {navItems.map((item) => (
          <SidebarMenuItem key={item.href}>
            <SidebarMenuButton
              asChild
              isActive={pathname.startsWith(item.href)}
            >
              <Link href={item.href}>
                <item.icon />
                <span>{item.label}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </nav>
  );
}

export default function RootLayout({ children }: { children: ReactNode }) {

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
          <SidebarProvider>
            <Sidebar side="left" variant="sidebar" collapsible="icon">
              <SidebarHeader className="flex items-center justify-between p-2">
                  <Button variant="ghost" className="h-11 w-11 p-0">
                      <Wallet className="h-7 w-7 text-primary" />
                  </Button>
              </SidebarHeader>
              <SidebarContent>
                <Nav />
              </SidebarContent>
            </Sidebar>
            <SidebarInset>
              <header className="flex h-14 items-center gap-4 border-b bg-card px-4 lg:h-[60px] lg:px-6">
                  <SidebarTrigger className="md:hidden" />
                  <div className="flex-1">
                      <h1 className="text-lg font-semibold md:text-2xl">
                          Gestión de Pagos
                      </h1>
                  </div>
              </header>
              <main className="flex-1 p-4 md:p-6">{children}</main>
            </SidebarInset>
          </SidebarProvider>
          <Toaster />
        </body>
    </html>
  );
}
