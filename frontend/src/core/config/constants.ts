import {
  CheckCircle2,
  Circle,
  Clock,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import type { TaskPriority, TaskStatus, UserRole } from '@/core/types/crm';

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') ||
  'http://localhost:8000/api/v1';

export const TASK_STATUSES: TaskStatus[] = [
  'New',
  'In Progress',
  'Completed',
  'Cancelled',
];

export const TASK_PRIORITIES: TaskPriority[] = [
  'Low',
  'Medium',
  'High',
  'Urgent',
];

export const USER_ROLES: UserRole[] = ['admin', 'manager', 'employee'];

export const STATUS_META: Record<
  TaskStatus,
  {
    label: string;
    color: string;
    badge: string;
    dot: string;
    icon: LucideIcon;
  }
> = {
  New: {
    label: 'Yangi',
    color: '#6366F1',
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    dot: 'bg-indigo-500',
    icon: Circle,
  },
  'In Progress': {
    label: 'Jarayonda',
    color: '#F59E0B',
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    dot: 'bg-amber-500',
    icon: Clock,
  },
  Completed: {
    label: 'Yakunlangan',
    color: '#10B981',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-500',
    icon: CheckCircle2,
  },
  Cancelled: {
    label: 'Bekor qilingan',
    color: '#64748B',
    badge: 'bg-slate-100 text-slate-600 border-slate-200',
    dot: 'bg-slate-400',
    icon: XCircle,
  },
};

export const PRIORITY_META: Record<
  TaskPriority,
  {
    label: string;
    color: string;
    badge: string;
  }
> = {
  Low: {
    label: 'Past',
    color: '#64748B',
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  Medium: {
    label: "O'rta",
    color: '#3B82F6',
    badge: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  High: {
    label: 'Yuqori',
    color: '#F97316',
    badge: 'bg-orange-50 text-orange-700 border-orange-200',
  },
  Urgent: {
    label: 'Shoshilinch',
    color: '#EF4444',
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
  },
};

export const ROLE_META: Record<UserRole, { label: string; badge: string }> = {
  admin: {
    label: 'Admin',
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  manager: {
    label: 'Menejer',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  employee: {
    label: 'Xodim',
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
  },
};
