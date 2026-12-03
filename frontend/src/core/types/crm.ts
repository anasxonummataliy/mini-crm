export type UserRole = 'admin' | 'manager' | 'employee';

export type TaskStatus = 'New' | 'In Progress' | 'Completed' | 'Cancelled';
export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export interface UserBrief {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: UserRole;
}

export interface User extends UserBrief {
  phone: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ClientBrief {
  id: string;
  full_name: string;
  company_name: string;
  phone: string;
}

export interface Client extends ClientBrief {
  email: string;
  address: string;
  description: string;
  created_by: UserBrief;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  client: ClientBrief;
  assigned_to: UserBrief | null;
  created_by: UserBrief;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export interface TaskComment {
  id: string;
  task: string;
  user: UserBrief;
  comment: string;
  created_at: string;
  updated_at: string;
}

export interface DashboardSummary {
  role: UserRole;
  clients_count: number;
  tasks_total: number;
  tasks_overdue: number;
  tasks_by_status: Record<TaskStatus, number>;
  tasks_by_priority: Record<TaskPriority, number>;
  users?: {
    total: number;
    active: number;
  };
}

export interface DashboardTasksResponse {
  recent_tasks: Task[];
  overdue_tasks: Task[];
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface AuthResponse {
  user: User;
  access: string;
  refresh: string;
}
