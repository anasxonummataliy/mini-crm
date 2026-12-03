'use client';

import React, { useState } from 'react';
import { Calendar, GripVertical } from 'lucide-react';
import { STATUS_META, TASK_STATUSES } from '@/core/config/constants';
import type { Task, TaskStatus } from '@/core/types/crm';
import { formatDateUz } from '@/core/utils/date';
import { TaskPriorityBadge } from '@/components/ui/StatusBadge';

interface TaskBoardProps {
  tasks: Task[];
  onSelectTask: (task: Task) => void;
  onStatusChange: (taskId: string, status: TaskStatus) => Promise<void>;
}

export function TaskBoard({
  tasks,
  onSelectTask,
  onStatusChange,
}: TaskBoardProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<TaskStatus | null>(null);

  const handleDragStart = (
    e: React.DragEvent<HTMLDivElement>,
    taskId: string,
  ) => {
    setDraggingId(taskId);
    e.dataTransfer.setData('text/plain', taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = () => {
    setDraggingId(null);
    setDragOverStatus(null);
  };

  const handleDragOver = (
    e: React.DragEvent<HTMLDivElement>,
    status: TaskStatus,
  ) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverStatus !== status) {
      setDragOverStatus(status);
    }
  };

  const handleDrop = async (
    e: React.DragEvent<HTMLDivElement>,
    targetStatus: TaskStatus,
  ) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain') || draggingId;
    setDraggingId(null);
    setDragOverStatus(null);

    if (!taskId) return;
    const droppedTask = tasks.find((t) => t.id === taskId);
    if (!droppedTask || droppedTask.status === targetStatus) return;

    await onStatusChange(taskId, targetStatus);
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      {TASK_STATUSES.map((status) => {
        const meta = STATUS_META[status];
        const columnTasks = tasks.filter((t) => t.status === status);
        const isDropTarget = dragOverStatus === status;

        return (
          <div
            key={status}
            onDragOver={(e) => handleDragOver(e, status)}
            onDragLeave={() =>
              setDragOverStatus((prev) => (prev === status ? null : prev))
            }
            onDrop={(e) => void handleDrop(e, status)}
            className={`flex min-h-[260px] flex-col rounded-2xl border p-3 transition ${
              isDropTarget
                ? 'border-indigo-400 bg-indigo-50/70 ring-2 ring-indigo-300'
                : 'border-slate-200 bg-slate-100/70'
            }`}
          >
            <div className="mb-3 flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className={`h-2.5 w-2.5 rounded-full ${meta.dot}`} />
                <h3 className="text-sm font-semibold text-slate-800">
                  {meta.label}
                </h3>
              </div>
              <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-600 shadow-xs">
                {columnTasks.length}
              </span>
            </div>

            <div className="flex-1 space-y-2.5">
              {columnTasks.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-white/50 p-4 text-center text-xs text-slate-400">
                  {isDropTarget ? 'Shu yerga tashlang' : 'Topshiriq yo‘q'}
                </div>
              ) : (
                columnTasks.map((task) => {
                  const isDragging = draggingId === task.id;
                  return (
                    <div
                      key={task.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, task.id)}
                      onDragEnd={handleDragEnd}
                      className={`animate-pop-in card-hover-lift cursor-grab rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs hover:border-indigo-300 hover:shadow-md active:cursor-grabbing ${
                        isDragging ? 'scale-[0.98] opacity-50' : ''
                      }`}
                    >
                      <div className="mb-2 flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <GripVertical className="h-3.5 w-3.5 text-slate-300" />
                          <TaskPriorityBadge priority={task.priority} />
                        </div>
                        {task.is_overdue && (
                          <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                            Muddati o‘tgan
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectTask(task)}
                        className="mb-1.5 block text-left text-sm font-semibold text-slate-900 hover:text-indigo-600"
                      >
                        {task.title}
                      </button>

                      <div className="mb-3 text-xs text-slate-500">
                        Mijoz: {task.client.full_name}
                      </div>

                      <div className="mb-3 flex items-center justify-between text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {formatDateUz(task.due_date)}
                        </span>
                        <span className="truncate font-medium text-slate-700">
                          {task.assigned_to
                            ? `${task.assigned_to.first_name} ${task.assigned_to.last_name}`
                            : 'Biriktirilmagan'}
                        </span>
                      </div>

                      <select
                        value={task.status}
                        onMouseDown={(e) => e.stopPropagation()}
                        onChange={(e) =>
                          void onStatusChange(task.id, e.target.value as TaskStatus)
                        }
                        aria-label="Holatni o'zgartirish"
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-indigo-500"
                      >
                        {TASK_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {STATUS_META[s].label}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
