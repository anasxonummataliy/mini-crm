'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Briefcase,
  CheckSquare,
  LayoutDashboard,
  Search,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { clientsApi } from '@/core/api/clients.api';
import { tasksApi } from '@/core/api/tasks.api';
import type { Client, Task } from '@/core/types/crm';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setTasks([]);
      setClients([]);
      return;
    }

    const q = query.trim();
    if (!q) {
      setTasks([]);
      setClients([]);
      return;
    }

    const timer = setTimeout(() => {
      setSearching(true);
      void (async () => {
        try {
          const canClients =
            user?.role === 'admin' || user?.role === 'manager';
          const [tasksRes, clientsRes] = await Promise.all([
            tasksApi.list({ search: q, page_size: 4 }),
            canClients
              ? clientsApi.list({ search: q, page_size: 4 })
              : Promise.resolve(null),
          ]);
          setTasks(tasksRes.results);
          setClients(clientsRes ? clientsRes.results : []);
        } catch {
          // Ignore transient search errors
        } finally {
          setSearching(false);
        }
      })();
    }, 220);

    return () => clearTimeout(timer);
  }, [open, query, user?.role]);

  if (!open) return null;

  const go = (href: string) => {
    onClose();
    router.push(href);
  };

  const quickNav = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, show: true },
    {
      href: '/clients',
      label: 'Mijozlar',
      icon: Briefcase,
      show: user?.role === 'admin' || user?.role === 'manager',
    },
    { href: '/tasks', label: 'Topshiriqlar (Kanban)', icon: CheckSquare, show: true },
    {
      href: '/users',
      label: 'Xodimlar',
      icon: Users,
      show: user?.role === 'admin',
    },
    { href: '/profile', label: 'Mening profilim', icon: UserCircle, show: true },
  ].filter((item) => item.show);

  return (
    <div
      className="animate-overlay-in fixed inset-0 z-50 flex items-start justify-center bg-slate-900/50 px-4 pt-20 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-dialog-in w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-slate-100 px-4 py-3">
          <Search className="h-4 w-4 text-indigo-500" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tezkor qidiruv: topshiriq, mijoz yoki sahifa..."
            className="flex-1 text-sm text-slate-900 outline-none placeholder:text-slate-400"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-3 space-y-4">
          <div>
            <div className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Tezkor o‘tish
            </div>
            <div className="space-y-1">
              {quickNav.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => go(item.href)}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 opacity-50" />
                  </button>
                );
              })}
            </div>
          </div>

          {query.trim() && (
            <div>
              <div className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {searching ? 'Qidirilmoqda...' : 'Natijalar'}
              </div>
              {tasks.length === 0 && clients.length === 0 && !searching ? (
                <p className="px-3 py-2 text-xs text-slate-400">
                  Mos natija topilmadi.
                </p>
              ) : (
                <div className="space-y-1">
                  {tasks.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => go('/tasks')}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs hover:bg-slate-50"
                    >
                      <span className="font-semibold text-slate-800">
                        Topshiriq: {t.title}
                      </span>
                      <span className="text-slate-400">{t.status}</span>
                    </button>
                  ))}
                  {clients.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => go('/clients')}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs hover:bg-slate-50"
                    >
                      <span className="font-semibold text-slate-800">
                        Mijoz: {c.full_name}
                      </span>
                      <span className="text-slate-400">{c.company_name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
