export interface AuthenticatedUser {
  userId: string;
  email: string;
  role: string;
  theatreId?: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}
