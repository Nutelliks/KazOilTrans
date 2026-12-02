import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminService } from '@/services/admin';
import { useAuth } from '@/store/auth';
import type {
  InquiryListParams,
  MessageListParams,
  NewsListParams,
  ProductListParams,
  ServiceListParams,
  StationListParams,
  UserListParams,
} from '@/types';

export const adminKeys = {
  dashboard: ['admin', 'dashboard'] as const,
  stations: (params: StationListParams) => ['admin', 'stations', params] as const,
  products: (params: ProductListParams) => ['admin', 'products', params] as const,
  categories: ['admin', 'product-categories'] as const,
  services: (params: ServiceListParams) => ['admin', 'services', params] as const,
  news: (params: NewsListParams) => ['admin', 'news', params] as const,
  requests: (params: InquiryListParams) => ['admin', 'requests', params] as const,
  request: (id: number) => ['admin', 'requests', 'detail', id] as const,
  requestHistory: (id: number) => ['admin', 'requests', 'history', id] as const,
  messages: (params: MessageListParams) => ['admin', 'messages', params] as const,
  users: (params: UserListParams) => ['admin', 'users', params] as const,
  settings: ['admin', 'settings'] as const,
};

export function useDashboard() {
  return useQuery({
    queryKey: adminKeys.dashboard,
    queryFn: () => adminService.getDashboard(),
  });
}

export function useAdminStations(params: StationListParams = {}) {
  return useQuery({
    queryKey: adminKeys.stations(params),
    queryFn: () => adminService.listStations(params),
  });
}

export function useAdminProducts(params: ProductListParams = {}) {
  return useQuery({
    queryKey: adminKeys.products(params),
    queryFn: () => adminService.listProducts(params),
  });
}

export function useAdminCategories() {
  return useQuery({
    queryKey: adminKeys.categories,
    queryFn: () => adminService.listCategories(),
  });
}

export function useAdminServices(params: ServiceListParams = {}) {
  return useQuery({
    queryKey: adminKeys.services(params),
    queryFn: () => adminService.listServices(params),
  });
}

export function useAdminNews(params: NewsListParams = {}) {
  return useQuery({
    queryKey: adminKeys.news(params),
    queryFn: () => adminService.listNews(params),
  });
}

export function useAdminRequests(params: InquiryListParams = {}) {
  return useQuery({
    queryKey: adminKeys.requests(params),
    queryFn: () => adminService.listRequests(params),
  });
}

export function useAdminRequest(id: number | null) {
  return useQuery({
    queryKey: adminKeys.request(id ?? 0),
    queryFn: () => adminService.getRequest(id as number),
    enabled: id !== null,
  });
}

export function useAdminRequestHistory(id: number | null) {
  return useQuery({
    queryKey: adminKeys.requestHistory(id ?? 0),
    queryFn: () => adminService.listRequestHistory(id as number),
    enabled: id !== null,
  });
}

export function useAdminMessages(params: MessageListParams = {}) {
  return useQuery({
    queryKey: adminKeys.messages(params),
    queryFn: () => adminService.listMessages(params),
  });
}

export function useAdminUsers(params: UserListParams = {}) {
  return useQuery({
    queryKey: adminKeys.users(params),
    queryFn: () => adminService.listUsers(params),
  });
}

export function useAdminSettings() {
  return useQuery({
    queryKey: adminKeys.settings,
    queryFn: () => adminService.getSettings(),
  });
}

/* ------------------------------------------------------------------ */
/* Mutations                                                           */
/* ------------------------------------------------------------------ */

export function useUpdateRequestStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status, note }: { id: number; status: 'NEW' | 'IN_PROGRESS' | 'COMPLETED' | 'REJECTED'; note?: string }) =>
      adminService.updateRequestStatus(id, { status, note }),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'requests'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
      void queryClient.invalidateQueries({ queryKey: adminKeys.request(variables.id) });
    },
  });
}

export function useAddRequestNote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, note }: { id: number; note: string }) => adminService.addRequestNote(id, note),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.request(variables.id) });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'requests'] });
    },
  });
}

export function useUpdateMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isRead }: { id: number; isRead: boolean }) => adminService.updateMessage(id, isRead),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'messages'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    },
  });
}

export function useDeleteMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => adminService.deleteMessage(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'messages'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    },
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: (id: number) => adminService.deleteUser(id, user?.id ?? -1),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
  });
}

export function useResetUserPassword() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, newPassword }: { id: number; newPassword: string }) =>
      adminService.resetUserPassword(id, newPassword),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
  });
}

export function useUpdateSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: Parameters<typeof adminService.updateSettings>[0]) =>
      adminService.updateSettings(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.settings });
      void queryClient.invalidateQueries({ queryKey: ['site-info'] });
    },
  });
}

export function useUploadImage() {
  return useMutation({
    mutationFn: (file: File) => adminService.upload(file),
  });
}
