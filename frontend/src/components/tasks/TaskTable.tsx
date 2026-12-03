'use client';

import React from 'react';
import { Edit2, Trash2 } from 'lucide-react';
import { STATUS_META, TASK_STATUSES } from '@/core/config/constants';
import type { Task, TaskStatus } from '@/core/types/crm';
import { formatDateUz } from '@/core/utils/date';
import { TaskPriorityBadge } from '@/components/ui/StatusBadge';

interface TaskTableProps {
  tasks: Task[];
  canManage: boolean;
  onSelectTask: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (task: Task) => void;
  onStatusChange: (taskId: string, status: TaskStatus) => Promise<void>;
}

export function TaskTable({
  tasks,
  canManage,
  onSelectTask,
  onEditTask,
  onDeleteTask,
  onStatusChange,
}: TaskTableProps) {
  if (tasks.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        Topshiriqlar topilmadi.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[780px] text-left text-sm">
        <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
          <tr>
            <th className="px-4 py-3">Topshiriq</th>
            <th className="px-4 py-3">Mijoz</th>
            <th className="px-4 py-3">Mas’ul</th>
            <th className="px-4 py-3">Muhimlik</th>
            <th className="px-4 py-3">Holat</th>
            <th className="px-4 py-3">Muddat</th>
            {canManage && <th className="px-4 py-3 text-right">Amallar</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {tasks.map((task) => (
            <tr key={task.id} className="hover:bg-slate-50/70">
              <td className="px-4 py-3">
                <button
                  type="button"
                  onClick={() => onSelectTask(task)}
                  className="text-left font-semibold text-slate-900 hover:text-indigo-600"
                >
                  {task.title}
                </button>
                {task.is_overdue && (
                  <span className="ml-2 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                    Overdue
                  </span>
                )}
              </td>
              <td className="px-4 py-3 text-slate-600">{task.client.full_name}</td>
              <td className="px-4 py-3 text-slate-600">
                {task.assigned_to
                  ? `${task.assigned_to.first_name} ${task.assigned_to.last_name}`
                  : '—'}
              </td>
              <td className="px-4 py-3">
                <TaskPriorityBadge priority={task.priority} />
              </td>
              <td className="px-4 py-3">
                <select
                  value={task.status}
                  onChange={(e) =>
                    void onStatusChange(task.id, e.target.value as TaskStatus)
                  }
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 outline-none focus:border-indigo-500"
                >
                  {TASK_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {STATUS_META[s].label}
                    </option>
                  ))}
                </select>
              </td>
              <td className="px-4 py-3 text-slate-600">
                {formatDateUz(task.due_date)}
              </td>
              {canManage && (
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEditTask(task)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
                      title="Tahrirlash"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(task)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                      title="O'chirish"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
