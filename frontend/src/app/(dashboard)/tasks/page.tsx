'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Kanban, Plus, Search, Table as TableIcon } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { clientsApi } from '@/core/api/clients.api';
import { ApiError } from '@/core/api/httpClient';
import { tasksApi, type TaskWritePayload } from '@/core/api/tasks.api';
import { usersApi } from '@/core/api/users.api';
import {
  PRIORITY_META,
  STATUS_META,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '@/core/config/constants';
import type {
  Client,
  Task,
  TaskPriority,
  TaskStatus,
  UserBrief,
} from '@/core/types/crm';
import { TaskBoard } from '@/components/tasks/TaskBoard';
import { TaskDetailDrawer } from '@/components/tasks/TaskDetailDrawer';
import { TaskFormModal } from '@/components/tasks/TaskFormModal';
import { TaskTable } from '@/components/tasks/TaskTable';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { Pagination } from '@/components/ui/Pagination';

const TASKS_STATE_KEY = 'webtexno_tasks_ui_state';

interface StoredTasksState {
  viewMode?: 'board' | 'table';
  page?: number;
  search?: string;
  statusFilter?: TaskStatus | '';
  priorityFilter?: TaskPriority | '';
  overdueOnly?: boolean;
}

function readStoredTasksState(): StoredTasksState {
  if (typeof window === 'undefined') return {};
  try {
    const raw = sessionStorage.getItem(TASKS_STATE_KEY);
    return raw ? (JSON.parse(raw) as StoredTasksState) : {};
  } catch {
    return {};
  }
}

export default function TasksPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const canManage = user?.role === 'admin' || user?.role === 'manager';

  const initial = readStoredTasksState();
  const [viewMode, setViewMode] = useState<'board' | 'table'>(
    initial.viewMode ?? 'board',
  );
  const [tasks, setTasks] = useState<Task[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(initial.page ?? 1);
  const [search, setSearch] = useState(initial.search ?? '');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | ''>(
    initial.statusFilter ?? '',
  );
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | ''>(
    initial.priorityFilter ?? '',
  );
  const [overdueOnly, setOverdueOnly] = useState(initial.overdueOnly ?? false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      sessionStorage.setItem(
        TASKS_STATE_KEY,
        JSON.stringify({
          viewMode,
          page,
          search,
          statusFilter,
          priorityFilter,
          overdueOnly,
        }),
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [viewMode, page, search, statusFilter, priorityFilter, overdueOnly]);

  const [clients, setClients] = useState<Client[]>([]);
  const [assignees, setAssignees] = useState<UserBrief[]>([]);

  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await tasksApi.list({
        page: viewMode === 'board' ? 1 : page,
        page_size: viewMode === 'board' ? 100 : 10,
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        priority: priorityFilter || undefined,
        overdue: overdueOnly ? true : undefined,
      });
      setTasks(res.results);
      setTotalCount(res.count);
    } catch {
      showToast('Topshiriqlarni yuklashda xatolik', 'error');
    } finally {
      setLoading(false);
    }
  }, [viewMode, page, search, statusFilter, priorityFilter, overdueOnly, showToast]);

  useEffect(() => {
    void loadTasks();
  }, [loadTasks]);

  useEffect(() => {
    if (!canManage) return;
    void (async () => {
      try {
        const [clientsRes, assigneesRes] = await Promise.all([
          clientsApi.list({ page_size: 100 }),
          usersApi.listAssignees(),
        ]);
        setClients(clientsRes.results);
        setAssignees(assigneesRes);
      } catch {
        // Handled when opening modal if needed
      }
    })();
  }, [canManage]);

  const handleSaveTask = async (payload: TaskWritePayload) => {
    try {
      if (editingTask) {
        await tasksApi.update(editingTask.id, payload);
        showToast('Topshiriq yangilandi');
      } else {
        await tasksApi.create(payload);
        showToast('Yangi topshiriq yaratildi');
      }
      setFormOpen(false);
      setEditingTask(null);
      await loadTasks();
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : 'Saqlashda xatolik',
        'error',
      );
    }
  };

  const handleStatusChange = async (taskId: string, nextStatus: TaskStatus) => {
    try {
      const updated = await tasksApi.updateStatus(taskId, nextStatus);
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)));
      if (selectedTask?.id === taskId) {
        setSelectedTask(updated);
      }
      showToast('Holat yangilandi');
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : 'Holatni yangilashda xatolik',
        'error',
      );
    }
  };

  const handleDeleteTask = async () => {
    if (!deletingTask) return;
    try {
      await tasksApi.remove(deletingTask.id);
      showToast("Topshiriq o'chirildi");
      setDeletingTask(null);
      await loadTasks();
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : "O'chirishda xatolik",
        'error',
      );
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Topshiriqlar</h1>
          <p className="text-sm text-slate-500">
            Kanban taxtasi va jadval ko‘rinishi
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                viewMode === 'board'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Kanban className="h-4 w-4" />
              Kanban
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                viewMode === 'table'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <TableIcon className="h-4 w-4" />
              Jadval
            </button>
          </div>

          {canManage && (
            <button
              type="button"
              onClick={() => {
                setEditingTask(null);
                setFormOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Yangi topshiriq
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Topshiriq nomi yoki tavsifi..."
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setPage(1);
            setStatusFilter(e.target.value as TaskStatus | '');
          }}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
        >
          <option value="">Barcha holatlar</option>
          {TASK_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_META[s].label}
            </option>
          ))}
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => {
            setPage(1);
            setPriorityFilter(e.target.value as TaskPriority | '');
          }}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
        >
          <option value="">Barcha muhimliklar</option>
          {TASK_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {PRIORITY_META[p].label}
            </option>
          ))}
        </select>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700">
          <input
            type="checkbox"
            checked={overdueOnly}
            onChange={(e) => {
              setPage(1);
              setOverdueOnly(e.target.checked);
            }}
            className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          Faqat muddati o‘tgan
        </label>
      </div>

      {/* Content */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-400">
          Yuklanmoqda...
        </div>
      ) : viewMode === 'board' ? (
        <TaskBoard
          tasks={tasks}
          onSelectTask={setSelectedTask}
          onStatusChange={handleStatusChange}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <TaskTable
            tasks={tasks}
            canManage={canManage}
            onSelectTask={setSelectedTask}
            onEditTask={(t) => {
              setEditingTask(t);
              setFormOpen(true);
            }}
            onDeleteTask={setDeletingTask}
            onStatusChange={handleStatusChange}
          />
          <Pagination
            page={page}
            pageSize={10}
            totalCount={totalCount}
            onPageChange={setPage}
          />
        </div>
      )}

      {formOpen && (
        <TaskFormModal
          initial={editingTask}
          clients={clients}
          assignees={assignees}
          onClose={() => {
            setFormOpen(false);
            setEditingTask(null);
          }}
          onSubmit={handleSaveTask}
        />
      )}

      {selectedTask && (
        <TaskDetailDrawer
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
          onStatusChange={handleStatusChange}
        />
      )}

      {deletingTask && (
        <ConfirmModal
          title="Topshiriqni o‘chirish"
          message={`"${deletingTask.title}" topshirig‘ini o‘chirishni tasdiqlaysizmi?`}
          confirmLabel="O'chirish"
          onCancel={() => setDeletingTask(null)}
          onConfirm={handleDeleteTask}
        />
      )}
    </div>
  );
}
