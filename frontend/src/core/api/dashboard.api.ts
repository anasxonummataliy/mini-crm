import { httpRequest } from '@/core/api/httpClient';
import type { DashboardSummary, DashboardTasksResponse } from '@/core/types/crm';

export const dashboardApi = {
  summary(): Promise<DashboardSummary> {
    return httpRequest<DashboardSummary>('/dashboard/summary/');
  },

  tasks(): Promise<DashboardTasksResponse> {
    return httpRequest<DashboardTasksResponse>('/dashboard/tasks/');
  },
};
