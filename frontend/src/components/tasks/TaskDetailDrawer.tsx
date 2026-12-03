'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, Edit2, MessageSquare, Send, Trash2, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { tasksApi } from '@/core/api/tasks.api';
import { STATUS_META, TASK_STATUSES } from '@/core/config/constants';
import type { Task, TaskComment, TaskStatus } from '@/core/types/crm';
import { formatDateTimeUz, formatDateUz } from '@/core/utils/date';
import { TaskPriorityBadge, TaskStatusBadge } from '@/components/ui/StatusBadge';

interface TaskDetailDrawerProps {
  task: Task;
  onClose: () => void;
  onStatusChange: (taskId: string, status: TaskStatus) => Promise<void>;
}

export function TaskDetailDrawer({
  task,
  onClose,
  onStatusChange,
}: TaskDetailDrawerProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [comments, setComments] = useState<TaskComment[]>([]);
  const [loadingComments, setLoadingComments] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');

  const loadComments = useCallback(async () => {
    setLoadingComments(true);
    try {
      const res = await tasksApi.listComments(task.id);
      setComments(res.results);
    } catch {
      showToast('Izohlarni yuklashda xatolik', 'error');
    } finally {
      setLoadingComments(false);
    }
  }, [task.id, showToast]);

  useEffect(() => {
    void loadComments();
  }, [loadComments]);

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      const created = await tasksApi.addComment(task.id, newComment.trim());
      setComments((prev) => [...prev, created]);
      setNewComment('');
    } catch {
      showToast("Izoh qo'shishda xatolik", 'error');
    }
  };

  const handleSaveEdit = async (commentId: string) => {
    if (!editingText.trim()) return;
    try {
      const updated = await tasksApi.updateComment(commentId, editingText.trim());
      setComments((prev) => prev.map((c) => (c.id === commentId ? updated : c)));
      setEditingId(null);
      showToast('Izoh yangilandi');
    } catch {
      showToast('Izohni tahrirlashda xatolik', 'error');
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await tasksApi.deleteComment(commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      showToast("Izoh o'chirildi");
    } catch {
      showToast("Izohni o'chirishda xatolik", 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2">
            <TaskStatusBadge status={task.status} />
            <TaskPriorityBadge priority={task.priority} />
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <h2 className="mb-2 text-lg font-bold text-slate-900">{task.title}</h2>
          <p className="mb-5 text-sm text-slate-600">
            {task.description || 'Tavsif kiritilmagan.'}
          </p>

          <div className="mb-6 grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
            <div>
              <span className="text-slate-400">Mijoz</span>
              <div className="mt-0.5 font-semibold text-slate-800">
                {task.client.full_name}
              </div>
            </div>
            <div>
              <span className="text-slate-400">Mas’ul</span>
              <div className="mt-0.5 font-semibold text-slate-800">
                {task.assigned_to
                  ? `${task.assigned_to.first_name} ${task.assigned_to.last_name}`
                  : 'Biriktirilmagan'}
              </div>
            </div>
            <div>
              <span className="text-slate-400">Muddat</span>
              <div className="mt-0.5 flex items-center gap-1 font-semibold text-slate-800">
                <Calendar className="h-3.5 w-3.5" />
                {formatDateUz(task.due_date)}
              </div>
            </div>
            <div>
              <span className="text-slate-400">Holatni o‘zgartirish</span>
              <select
                value={task.status}
                onChange={(e) =>
                  void onStatusChange(task.id, e.target.value as TaskStatus)
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium"
              >
                {TASK_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_META[s].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800">
            <MessageSquare className="h-4 w-4 text-indigo-600" />
            <span>Izohlar ({comments.length})</span>
          </div>

          {loadingComments ? (
            <div className="py-4 text-xs text-slate-400">Yuklanmoqda...</div>
          ) : comments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">
              Hozircha izohlar yo‘q.
            </div>
          ) : (
            <div className="space-y-3">
              {comments.map((c) => {
                const isAuthor = user?.id === c.user.id;
                return (
                  <div
                    key={c.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs"
                  >
                    <div className="mb-1 flex items-center justify-between">
                      <span className="font-semibold text-slate-800">
                        {c.user.first_name} {c.user.last_name}
                      </span>
                      <div className="flex items-center gap-2 text-slate-400">
                        <span>{formatDateTimeUz(c.created_at)}</span>
                        {isAuthor && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(c.id);
                                setEditingText(c.comment);
                              }}
                              className="hover:text-indigo-600"
                              title="Tahrirlash"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteComment(c.id)}
                              className="hover:text-rose-600"
                              title="O'chirish"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {editingId === c.id ? (
                      <div className="mt-2 flex gap-2">
                        <input
                          type="text"
                          value={editingText}
                          onChange={(e) => setEditingText(e.target.value)}
                          className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-indigo-500"
                        />
                        <button
                          type="button"
                          onClick={() => void handleSaveEdit(c.id)}
                          className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white"
                        >
                          Saqlash
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-600"
                        >
                          Bekor
                        </button>
                      </div>
                    ) : (
                      <p className="text-slate-700">{c.comment}</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => void handleAddComment(e)}
          className="flex items-center gap-2 border-t border-slate-200 p-4"
        >
          <input
            type="text"
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Izoh yozing..."
            className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
          />
          <button
            type="submit"
            disabled={!newComment.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
