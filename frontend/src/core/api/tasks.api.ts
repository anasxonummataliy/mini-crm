import { httpRequest } from '@/core/api/httpClient';
import type {
  PaginatedResponse,
  Task,
  TaskComment,
  TaskPriority,
  TaskStatus,
} from '@/core/types/crm';

export interface TasksQuery {
  page?: number;
  page_size?: number;
  search?: string;
  status?: TaskStatus | '';
  priority?: TaskPriority | '';
  assigned_to?: string;
  client?: string;
  due_date?: string;
  overdue?: boolean | '';
  ordering?: string;
}

export interface TaskWritePayload {
  title: string;
  description?: string;
  client: string;
  assigned_to?: string | null;
  status?: TaskStatus;
  priority: TaskPriority;
  due_date?: string | null;
}

export const tasksApi = {
  list(params?: TasksQuery): Promise<PaginatedResponse<Task>> {
    return httpRequest<PaginatedResponse<Task>>('/tasks/', {
      params: params as Record<string, string | number | boolean | undefined>,
    });
  },

  create(payload: TaskWritePayload): Promise<Task> {
    return httpRequest<Task>('/tasks/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: Partial<TaskWritePayload>): Promise<Task> {
    return httpRequest<Task>(`/tasks/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  updateStatus(id: string, status: TaskStatus): Promise<Task> {
    return httpRequest<Task>(`/tasks/${id}/status/`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  assign(id: string, assigned_to: string | null): Promise<Task> {
    return httpRequest<Task>(`/tasks/${id}/assign/`, {
      method: 'PATCH',
      body: JSON.stringify({ assigned_to }),
    });
  },

  remove(id: string): Promise<void> {
    return httpRequest<void>(`/tasks/${id}/`, { method: 'DELETE' });
  },

  listComments(taskId: string): Promise<PaginatedResponse<TaskComment>> {
    return httpRequest<PaginatedResponse<TaskComment>>(
      `/tasks/${taskId}/comments/`,
      { params: { page_size: 100 } },
    );
  },

  addComment(taskId: string, comment: string): Promise<TaskComment> {
    return httpRequest<TaskComment>(`/tasks/${taskId}/comments/`, {
      method: 'POST',
      body: JSON.stringify({ comment }),
    });
  },

  updateComment(commentId: string, comment: string): Promise<TaskComment> {
    return httpRequest<TaskComment>(`/comments/${commentId}/`, {
      method: 'PATCH',
      body: JSON.stringify({ comment }),
    });
  },

  deleteComment(commentId: string): Promise<void> {
    return httpRequest<void>(`/comments/${commentId}/`, {
      method: 'DELETE',
    });
  },
};
