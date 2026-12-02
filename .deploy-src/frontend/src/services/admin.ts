import { isDemoMode } from '@/lib/env';
import * as demo from '@/lib/demo/api';
import { http } from './http';
import type {
  ContactMessage,
  DashboardData,
  Inquiry,
  InquiryDetail,
  InquiryHistoryEntry,
  InquiryListParams,
  MessageListParams,
  NewsArticle,
  NewsListParams,
  NewsPayload,
  NotePayload,
  Paginated,
  Product,
  ProductCategory,
  ProductCategoryPayload,
  ProductListParams,
  ProductPayload,
  Service,
  ServiceListParams,
  ServicePayload,
  SiteInfo,
  Station,
  StationListParams,
  StationPayload,
  StatusUpdatePayload,
  UploadResult,
  User,
  UserCreatePayload,
  UserListParams,
  UserUpdatePayload,
} from '@/types';

/** Admin endpoints (see `docs/API_CONTRACT.md` §6). */
export const adminService = {
  getDashboard(): Promise<DashboardData> {
    if (isDemoMode()) return Promise.resolve(demo.getDashboard());
    return http.get<DashboardData>('/admin/dashboard');
  },

  /* Stations -------------------------------------------------------- */
  listStations(params: StationListParams = {}): Promise<Paginated<Station>> {
    if (isDemoMode()) return Promise.resolve(demo.adminListStations(params));
    return http.get<Paginated<Station>>('/admin/stations', { ...params });
  },
  createStation(payload: StationPayload): Promise<Station> {
    if (isDemoMode()) return Promise.resolve(demo.adminCreateStation(payload));
    return http.post<Station>('/admin/stations', payload);
  },
  updateStation(id: number, payload: StationPayload): Promise<Station> {
    if (isDemoMode()) return Promise.resolve(demo.adminUpdateStation(id, payload));
    return http.patch<Station>(`/admin/stations/${id}`, payload);
  },
  deleteStation(id: number): Promise<void> {
    if (isDemoMode()) {
      demo.adminDeleteStation(id);
      return Promise.resolve();
    }
    return http.delete<void>(`/admin/stations/${id}`);
  },

  /* Products -------------------------------------------------------- */
  listProducts(params: ProductListParams = {}): Promise<Paginated<Product>> {
    if (isDemoMode()) return Promise.resolve(demo.adminListProducts(params));
    return http.get<Paginated<Product>>('/admin/products', { ...params });
  },
  createProduct(payload: ProductPayload): Promise<Product> {
    if (isDemoMode()) return Promise.resolve(demo.adminCreateProduct(payload));
    return http.post<Product>('/admin/products', payload);
  },
  updateProduct(id: number, payload: ProductPayload): Promise<Product> {
    if (isDemoMode()) return Promise.resolve(demo.adminUpdateProduct(id, payload));
    return http.patch<Product>(`/admin/products/${id}`, payload);
  },
  deleteProduct(id: number): Promise<void> {
    if (isDemoMode()) {
      demo.adminDeleteProduct(id);
      return Promise.resolve();
    }
    return http.delete<void>(`/admin/products/${id}`);
  },

  /* Product categories ---------------------------------------------- */
  /**
   * The backend paginates admin collections, so `/admin/product-categories` answers
   * with a page envelope while the public route answers with a plain list. Both
   * shapes are accepted here and normalised to a flat array for the callers.
   */
  async listCategories(): Promise<ProductCategory[]> {
    if (isDemoMode()) return demo.adminListCategories();
    const response = await http.get<Paginated<ProductCategory> | ProductCategory[]>(
      '/admin/product-categories',
    );
    return Array.isArray(response) ? response : response.items;
  },
  createCategory(payload: ProductCategoryPayload): Promise<ProductCategory> {
    if (isDemoMode()) return Promise.resolve(demo.adminCreateCategory(payload));
    return http.post<ProductCategory>('/admin/product-categories', payload);
  },
  updateCategory(id: number, payload: ProductCategoryPayload): Promise<ProductCategory> {
    if (isDemoMode()) return Promise.resolve(demo.adminUpdateCategory(id, payload));
    return http.patch<ProductCategory>(`/admin/product-categories/${id}`, payload);
  },
  deleteCategory(id: number): Promise<void> {
    if (isDemoMode()) {
      demo.adminDeleteCategory(id);
      return Promise.resolve();
    }
    return http.delete<void>(`/admin/product-categories/${id}`);
  },

  /* Services -------------------------------------------------------- */
  listServices(params: ServiceListParams = {}): Promise<Paginated<Service>> {
    if (isDemoMode()) return Promise.resolve(demo.adminListServices(params));
    return http.get<Paginated<Service>>('/admin/services', { ...params });
  },
  createService(payload: ServicePayload): Promise<Service> {
    if (isDemoMode()) return Promise.resolve(demo.adminCreateService(payload));
    return http.post<Service>('/admin/services', payload);
  },
  updateService(id: number, payload: ServicePayload): Promise<Service> {
    if (isDemoMode()) return Promise.resolve(demo.adminUpdateService(id, payload));
    return http.patch<Service>(`/admin/services/${id}`, payload);
  },
  deleteService(id: number): Promise<void> {
    if (isDemoMode()) {
      demo.adminDeleteService(id);
      return Promise.resolve();
    }
    return http.delete<void>(`/admin/services/${id}`);
  },

  /* News ------------------------------------------------------------ */
  listNews(params: NewsListParams = {}): Promise<Paginated<NewsArticle>> {
    if (isDemoMode()) return Promise.resolve(demo.adminListNews(params));
    return http.get<Paginated<NewsArticle>>('/admin/news', { ...params });
  },
  createNews(payload: NewsPayload): Promise<NewsArticle> {
    if (isDemoMode()) return Promise.resolve(demo.adminCreateNews(payload));
    return http.post<NewsArticle>('/admin/news', payload);
  },
  updateNews(id: number, payload: NewsPayload): Promise<NewsArticle> {
    if (isDemoMode()) return Promise.resolve(demo.adminUpdateNews(id, payload));
    return http.patch<NewsArticle>(`/admin/news/${id}`, payload);
  },
  deleteNews(id: number): Promise<void> {
    if (isDemoMode()) {
      demo.adminDeleteNews(id);
      return Promise.resolve();
    }
    return http.delete<void>(`/admin/news/${id}`);
  },

  /* Inquiries -------------------------------------------------------- */
  listRequests(params: InquiryListParams = {}): Promise<Paginated<Inquiry>> {
    if (isDemoMode()) return Promise.resolve(demo.adminListRequests(params));
    return http.get<Paginated<Inquiry>>('/admin/requests', { ...params });
  },
  getRequest(id: number): Promise<InquiryDetail> {
    if (isDemoMode()) return Promise.resolve(demo.adminGetRequest(id));
    return http.get<InquiryDetail>(`/admin/requests/${id}`);
  },
  updateRequestStatus(id: number, payload: StatusUpdatePayload): Promise<Inquiry> {
    if (isDemoMode()) return Promise.resolve(demo.adminUpdateRequestStatus(id, payload));
    return http.patch<Inquiry>(`/admin/requests/${id}/status`, payload);
  },
  addRequestNote(id: number, note: string): Promise<Inquiry> {
    if (isDemoMode()) return Promise.resolve(demo.adminAddRequestNote(id, note));
    const payload: NotePayload = { note };
    return http.post<Inquiry>(`/admin/requests/${id}/notes`, payload);
  },
  listRequestHistory(id: number): Promise<InquiryHistoryEntry[]> {
    if (isDemoMode()) return Promise.resolve(demo.adminListRequestHistory(id));
    return http.get<InquiryHistoryEntry[]>(`/admin/requests/${id}/history`);
  },

  /* Messages -------------------------------------------------------- */
  listMessages(params: MessageListParams = {}): Promise<Paginated<ContactMessage>> {
    if (isDemoMode()) return Promise.resolve(demo.adminListMessages(params));
    return http.get<Paginated<ContactMessage>>('/admin/messages', { ...params });
  },
  updateMessage(id: number, isRead: boolean): Promise<ContactMessage> {
    if (isDemoMode()) return Promise.resolve(demo.adminUpdateMessage(id, isRead));
    return http.patch<ContactMessage>(`/admin/messages/${id}`, { is_read: isRead });
  },
  deleteMessage(id: number): Promise<void> {
    if (isDemoMode()) {
      demo.adminDeleteMessage(id);
      return Promise.resolve();
    }
    return http.delete<void>(`/admin/messages/${id}`);
  },

  /* Users ----------------------------------------------------------- */
  listUsers(params: UserListParams = {}): Promise<Paginated<User>> {
    if (isDemoMode()) return Promise.resolve(demo.adminListUsers(params));
    return http.get<Paginated<User>>('/admin/users', { ...params });
  },
  createUser(payload: UserCreatePayload): Promise<User> {
    if (isDemoMode()) return Promise.resolve(demo.adminCreateUser(payload));
    return http.post<User>('/admin/users', payload);
  },
  updateUser(id: number, payload: UserUpdatePayload): Promise<User> {
    if (isDemoMode()) return Promise.resolve(demo.adminUpdateUser(id, payload));
    return http.patch<User>(`/admin/users/${id}`, payload);
  },
  deleteUser(id: number, currentUserId: number): Promise<void> {
    if (isDemoMode()) {
      demo.adminDeleteUser(id, currentUserId);
      return Promise.resolve();
    }
    if (id === currentUserId) {
      return Promise.reject(new Error('cannot_delete_self'));
    }
    return http.delete<void>(`/admin/users/${id}`);
  },
  resetUserPassword(id: number, newPassword: string): Promise<void> {
    if (isDemoMode()) {
      demo.adminResetUserPassword(id, newPassword);
      return Promise.resolve();
    }
    return http.post<void>(`/admin/users/${id}/reset-password`, { new_password: newPassword });
  },

  /* Settings & uploads ---------------------------------------------- */
  getSettings(): Promise<SiteInfo> {
    if (isDemoMode()) return Promise.resolve(demo.adminGetSettings());
    return http.get<SiteInfo>('/admin/settings');
  },
  updateSettings(payload: Partial<SiteInfo>): Promise<SiteInfo> {
    if (isDemoMode()) return Promise.resolve(demo.adminUpdateSettings(payload));
    return http.patch<SiteInfo>('/admin/settings', payload);
  },
  upload(file: File): Promise<UploadResult> {
    if (isDemoMode()) return Promise.resolve(demo.adminUpload(file));
    return http.upload<UploadResult>('/admin/uploads', file);
  },
};
