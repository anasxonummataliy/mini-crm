import { httpRequest } from '@/core/api/httpClient';
import type { AuthResponse, User } from '@/core/types/crm';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface UpdateMePayload {
  first_name: string;
  last_name: string;
  phone?: string;
}

export interface ChangePasswordPayload {
  current_password: string;
  new_password: string;
}

export const authApi = {
  login(payload: LoginPayload): Promise<AuthResponse> {
    return httpRequest<AuthResponse>('/auth/login/', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuth: true,
    });
  },

  logout(refresh: string): Promise<void> {
    return httpRequest<void>('/auth/logout/', {
      method: 'POST',
      body: JSON.stringify({ refresh }),
    });
  },

  me(): Promise<User> {
    return httpRequest<User>('/auth/me/');
  },

  updateMe(payload: UpdateMePayload): Promise<User> {
    return httpRequest<User>('/auth/me/', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  changePassword(payload: ChangePasswordPayload): Promise<{ detail: string }> {
    return httpRequest<{ detail: string }>('/auth/change-password/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
