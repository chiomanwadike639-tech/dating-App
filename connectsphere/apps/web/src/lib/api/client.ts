// ============================================================================
// ConnectSphere - API Client (Axios)
// ============================================================================

import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';

// --- Token management ---
let accessToken: string | null = null;
let refreshToken: string | null = null;

export function setTokens(access: string, refresh: string) {
  accessToken = access;
  refreshToken = refresh;
  if (typeof window !== 'undefined') {
    localStorage.setItem('accessToken', access);
    localStorage.setItem('refreshToken', refresh);
  }
}

export function clearTokens() {
  accessToken = null;
  refreshToken = null;
  if (typeof window !== 'undefined') {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
  }
}

export function loadTokens() {
  if (typeof window !== 'undefined') {
    accessToken = localStorage.getItem('accessToken');
    refreshToken = localStorage.getItem('refreshToken');
  }
}

// --- Axios Instance ---
const apiClient: AxiosInstance = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// --- Request interceptor (attach token) ---
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    loadTokens();
    if (accessToken && config.headers) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// --- Response interceptor (handle 401 refresh) ---
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status === 401 && !originalRequest._retry && refreshToken) {
      originalRequest._retry = true;

      try {
        const res = await axios.post(`${API_URL}/auth/refresh`, { refreshToken });
        const { accessToken: newAccess, refreshToken: newRefresh } = res.data.data;
        setTokens(newAccess, newRefresh);
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newAccess}`;
        }
        return apiClient(originalRequest);
      } catch {
        clearTokens();
        if (typeof window !== 'undefined') {
          window.location.href = '/auth/login';
        }
        return Promise.reject(error);
      }
    }

    return Promise.reject(error);
  }
);

// --- Auth API ---
export const authApi = {
  registerEmail: (data: { email: string; password: string; username: string; displayName?: string }) =>
    apiClient.post('/auth/register/email', data),
  
  registerPhone: (data: { phone: string; password: string; username: string; countryCode: string }) =>
    apiClient.post('/auth/register/phone', data),
  
  login: (emailOrPhone: string, password: string) =>
    apiClient.post('/auth/login', { emailOrPhone, password }),
  
  logout: (token: string) =>
    apiClient.post('/auth/logout', { refreshToken: token }),
  
  forgotPassword: (email: string) =>
    apiClient.post('/auth/forgot-password', { email }),
  
  resetPassword: (token: string, password: string) =>
    apiClient.post('/auth/reset-password', { token, password }),
  
  verifyEmail: (token: string) =>
    apiClient.post('/auth/verify-email', { token }),
  
  verifyPhone: (phone: string, code: string) =>
    apiClient.post('/auth/verify-phone', { phone, code }),
  
  verifyTwoFactor: (userId: string, token: string) =>
    apiClient.post('/auth/two-factor/verify', { userId, token }),
  
  getMe: () => apiClient.get('/auth/me'),
  
   changePassword: (currentPassword: string, newPassword: string) =>
     apiClient.post('/auth/change-password', { currentPassword, newPassword }),
   updateProfile: (data: any) => apiClient.put('/users/profile', data),
   uploadProfilePhoto: (formData: FormData) =>
     apiClient.post('/users/photo', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
   uploadCoverPhoto: (formData: FormData) =>
     apiClient.post('/users/cover', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
   searchUsers: (q: string) => apiClient.get('/users/search', { params: { q } }),
};

// --- Dating API ---
export const datingApi = {
  getCandidates: (filters?: any) => apiClient.get('/dating-profiles/candidates', { params: filters }),
  swipe: (swipedUserId: string, direction: string) =>
    apiClient.post('/swipes/swipe', { swipedUserId, direction }),
  getMatches: () => apiClient.get('/matches'),
  createProfile: (data: any) => apiClient.post('/dating-profiles', data),
  updateProfile: (data: any) => apiClient.put('/dating-profiles/me', data),
  getProfile: () => apiClient.get('/dating-profiles/me'),
  uploadPhoto: (formData: FormData) =>
    apiClient.post('/dating-profiles/me/photos', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  getDailyStats: () => apiClient.get('/swipes/daily-limit'),
  reportUser: (reportedId: string, reason: string, description?: string) =>
    apiClient.post('/reports', { reportedId, reason, description }),
  blockUser: (userId: string) => apiClient.post(`/blocks/${userId}`),
};

// --- Messaging API ---
export const messagingApi = {
  getConversations: () => apiClient.get('/conversations'),
  getMessages: (conversationId: string, page = 1) =>
    apiClient.get(`/messages/${conversationId}`, { params: { page } }),
  sendMessage: (conversationId: string, content: string, type = 'TEXT') =>
    apiClient.post('/messages', { conversationId, content, type }),
  createConversation: (participantIds: string[], type = 'DIRECT') =>
    apiClient.post('/conversations', { participantIds, type }),
  markAsRead: (conversationId: string, messageIds: string[]) =>
    apiClient.post(`/messages/read`, { conversationId, messageIds }),
};

// --- Creator API ---
export const creatorApi = {
  getFeed: (category?: string, page = 1) =>
    apiClient.get('/creators/feed', { params: { category, page } }),
  getTrending: () => apiClient.get('/creators/trending'),
  uploadContent: (data: any) => apiClient.post('/creators/content', data),
  toggleLike: (contentId: string) => apiClient.post(`/creators/content/${contentId}/like`),
  toggleFollow: (userId: string) => apiClient.post(`/creators/${userId}/follow`),
  getDashboard: () => apiClient.get('/creators/dashboard'),
};

// --- Family API ---
export const familyApi = {
  createFamily: (name: string, description?: string) =>
    apiClient.post('/families', { name, description }),
  getFamily: (familyId: string) => apiClient.get(`/families/${familyId}`),
  getUserFamilies: () => apiClient.get('/families'),
  inviteMember: (familyId: string, userId: string) =>
    apiClient.post(`/families/${familyId}/invite`, { userId }),
  createEvent: (familyId: string, data: any) =>
    apiClient.post(`/families/${familyId}/events`, data),
  createPost: (familyId: string, content: string) =>
    apiClient.post(`/families/${familyId}/posts`, { content }),
};

// --- Referral API ---
export const referralApi = {
  getStats: () => apiClient.get('/referrals/stats'),
  applyReferral: (code: string) => apiClient.post('/referrals/apply', { code }),
};

// --- Notifications API ---
export const notificationApi = {
  getNotifications: (page = 1) => apiClient.get('/notifications', { params: { page } }),
  markAsRead: (id: string) => apiClient.put(`/notifications/${id}/read`),
  markAllAsRead: () => apiClient.put('/notifications/read-all'),
  getUnreadCount: () => apiClient.get('/notifications/unread-count'),
};

// --- Admin API ---
export const adminApi = {
  getUsers: (page = 1) => apiClient.get('/admin/users', { params: { page } }),
  getUser: (userId: string) => apiClient.get(`/admin/users/${userId}`),
  banUser: (userId: string, reason: string) =>
    apiClient.post(`/admin/users/${userId}/ban`, { reason }),
  suspendUser: (userId: string, reason: string) =>
    apiClient.post(`/admin/users/${userId}/suspend`, { reason }),
  getReports: (status?: string) => apiClient.get('/admin/reports', { params: { status } }),
  resolveReport: (reportId: string, action: string) =>
    apiClient.post(`/admin/reports/${reportId}/resolve`, { action }),
  getAnalytics: () => apiClient.get('/admin/analytics'),
  approveCreator: (userId: string) => apiClient.post(`/admin/creators/${userId}/approve`),
};

export { apiClient, API_URL, SOCKET_URL };