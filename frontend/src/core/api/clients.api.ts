import { httpRequest } from '@/core/api/httpClient';
import type { Client, PaginatedResponse } from '@/core/types/crm';

export interface ClientsQuery {
  page?: number;
  page_size?: number;
  search?: string;
  ordering?: string;
}

export interface ClientWritePayload {
  full_name: string;
  company_name?: string;
  phone: string;
  email?: string;
  address?: string;
  description?: string;
}

export const clientsApi = {
  list(params?: ClientsQuery): Promise<PaginatedResponse<Client>> {
    return httpRequest<PaginatedResponse<Client>>('/clients/', {
      params: params as Record<string, string | number | undefined>,
    });
  },

  create(payload: ClientWritePayload): Promise<Client> {
    return httpRequest<Client>('/clients/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: Partial<ClientWritePayload>): Promise<Client> {
    return httpRequest<Client>(`/clients/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  remove(id: string): Promise<void> {
    return httpRequest<void>(`/clients/${id}/`, { method: 'DELETE' });
  },
};
