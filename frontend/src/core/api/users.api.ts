import { httpRequest } from '@/core/api/httpClient';
import type { PaginatedResponse, User, UserBrief, UserRole } from '@/core/types/crm';

export interface UsersQuery {
  page?: number;
  page_size?: number;
  search?: string;
  role?: UserRole | '';
  is_active?: boolean | '';
  ordering?: string;
}

export interface UserWritePayload {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  role: UserRole;
  is_active?: boolean;
  password?: string;
}

export const usersApi = {
  list(params?: UsersQuery): Promise<PaginatedResponse<User>> {
    return httpRequest<PaginatedResponse<User>>('/users/', {
      params: params as Record<string, string | number | boolean | undefined>,
    });
  },

  listAssignees(): Promise<UserBrief[]> {
    return httpRequest<UserBrief[]>('/users/assignees/');
  },

  create(payload: UserWritePayload): Promise<User> {
    return httpRequest<User>('/users/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: Partial<UserWritePayload>): Promise<User> {
    return httpRequest<User>(`/users/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  activate(id: string): Promise<User> {
    return httpRequest<User>(`/users/${id}/activate/`, { method: 'POST' });
  },

  deactivate(id: string): Promise<User> {
    return httpRequest<User>(`/users/${id}/deactivate/`, { method: 'POST' });
  },
};
