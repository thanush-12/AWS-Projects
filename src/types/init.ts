export interface User {
  id: number;
  email: string;
  username: string;
  role_id: number;
  is_active: boolean;
  last_login: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface UserWithRole extends User {
  role?: Role;
  permissions?: Permission[];
}

export interface Role {
  id: number;
  name: string;
  description: string;
  created_at: Date;
}

export interface Permission {
  id: number;
  name: string;
  description: string;
}

export interface JWTPayload {
  userId: number;
  email: string;
  username: string;
  roleId: number;
}

export interface AuthRequest {
  email?: string;
  username?: string;
  password: string;
}

export interface Post {
  id: number;
  user_id: number;
  title: string;
  slug: string;
  content: string;
  excerpt: string | null;
  status: "draft" | "published";
  published_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface PostWithAuthor extends Post {
  author?: User;
  comments_count?: number;
  likes_count?: number;
}

export interface Comment {
  id: number;
  post_id: number;
  user_id: number;
  content: string;
  is_approved: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface Like {
  id: number;
  post_id: number;
  user_id: number;
  created_at: Date;
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
