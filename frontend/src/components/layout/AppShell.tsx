'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Briefcase,
  CheckSquare,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Sparkles,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { AiChatDrawer } from '@/components/ui/AiChatDrawer';
import { CommandPalette } from '@/components/ui/CommandPalette';
import {
  AI_ROBOT_SIZE,
  clampRobotPosition,
  FloatingAiRobot,
  type FloatingPosition,
} from '@/components/ui/FloatingAiRobot';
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
  {
    href: '/profile',
    label: 'Profil',
    icon: UserCircle,
    roles: ['admin', 'manager', 'employee'],
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('webtexno_sidebar_collapsed') === 'true';
  });
  const [commandOpen, setCommandOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [pendingAiPrompt, setPendingAiPrompt] = useState<string | null>(null);
  const [robotPos, setRobotPos] = useState<FloatingPosition | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('webtexno_ai_robot_pos');
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<FloatingPosition>;
        if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
          setRobotPos(clampRobotPosition(parsed.x, parsed.y));
        } else {
          setRobotPos(
            clampRobotPosition(
              window.innerWidth - AI_ROBOT_SIZE - 18,
              window.innerHeight - AI_ROBOT_SIZE - 18,
            ),
          );
        }
      } else {
        setRobotPos(
          clampRobotPosition(
            window.innerWidth - AI_ROBOT_SIZE - 18,
            window.innerHeight - AI_ROBOT_SIZE - 18,
          ),
        );
      }
    } catch {
      setRobotPos(
        clampRobotPosition(
          window.innerWidth - AI_ROBOT_SIZE - 18,
          window.innerHeight - AI_ROBOT_SIZE - 18,
        ),
      );
    }

    const onResize = () => {
      setRobotPos((prev) => (prev ? clampRobotPosition(prev.x, prev.y) : prev));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const handleRobotPosChange = useCallback(
    (nextPos: FloatingPosition, commitStorage = false) => {
      setRobotPos(nextPos);
      if (commitStorage) {
        try {
          localStorage.setItem('webtexno_ai_robot_pos', JSON.stringify(nextPos));
        } catch {
          // Ignore storage quota errors
        }
      }
    },
    [],
  );

  const toggleDesktopSidebar = () => {
    setDesktopCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('webtexno_sidebar_collapsed', String(next));
      return next;
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setAiOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setCommandOpen(false);
        setAiOpen(false);
        setMobileOpen(false);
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

  const renderSidebarContent = (collapsed = false) => (
    <div className="flex h-full flex-col justify-between bg-slate-900 p-4 text-white">
      <div>
        <div
          className={`mb-8 flex items-center transition-all duration-300 ${
            collapsed ? 'justify-center px-0' : 'justify-between px-2'
          }`}
        >
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 shadow-lg shadow-indigo-600/30">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div
              className={`overflow-hidden whitespace-nowrap transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                collapsed
                  ? 'max-w-0 -translate-x-2 opacity-0'
                  : 'max-w-[160px] translate-x-0 opacity-100'
              }`}
            >
              <div className="text-sm font-bold tracking-tight">WEBTEXNO</div>
              <div className="text-[11px] font-medium text-slate-400">
                Mini CRM Platforma
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="btn-press rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Menyuni yopish"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1.5">
          {visibleNav.map((item, idx) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                title={collapsed ? item.label : undefined}
                style={{ transitionDelay: mobileOpen ? `${idx * 35}ms` : '0ms' }}
                className={`btn-press flex items-center rounded-xl py-2.5 text-sm font-medium transition-all duration-200 ${
                  collapsed ? 'justify-center px-2' : 'gap-3 px-3.5'
                } ${
                  active
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span
                  className={`overflow-hidden whitespace-nowrap transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    collapsed
                      ? 'max-w-0 opacity-0'
                      : 'max-w-[160px] opacity-100'
                  }`}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-slate-800 pt-4">
        <div
          className={`overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            collapsed ? 'mb-0 max-h-0 opacity-0' : 'mb-3 max-h-32 opacity-100'
          }`}
        >
          <Link
            href="/profile"
            onClick={() => setMobileOpen(false)}
            className="block rounded-xl bg-slate-800/70 p-3 transition hover:bg-slate-800"
          >
            <div className="truncate text-sm font-semibold text-white">
              {user.first_name} {user.last_name}
            </div>
            <div className="mb-2 truncate text-xs text-slate-400">{user.email}</div>
            <RoleBadge role={user.role} />
          </Link>
        </div>
        <button
          type="button"
          onClick={() => void handleLogout()}
          title={collapsed ? 'Chiqish' : undefined}
          className="btn-press flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-rose-600/15 hover:text-rose-300"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span
            className={`overflow-hidden whitespace-nowrap transition-all duration-300 ${
              collapsed ? 'max-w-0 opacity-0' : 'max-w-[100px] opacity-100'
            }`}
          >
            Chiqish
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-dvh overflow-hidden bg-slate-50">
      {/* Desktop Sidebar with smooth open/close transition */}
      <aside
        className={`hidden h-full shrink-0 overflow-hidden transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] lg:block ${
          desktopCollapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        {renderSidebarContent(desktopCollapsed)}
      </aside>

      {/* Mobile Drawer — always mounted so both open & close animate smoothly */}
      <div
        aria-hidden={!mobileOpen}
        className={`fixed inset-0 z-50 flex transition-[visibility] duration-300 lg:hidden ${
          mobileOpen ? 'visible pointer-events-auto' : 'invisible pointer-events-none'
        }`}
      >
        <div
          onClick={() => setMobileOpen(false)}
          className={`fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300 ease-out ${
            mobileOpen ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <aside
          className={`relative z-10 w-64 shrink-0 transform-gpu transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
          }`}
        >
          {renderSidebarContent(false)}
        </aside>
      </div>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="z-30 flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-xl lg:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="btn-press rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="Menyuni ochish"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={toggleDesktopSidebar}
              className="btn-press hidden rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-indigo-300 hover:bg-slate-50 hover:text-indigo-600 lg:inline-flex"
              aria-label={desktopCollapsed ? 'Menyuni ochish' : 'Menyuni yopish'}
              title={desktopCollapsed ? 'Menyuni ochish' : 'Menyuni yopish'}
            >
              {desktopCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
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
            <Link
              href="/profile"
              className="hidden items-center gap-2 rounded-full py-1 pl-2 pr-1 transition hover:bg-slate-100 sm:inline-flex"
            >
              <span>
                {user.first_name} {user.last_name}
              </span>
              <RoleBadge role={user.role} />
            </Link>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto overscroll-none">
          <main className="mx-auto w-full max-w-7xl p-4 sm:p-6">
            {children}
          </main>
        </div>
      </div>

      <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} />
      <FloatingAiRobot
        pos={robotPos}
        chatOpen={aiOpen}
        onPosChange={handleRobotPosChange}
        onToggleChat={() => setAiOpen((prev) => !prev)}
        onQuickPrompt={(prompt) => {
          setPendingAiPrompt(prompt);
          setAiOpen(true);
        }}
      />
      <AiChatDrawer
        open={aiOpen}
        robotPos={robotPos}
        onRobotPosChange={handleRobotPosChange}
        onClose={() => setAiOpen(false)}
        pendingPrompt={pendingAiPrompt}
        onPendingPromptHandled={() => setPendingAiPrompt(null)}
      />
    </div>
  );
}
