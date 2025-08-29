'use client';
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
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@/components/ui/sidebar';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutGrid },
  { href: '/ventas', label: 'Ventas', icon: DollarSign },
  { href: '/compras', label: 'Compras', icon: ShoppingCart },
  { href: '/compromisos', label: 'Compromisos', icon: CalendarCheck },
  { href: '/presupuesto', label: 'Presupuesto', icon: PiggyBank },
  { href: '/configuracion', label: 'Configuración', icon: Settings },
];

export default function Nav() {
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
