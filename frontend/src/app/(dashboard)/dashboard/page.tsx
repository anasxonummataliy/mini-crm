'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  CheckSquare,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { dashboardApi } from '@/core/api/dashboard.api';
import {
  PRIORITY_META,
  STATUS_META,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '@/core/config/constants';
import type { DashboardSummary, Task } from '@/core/types/crm';
import { formatDateUz } from '@/core/utils/date';
import {
  TaskPriorityBadge,
  TaskStatusBadge,
} from '@/components/ui/StatusBadge';

export default function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [recentTasks, setRecentTasks] = useState<Task[]>([]);
  const [overdueTasks, setOverdueTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [sumRes, tasksRes] = await Promise.all([
          dashboardApi.summary(),
          dashboardApi.tasks(),
        ]);
        if (!active) return;
        setSummary(sumRes);
        setRecentTasks(tasksRes.recent_tasks);
        setOverdueTasks(tasksRes.overdue_tasks);
      } catch {
        if (active) showToast("Dashboard ma'lumotlarini yuklashda xatolik", 'error');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [showToast]);

  if (loading || !summary) {
    return (
      <div className="py-12 text-center text-sm text-slate-500">
        Statistika yuklanmoqda...
      </div>
    );
  }

  const statusChartData = TASK_STATUSES.map((s) => ({
    name: STATUS_META[s].label,
    count: summary.tasks_by_status[s] ?? 0,
    color: STATUS_META[s].color,
  }));

  const priorityChartData = TASK_PRIORITIES.map((p) => ({
    name: PRIORITY_META[p].label,
    value: summary.tasks_by_priority[p] ?? 0,
    color: PRIORITY_META[p].color,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500">
            Xush kelibsiz, {user?.first_name} {user?.last_name}
          </p>
        </div>
        <Link
          href="/tasks"
          className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          Topshiriqlarga o‘tish
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-slate-500">
              Jami topshiriqlar
            </span>
            <CheckSquare className="h-5 w-5 text-indigo-600" />
          </div>
          <div className="text-3xl font-bold text-slate-900">
            {summary.tasks_total}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-slate-500">
              Muddati o‘tgan
            </span>
            <AlertTriangle className="h-5 w-5 text-rose-600" />
          </div>
          <div className="text-3xl font-bold text-rose-600">
            {summary.tasks_overdue}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-slate-500">
              Yakunlangan
            </span>
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          </div>
          <div className="text-3xl font-bold text-emerald-600">
            {summary.tasks_by_status.Completed ?? 0}
          </div>
        </div>

        {user?.role === 'admin' && summary.users ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-slate-500">
                Mijozlar / Xodimlar
              </span>
              <Users className="h-5 w-5 text-indigo-600" />
            </div>
            <div className="text-3xl font-bold text-slate-900">
              {summary.clients_count}{' '}
              <span className="text-base font-medium text-slate-400">
                / {summary.users.active} faol
              </span>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-slate-500">
                Mijozlar
              </span>
              <Briefcase className="h-5 w-5 text-indigo-600" />
            </div>
            <div className="text-3xl font-bold text-slate-900">
              {summary.clients_count}
            </div>
          </div>
        )}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="mb-4 text-base font-semibold text-slate-900">
            Topshiriqlar holat bo‘yicha
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                  {statusChartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="mb-4 text-base font-semibold text-slate-900">
            Muhimlik darajasi bo‘yicha
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={priorityChartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={85}
                  label
                >
                  {priorityChartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent & Overdue lists */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="mb-4 text-base font-semibold text-slate-900">
            Oxirgi topshiriqlar
          </h2>
          {recentTasks.length === 0 ? (
            <p className="text-sm text-slate-400">Topshiriqlar mavjud emas.</p>
          ) : (
            <div className="space-y-3">
              {recentTasks.map((t) => (
                <div
                  key={t.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3"
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      {t.title}
                    </div>
                    <div className="text-xs text-slate-500">
                      {t.client.full_name} • {formatDateUz(t.due_date)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <TaskPriorityBadge priority={t.priority} />
                    <TaskStatusBadge status={t.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-rose-200 bg-white p-5 shadow-xs">
          <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-rose-700">
            <AlertTriangle className="h-4 w-4" />
            Muddati o‘tgan topshiriqlar
          </h2>
          {overdueTasks.length === 0 ? (
            <p className="text-sm text-slate-400">
              Muddati o‘tgan topshiriqlar yo‘q.
            </p>
          ) : (
            <div className="space-y-3">
              {overdueTasks.map((t) => (
                <div
                  key={t.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-100 bg-rose-50/50 p-3"
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      {t.title}
                    </div>
                    <div className="text-xs text-rose-600">
                      Muddat: {formatDateUz(t.due_date)}
                    </div>
                  </div>
                  <TaskStatusBadge status={t.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
