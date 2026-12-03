import { httpRequest } from '@/core/api/httpClient';
import type { AuthResponse, User } from '@/core/types/crm';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  password: string;
}

export const authApi = {
  login(payload: LoginPayload): Promise<AuthResponse> {
    return httpRequest<AuthResponse>('/auth/login/', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuth: true,
    });
  },

  register(payload: RegisterPayload): Promise<AuthResponse> {
    return httpRequest<AuthResponse>('/auth/register/', {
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
};
