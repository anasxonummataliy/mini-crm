'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Briefcase,
  CheckSquare,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { CommandPalette } from '@/components/ui/CommandPalette';
import { RoleBadge } from '@/components/ui/StatusBadge';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import type { UserRole } from '@/core/types/crm';

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  {
    href: '/dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    roles: ['admin', 'manager', 'employee'],
  },
  {
    href: '/clients',
    label: 'Mijozlar',
    icon: Briefcase,
    roles: ['admin', 'manager'],
  },
  {
    href: '/tasks',
    label: 'Topshiriqlar',
    icon: CheckSquare,
    roles: ['admin', 'manager', 'employee'],
  },
  {
    href: '/users',
    label: 'Xodimlar',
    icon: Users,
    roles: ['admin'],
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setCommandOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (!user) return null;

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user.role));

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-slate-900 p-4 text-white">
      <div>
        <div className="mb-8 flex items-center justify-between px-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 shadow-lg shadow-indigo-600/30">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight">WEBTEXNO</div>
              <div className="text-[11px] font-medium text-slate-400">
                Mini CRM Platforma
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Menyuni yopish"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`btn-press flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                  active
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-slate-800 pt-4">
        <div className="mb-3 rounded-xl bg-slate-800/70 p-3">
          <div className="truncate text-sm font-semibold text-white">
            {user.first_name} {user.last_name}
          </div>
          <div className="mb-2 truncate text-xs text-slate-400">{user.email}</div>
          <RoleBadge role={user.role} />
        </div>
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="btn-press flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-rose-600/15 hover:text-rose-300"
        >
          <LogOut className="h-4 w-4" />
          Chiqish
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden w-64 shrink-0 lg:block">
        {renderSidebarContent()}
      </aside>

      {mobileOpen && (
        <div className="animate-overlay-in fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 shrink-0">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-xl lg:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="Menyuni ochish"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-semibold text-slate-700 lg:hidden">
              Webtexno Mini CRM
            </span>
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="btn-press hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs text-slate-500 hover:border-indigo-300 hover:bg-white sm:inline-flex"
            >
              <Search className="h-3.5 w-3.5 text-indigo-500" />
              <span>Tezkor qidiruv...</span>
              <kbd className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 shadow-xs">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2.5 text-xs text-slate-500">
            <ThemeToggle />
            <span className="hidden sm:inline">
              {user.first_name} {user.last_name}
            </span>
            <RoleBadge role={user.role} />
          </div>
        </header>

        <main
          key={pathname}
          className="animate-view-in mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6"
        >
          {children}
        </main>
      </div>

      <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} />
    </div>
  );
}
