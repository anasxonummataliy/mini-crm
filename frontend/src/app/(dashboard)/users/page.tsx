'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Edit2, Plus, Search, UserCheck, UserX } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { ApiError } from '@/core/api/httpClient';
import { usersApi, type UserWritePayload } from '@/core/api/users.api';
import { ROLE_META, USER_ROLES } from '@/core/config/constants';
import type { User, UserRole } from '@/core/types/crm';
import { Pagination } from '@/components/ui/Pagination';
import { RoleBadge } from '@/components/ui/StatusBadge';
import { UserFormModal } from '@/components/users/UserFormModal';

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [users, setUsers] = useState<User[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | ''>('');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  const isAdmin = currentUser?.role === 'admin';

  const loadUsers = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const res = await usersApi.list({
        page,
        page_size: 10,
        search: search.trim() || undefined,
        role: roleFilter || undefined,
      });
      setUsers(res.results);
      setTotalCount(res.count);
    } catch {
      showToast('Xodimlarni yuklashda xatolik', 'error');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, page, search, roleFilter, showToast]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  if (!isAdmin) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center text-sm text-rose-600">
        Bu bo‘lim faqat Admin uchun ruxsat etilgan.
      </div>
    );
  }

  const handleSave = async (payload: UserWritePayload) => {
    try {
      if (editingUser) {
        await usersApi.update(editingUser.id, payload);
        showToast('Xodim yangilandi');
      } else {
        await usersApi.create(payload);
        showToast("Yangi xodim qo'shildi");
      }
      setModalOpen(false);
      setEditingUser(null);
      await loadUsers();
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : 'Saqlashda xatolik',
        'error',
      );
    }
  };

  const handleToggleActive = async (target: User) => {
    try {
      if (target.is_active) {
        await usersApi.deactivate(target.id);
        showToast('Foydalanuvchi faolsizlantirildi');
      } else {
        await usersApi.activate(target.id);
        showToast('Foydalanuvchi faollashtirildi');
      }
      await loadUsers();
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : 'Holatni o‘zgartirishda xatolik',
        'error',
      );
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Xodimlar</h1>
          <p className="text-sm text-slate-500">
            Foydalanuvchilar, rollar va faollik holatini boshqarish
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingUser(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Yangi xodim
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Ism, email yoki telefon..."
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => {
            setPage(1);
            setRoleFilter(e.target.value as UserRole | '');
          }}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
        >
          <option value="">Barcha rollar</option>
          {USER_ROLES.map((r) => (
            <option key={r} value={r}>
              {ROLE_META[r].label}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-400">
            Yuklanmoqda...
          </div>
        ) : users.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Xodimlar topilmadi.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">F.I.Sh.</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Telefon</th>
                  <th className="px-4 py-3">Rol</th>
                  <th className="px-4 py-3">Holat</th>
                  <th className="px-4 py-3 text-right">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {u.first_name} {u.last_name}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{u.email}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {u.phone || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <RoleBadge role={u.role} />
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          u.is_active
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {u.is_active ? 'Faol' : 'Faolsiz'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingUser(u);
                            setModalOpen(true);
                          }}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
                          title="Tahrirlash"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        {u.id !== currentUser?.id && (
                          <button
                            type="button"
                            onClick={() => void handleToggleActive(u)}
                            className={`rounded-lg p-1.5 ${
                              u.is_active
                                ? 'text-slate-500 hover:bg-rose-50 hover:text-rose-600'
                                : 'text-slate-500 hover:bg-emerald-50 hover:text-emerald-600'
                            }`}
                            title={
                              u.is_active ? 'Faolsizlantirish' : 'Faollashtirish'
                            }
                          >
                            {u.is_active ? (
                              <UserX className="h-4 w-4" />
                            ) : (
                              <UserCheck className="h-4 w-4" />
                            )}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          page={page}
          pageSize={10}
          totalCount={totalCount}
          onPageChange={setPage}
        />
      </div>

      {modalOpen && (
        <UserFormModal
          initial={editingUser}
          onClose={() => {
            setModalOpen(false);
            setEditingUser(null);
          }}
          onSubmit={handleSave}
        />
      )}
    </div>
  );
}
