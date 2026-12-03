'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Edit2, Plus, Search, Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { clientsApi, type ClientWritePayload } from '@/core/api/clients.api';
import { ApiError } from '@/core/api/httpClient';
import type { Client } from '@/core/types/crm';
import { formatDateUz } from '@/core/utils/date';
import { ClientFormModal } from '@/components/clients/ClientFormModal';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { Pagination } from '@/components/ui/Pagination';

export default function ClientsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [clients, setClients] = useState<Client[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [ordering, setOrdering] = useState('-created_at');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [deletingClient, setDeletingClient] = useState<Client | null>(null);

  const canAccess = user?.role === 'admin' || user?.role === 'manager';

  const loadClients = useCallback(async () => {
    if (!canAccess) return;
    setLoading(true);
    try {
      const res = await clientsApi.list({
        page,
        page_size: 10,
        search: search.trim() || undefined,
        ordering,
      });
      setClients(res.results);
      setTotalCount(res.count);
    } catch {
      showToast('Mijozlarni yuklashda xatolik', 'error');
    } finally {
      setLoading(false);
    }
  }, [canAccess, page, search, ordering, showToast]);

  useEffect(() => {
    void loadClients();
  }, [loadClients]);

  if (!canAccess) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center text-sm text-rose-600">
        Sizda mijozlar bo‘limiga kirish huquqi yo‘q.
      </div>
    );
  }

  const handleSave = async (payload: ClientWritePayload) => {
    try {
      if (editingClient) {
        await clientsApi.update(editingClient.id, payload);
        showToast('Mijoz yangilandi');
      } else {
        await clientsApi.create(payload);
        showToast("Yangi mijoz qo'shildi");
      }
      setModalOpen(false);
      setEditingClient(null);
      await loadClients();
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : 'Saqlashda xatolik',
        'error',
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingClient) return;
    try {
      await clientsApi.remove(deletingClient.id);
      showToast("Mijoz o'chirildi");
      setDeletingClient(null);
      await loadClients();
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
          <h1 className="text-2xl font-bold text-slate-900">Mijozlar</h1>
          <p className="text-sm text-slate-500">
            Mijozlar bazasini boshqarish va qidirish
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingClient(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Yangi mijoz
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
            placeholder="Ism, kompaniya, telefon yoki email..."
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
          />
        </div>
        <select
          value={ordering}
          onChange={(e) => {
            setPage(1);
            setOrdering(e.target.value);
          }}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
        >
          <option value="-created_at">Yangi qo‘shilganlar</option>
          <option value="full_name">Ism (A-Z)</option>
          <option value="company_name">Kompaniya (A-Z)</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-400">
            Yuklanmoqda...
          </div>
        ) : clients.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Mijozlar topilmadi.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">F.I.Sh.</th>
                  <th className="px-4 py-3">Kompaniya</th>
                  <th className="px-4 py-3">Telefon</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Sana</th>
                  <th className="px-4 py-3 text-right">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {clients.map((client) => (
                  <tr key={client.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {client.full_name}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {client.company_name || '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{client.phone}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {client.email || '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {formatDateUz(client.created_at)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingClient(client);
                            setModalOpen(true);
                          }}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
                          title="Tahrirlash"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingClient(client)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          title="O'chirish"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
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
        <ClientFormModal
          initial={editingClient}
          onClose={() => {
            setModalOpen(false);
            setEditingClient(null);
          }}
          onSubmit={handleSave}
        />
      )}

      {deletingClient && (
        <ConfirmModal
          title="Mijozni o‘chirish"
          message={`"${deletingClient.full_name}" mijozini o‘chirishni tasdiqlaysizmi?`}
          confirmLabel="O'chirish"
          onCancel={() => setDeletingClient(null)}
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
}
