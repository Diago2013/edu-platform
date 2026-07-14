import apiClient from './client';
import type { LoginData, RegisterData, TokenResponse, User } from '@/types';

export const authApi = {
  login(data: LoginData) {
    return apiClient.post<TokenResponse>('/auth/login', data);
  },

  register(data: RegisterData) {
    return apiClient.post<TokenResponse>('/auth/register', data);
  },

  refresh(token: string) {
    return apiClient.post<TokenResponse>('/auth/refresh', null, {
      params: { token },
    });
  },

  getMe() {
    return apiClient.get<User>('/users/me');
  },
};
