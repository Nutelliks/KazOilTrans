/**
 * DEMO ADAPTER.
 *
 * Implements the exact same surface as the live HTTP client, but serves everything
 * from a localStorage-backed store seeded with `docs/DEMO_DATA.md`.
 * No network requests are ever made while this adapter is active.
 */

import { DEMO_ADMIN, DEMO_EDITOR } from './seed';
import { getDemoState, updateDemoState } from './store';
import { tokenStorage } from '@/lib/auth-storage';
import type {
  AuthResponse,
  ContactAccepted,
  ContactMessage,
  ContactPayload,
  DashboardData,
  Inquiry,
  InquiryDetail,
  InquiryHistoryEntry,
  InquiryListParams,
  InquiryStatus,
  InquiryType,
  MessageListParams,
  NewsArticle,
  NewsListParams,
  NewsPayload,
  Paginated,
  Product,
  ProductCategory,
  ProductCategoryPayload,
  ProductListParams,
  ProductPayload,
  RequestAccepted,
  RequestPayload,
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

export class DemoApiError extends Error {
  readonly status: number;

  constructor(status: number, detail: string) {
    super(detail);
    this.name = 'DemoApiError';
    this.status = status;
  }
}

const nowIso = (): string => new Date().toISOString();

function paginate<T>(items: T[], page = 1, pageSize = 20): Paginated<T> {
  const safePageSize = Math.min(Math.max(pageSize, 1), 100);
  const total = items.length;
  const pages = Math.max(Math.ceil(total / safePageSize), 1);
  const safePage = Math.min(Math.max(page, 1), pages);
  const start = (safePage - 1) * safePageSize;
  return {
    items: items.slice(start, start + safePageSize),
    total,
    page: safePage,
    page_size: safePageSize,
    pages,
  };
}

function matchesSearch(haystack: (string | null | undefined)[], search?: string): boolean {
  if (!search) return true;
  const needle = search.trim().toLowerCase();
  if (!needle) return true;
  return haystack.some((value) => (value ?? '').toLowerCase().includes(needle));
}

function bySortOrder(a: { sort_order: number }, b: { sort_order: number }): number {
  return a.sort_order - b.sort_order;
}

/* ------------------------------------------------------------------ */
/* Public content                                                      */
/* ------------------------------------------------------------------ */

export function getSiteInfo(): SiteInfo {
  return { ...getDemoState().siteInfo };
}

export function listServices(params: ServiceListParams = {}): Paginated<Service> {
  const { page = 1, page_size: pageSize = 20, search } = params;
  const items = getDemoState()
    .services.filter((service) => service.is_published)
    .filter((service) => matchesSearch([service.title, service.summary, service.description], search))
    .sort(bySortOrder);
  return paginate(items, page, pageSize);
}

export function getService(id: number): Service {
  const service = getDemoState().services.find((item) => item.id === id);
  if (!service) throw new DemoApiError(404, 'Service not found');
  return { ...service };
}

export function listCategories(): ProductCategory[] {
  return getDemoState().categories.map((item) => ({ ...item })).sort(bySortOrder);
}

export function listProducts(params: ProductListParams = {}): Paginated<Product> {
  const { page = 1, page_size: pageSize = 20, search, category_id, category_code } = params;
  const items = getDemoState()
    .products.filter((product) => product.is_published)
    .filter((product) => (category_id === undefined ? true : product.category_id === category_id))
    .filter((product) =>
      category_code === undefined ? true : product.category_code === category_code,
    )
    .filter((product) => matchesSearch([product.name, product.description, product.category_name], search));
  return paginate(items, page, pageSize);
}

export function getProduct(id: number): Product {
  const product = getDemoState().products.find((item) => item.id === id);
  if (!product) throw new DemoApiError(404, 'Product not found');
  return { ...product };
}

export function listStations(params: StationListParams = {}): Paginated<Station> {
  const {
    page = 1,
    page_size: pageSize = 20,
    search,
    city,
    region,
    verification_status,
  } = params;
  const items = getDemoState()
    .stations.filter((station) => station.is_published)
    .filter((station) => (city ? station.city === city : true))
    .filter((station) => (region ? station.region === region : true))
    .filter((station) =>
      verification_status === undefined ? true : station.verification_status === verification_status,
    )
    .filter((station) => matchesSearch([station.name, station.address, station.city, station.region], search));
  return paginate(items, page, pageSize);
}

export function getStation(id: number): Station {
  const station = getDemoState().stations.find((item) => item.id === id);
  if (!station) throw new DemoApiError(404, 'Station not found');
  return { ...station };
}

export function listNews(params: NewsListParams = {}): Paginated<NewsArticle> {
  const { page = 1, page_size: pageSize = 20, search } = params;
  const items = getDemoState()
    .news.filter((article) => article.is_published)
    .filter((article) => matchesSearch([article.title, article.summary, article.content], search))
    .sort((a, b) => (b.published_at ?? b.created_at).localeCompare(a.published_at ?? a.created_at));
  return paginate(items, page, pageSize);
}

export function getNewsBySlug(slug: string): NewsArticle {
  const article = getDemoState().news.find((item) => item.slug === slug && item.is_published);
  if (!article) throw new DemoApiError(404, 'News article not found');
  return { ...article };
}

/* ------------------------------------------------------------------ */
/* Public forms                                                        */
/* ------------------------------------------------------------------ */

export function submitRequest(payload: RequestPayload): RequestAccepted {
  const created = updateDemoState((draft) => {
    const id = draft.inquiries.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    const timestamp = nowIso();
    const inquiry: Inquiry = {
      id,
      type: payload.type,
      status: 'NEW',
      contact_name: payload.contact_name,
      company_name: payload.company_name || null,
      phone: payload.phone,
      email: payload.email,
      product_type: payload.product_type || null,
      quantity: payload.quantity ?? null,
      message: payload.message || null,
      cargo_description: payload.cargo_description || null,
      pickup_location: payload.pickup_location || null,
      destination: payload.destination || null,
      extra_info: payload.extra_info || null,
      created_at: timestamp,
      updated_at: timestamp,
    };
    draft.inquiries.unshift(inquiry);
    draft.inquiryNotes[id] = '';
    draft.inquiryHistory[id] = [];
    return inquiry;
  });
  return {
    id: created.id,
    type: created.type,
    status: created.status,
    created_at: created.created_at,
    message: 'Заявка принята',
  };
}

export function submitContact(payload: ContactPayload): ContactAccepted {
  const created = updateDemoState((draft) => {
    const id = draft.messages.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    const message: ContactMessage = {
      id,
      name: payload.name,
      email: payload.email,
      phone: payload.phone || null,
      subject: payload.subject || null,
      message: payload.message,
      is_read: false,
      created_at: nowIso(),
    };
    draft.messages.unshift(message);
    return message;
  });
  return {
    id: created.id,
    created_at: created.created_at,
    message: 'Сообщение отправлено',
  };
}

/* ------------------------------------------------------------------ */
/* Auth                                                                */
/* ------------------------------------------------------------------ */

export function demoLogin(email: string, password: string): AuthResponse {
  const normalized = email.trim().toLowerCase();
  let user: User | undefined;
  if (normalized === DEMO_ADMIN.email && password === DEMO_ADMIN.password) {
    user = getDemoState().users.find((item) => item.email === DEMO_ADMIN.email);
  } else if (normalized === DEMO_EDITOR.email && password === DEMO_EDITOR.password) {
    user = getDemoState().users.find((item) => item.email === DEMO_EDITOR.email);
  }
  if (!user) {
    throw new DemoApiError(401, 'Invalid email or password');
  }
  return {
    access_token: `demo.${normalized}.${Date.now()}`,
    refresh_token: `demo-refresh.${normalized}.${Date.now()}`,
    token_type: 'bearer',
    expires_in: 1800,
    user: { ...user },
  };
}

/**
 * Resolves the currently signed-in demo user.
 *
 * The demo access token embeds the account email, so the session resolves to that
 * account — an EDITOR session must never be upgraded to ADMIN. Mirrors the live
 * `/auth/me` behaviour, including the 401 when no session exists.
 */
export function demoCurrentUser(): User {
  const state = getDemoState();
  const token = tokenStorage.getAccessToken();
  if (!token) throw new DemoApiError(401, 'Not authenticated');
  const email = token.startsWith('demo.') ? token.split('.')[1] : undefined;
  const stored = tokenStorage.getUser();
  const user =
    (email ? state.users.find((item) => item.email === email) : undefined) ??
    (stored ? state.users.find((item) => item.id === stored.id) : undefined);
  if (!user) throw new DemoApiError(401, 'Not authenticated');
  return { ...user };
}

/* ------------------------------------------------------------------ */
/* Admin                                                               */
/* ------------------------------------------------------------------ */

/**
 * Guards the ADMIN-only user management operations, mirroring the backend rule
 * that `/admin/users` is reserved for the ADMIN role.
 */
function requireDemoAdmin(): User {
  const current = demoCurrentUser();
  if (current.role !== 'ADMIN') {
    throw new DemoApiError(403, 'Insufficient permissions');
  }
  return current;
}

function monthKey(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(0, 7);
  return `${date.getUTCFullYear()}-${`${date.getUTCMonth() + 1}`.padStart(2, '0')}`;
}

export function getDashboard(): DashboardData {
  const state = getDemoState();
  const inquiries = state.inquiries;
  const messages = state.messages;

  const byType: Record<InquiryType, number> = { WHOLESALE: 0, LOGISTICS: 0, GENERAL: 0 };
  const byStatus: Record<InquiryStatus, number> = { NEW: 0, IN_PROGRESS: 0, COMPLETED: 0, REJECTED: 0 };
  inquiries.forEach((item) => {
    byType[item.type] += 1;
    byStatus[item.status] += 1;
  });

  const monthly = new Map<string, { total: number; wholesale: number; logistics: number; general: number }>();
  const now = new Date();
  for (let offset = 5; offset >= 0; offset -= 1) {
    const cursor = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1));
    const key = `${cursor.getUTCFullYear()}-${`${cursor.getUTCMonth() + 1}`.padStart(2, '0')}`;
    monthly.set(key, { total: 0, wholesale: 0, logistics: 0, general: 0 });
  }
  inquiries.forEach((item) => {
    const key = monthKey(item.created_at);
    const bucket = monthly.get(key);
    if (!bucket) return;
    bucket.total += 1;
    if (item.type === 'WHOLESALE') bucket.wholesale += 1;
    if (item.type === 'LOGISTICS') bucket.logistics += 1;
    if (item.type === 'GENERAL') bucket.general += 1;
  });

  return {
    total_inquiries: inquiries.length,
    new_inquiries: byStatus.NEW,
    in_progress_inquiries: byStatus.IN_PROGRESS,
    completed_inquiries: byStatus.COMPLETED,
    rejected_inquiries: byStatus.REJECTED,
    total_messages: messages.length,
    unread_messages: messages.filter((item) => !item.is_read).length,
    total_stations: state.stations.length,
    total_products: state.products.length,
    total_services: state.services.length,
    total_news: state.news.length,
    inquiries_by_type: byType,
    inquiries_by_status: byStatus,
    monthly_trend: Array.from(monthly.entries()).map(([month, value]) => ({ month, ...value })),
    recent_inquiries: inquiries
      .slice()
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, 5)
      .map((item) => ({
        id: item.id,
        type: item.type,
        contact_name: item.contact_name,
        company_name: item.company_name,
        status: item.status,
        created_at: item.created_at,
      })),
    recent_messages: messages
      .slice()
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, 5)
      .map((item) => ({
        id: item.id,
        name: item.name,
        subject: item.subject,
        is_read: item.is_read,
        created_at: item.created_at,
      })),
  };
}

export function adminListStations(params: StationListParams = {}): Paginated<Station> {
  const { page = 1, page_size: pageSize = 20, search, city, region, is_published, verification_status } =
    params;
  const items = getDemoState()
    .stations.filter((station) => (is_published === undefined ? true : station.is_published === is_published))
    .filter((station) => (city ? station.city === city : true))
    .filter((station) => (region ? station.region === region : true))
    .filter((station) =>
      verification_status === undefined ? true : station.verification_status === verification_status,
    )
    .filter((station) => matchesSearch([station.name, station.address, station.city, station.region], search));
  return paginate(items, page, pageSize);
}

export function adminCreateStation(payload: StationPayload): Station {
  const created = updateDemoState((draft) => {
    const id = draft.stations.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    const timestamp = nowIso();
    const station: Station = {
      id,
      name: payload.name ?? 'Новая станция',
      address: payload.address ?? '',
      city: payload.city ?? '',
      region: payload.region ?? '',
      latitude: payload.latitude ?? null,
      longitude: payload.longitude ?? null,
      description: payload.description ?? null,
      image_url: payload.image_url ?? null,
      verification_status: payload.verification_status ?? 'PENDING',
      is_published: payload.is_published ?? false,
      created_at: timestamp,
      updated_at: timestamp,
      is_demo: true,
    };
    draft.stations.unshift(station);
    return station;
  });
  return { ...created };
}

export function adminUpdateStation(id: number, payload: StationPayload): Station {
  const updated = updateDemoState((draft) => {
    const station = draft.stations.find((item) => item.id === id);
    if (!station) throw new DemoApiError(404, 'Station not found');
    Object.assign(station, payload, { updated_at: nowIso() });
    return station;
  });
  return { ...updated };
}

export function adminDeleteStation(id: number): void {
  updateDemoState((draft) => {
    const index = draft.stations.findIndex((item) => item.id === id);
    if (index === -1) throw new DemoApiError(404, 'Station not found');
    draft.stations.splice(index, 1);
  });
}

export function adminListProducts(params: ProductListParams = {}): Paginated<Product> {
  const { page = 1, page_size: pageSize = 20, search, category_id, category_code, is_published } = params;
  const items = getDemoState()
    .products.filter((product) => (is_published === undefined ? true : product.is_published === is_published))
    .filter((product) => (category_id === undefined ? true : product.category_id === category_id))
    .filter((product) => (category_code === undefined ? true : product.category_code === category_code))
    .filter((product) => matchesSearch([product.name, product.description, product.category_name], search));
  return paginate(items, page, pageSize);
}

export function adminCreateProduct(payload: ProductPayload): Product {
  const created = updateDemoState((draft) => {
    const id = draft.products.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    const timestamp = nowIso();
    const category = draft.categories.find((item) => item.id === payload.category_id);
    const product: Product = {
      id,
      name: payload.name ?? 'Новый продукт',
      slug: payload.slug ?? `product-${id}`,
      category_id: payload.category_id ?? null,
      category_code: payload.category_code ?? category?.code ?? null,
      category_name: category?.name ?? null,
      description: payload.description ?? '',
      image_url: payload.image_url ?? null,
      specs: payload.specs ?? {},
      is_published: payload.is_published ?? false,
      created_at: timestamp,
      updated_at: timestamp,
      is_demo: true,
    };
    draft.products.unshift(product);
    return product;
  });
  return { ...created };
}

export function adminUpdateProduct(id: number, payload: ProductPayload): Product {
  const updated = updateDemoState((draft) => {
    const product = draft.products.find((item) => item.id === id);
    if (!product) throw new DemoApiError(404, 'Product not found');
    Object.assign(product, payload, { updated_at: nowIso() });
    if (payload.category_id !== undefined) {
      const category = draft.categories.find((item) => item.id === payload.category_id);
      if (category) {
        product.category_code = category.code;
        product.category_name = category.name;
      }
    }
    return product;
  });
  return { ...updated };
}

export function adminDeleteProduct(id: number): void {
  updateDemoState((draft) => {
    const index = draft.products.findIndex((item) => item.id === id);
    if (index === -1) throw new DemoApiError(404, 'Product not found');
    draft.products.splice(index, 1);
  });
}

export function adminListCategories(): ProductCategory[] {
  return listCategories();
}

export function adminCreateCategory(payload: ProductCategoryPayload): ProductCategory {
  const created = updateDemoState((draft) => {
    const id = draft.categories.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    const category: ProductCategory = {
      id,
      name: payload.name ?? 'Новая категория',
      slug: payload.slug ?? `category-${id}`,
      code: payload.code ?? `CAT_${id}`,
      description: payload.description ?? null,
      sort_order: payload.sort_order ?? draft.categories.length + 1,
    };
    draft.categories.push(category);
    return category;
  });
  return { ...created };
}

export function adminUpdateCategory(id: number, payload: ProductCategoryPayload): ProductCategory {
  const updated = updateDemoState((draft) => {
    const category = draft.categories.find((item) => item.id === id);
    if (!category) throw new DemoApiError(404, 'Category not found');
    Object.assign(category, payload);
    return category;
  });
  return { ...updated };
}

export function adminDeleteCategory(id: number): void {
  updateDemoState((draft) => {
    const index = draft.categories.findIndex((item) => item.id === id);
    if (index === -1) throw new DemoApiError(404, 'Category not found');
    draft.categories.splice(index, 1);
  });
}

export function adminListServices(params: ServiceListParams = {}): Paginated<Service> {
  const { page = 1, page_size: pageSize = 20, search, is_published } = params;
  const items = getDemoState()
    .services.filter((service) => (is_published === undefined ? true : service.is_published === is_published))
    .filter((service) => matchesSearch([service.title, service.summary, service.description], search))
    .sort(bySortOrder);
  return paginate(items, page, pageSize);
}

export function adminCreateService(payload: ServicePayload): Service {
  const created = updateDemoState((draft) => {
    const id = draft.services.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    const timestamp = nowIso();
    const service: Service = {
      id,
      title: payload.title ?? 'Новая услуга',
      slug: payload.slug ?? `service-${id}`,
      summary: payload.summary ?? '',
      description: payload.description ?? '',
      image_url: payload.image_url ?? null,
      cta_text: payload.cta_text ?? null,
      cta_url: payload.cta_url ?? null,
      sort_order: payload.sort_order ?? draft.services.length + 1,
      is_published: payload.is_published ?? false,
      created_at: timestamp,
      updated_at: timestamp,
      is_demo: true,
    };
    draft.services.push(service);
    return service;
  });
  return { ...created };
}

export function adminUpdateService(id: number, payload: ServicePayload): Service {
  const updated = updateDemoState((draft) => {
    const service = draft.services.find((item) => item.id === id);
    if (!service) throw new DemoApiError(404, 'Service not found');
    Object.assign(service, payload, { updated_at: nowIso() });
    return service;
  });
  return { ...updated };
}

export function adminDeleteService(id: number): void {
  updateDemoState((draft) => {
    const index = draft.services.findIndex((item) => item.id === id);
    if (index === -1) throw new DemoApiError(404, 'Service not found');
    draft.services.splice(index, 1);
  });
}

export function adminListNews(params: NewsListParams = {}): Paginated<NewsArticle> {
  const { page = 1, page_size: pageSize = 20, search, is_published } = params;
  const items = getDemoState()
    .news.filter((article) => (is_published === undefined ? true : article.is_published === is_published))
    .filter((article) => matchesSearch([article.title, article.summary, article.content], search));
  return paginate(items, page, pageSize);
}

export function adminCreateNews(payload: NewsPayload): NewsArticle {
  const created = updateDemoState((draft) => {
    const id = draft.news.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    const timestamp = nowIso();
    const article: NewsArticle = {
      id,
      title: payload.title ?? 'Новая новость',
      slug: payload.slug ?? `news-${id}`,
      summary: payload.summary ?? '',
      content: payload.content ?? '',
      image_url: payload.image_url ?? null,
      is_published: payload.is_published ?? false,
      published_at: payload.published_at ?? (payload.is_published ? timestamp : null),
      created_at: timestamp,
      updated_at: timestamp,
      is_demo: true,
    };
    draft.news.unshift(article);
    return article;
  });
  return { ...created };
}

export function adminUpdateNews(id: number, payload: NewsPayload): NewsArticle {
  const updated = updateDemoState((draft) => {
    const article = draft.news.find((item) => item.id === id);
    if (!article) throw new DemoApiError(404, 'News article not found');
    Object.assign(article, payload, { updated_at: nowIso() });
    return article;
  });
  return { ...updated };
}

export function adminDeleteNews(id: number): void {
  updateDemoState((draft) => {
    const index = draft.news.findIndex((item) => item.id === id);
    if (index === -1) throw new DemoApiError(404, 'News article not found');
    draft.news.splice(index, 1);
  });
}

export function adminListRequests(params: InquiryListParams = {}): Paginated<Inquiry> {
  const { page = 1, page_size: pageSize = 20, search, type, status, date_from, date_to } = params;
  const from = date_from ? new Date(`${date_from}T00:00:00.000Z`).getTime() : null;
  const to = date_to ? new Date(`${date_to}T23:59:59.999Z`).getTime() : null;
  const items = getDemoState()
    .inquiries.filter((item) => (type ? item.type === type : true))
    .filter((item) => (status ? item.status === status : true))
    .filter((item) => {
      const created = new Date(item.created_at).getTime();
      if (from !== null && created < from) return false;
      if (to !== null && created > to) return false;
      return true;
    })
    .filter((item) =>
      matchesSearch(
        [item.contact_name, item.company_name, item.phone, item.email, item.product_type, item.message],
        search,
      ),
    );
  return paginate(items, page, pageSize);
}

export function adminGetRequest(id: number): InquiryDetail {
  const state = getDemoState();
  const inquiry = state.inquiries.find((item) => item.id === id);
  if (!inquiry) throw new DemoApiError(404, 'Inquiry not found');
  return {
    ...inquiry,
    notes: state.inquiryNotes[id] ?? '',
    history: state.inquiryHistory[id] ?? [],
  };
}

export function adminUpdateRequestStatus(id: number, payload: StatusUpdatePayload): Inquiry {
  const updated = updateDemoState((draft) => {
    const inquiry = draft.inquiries.find((item) => item.id === id);
    if (!inquiry) throw new DemoApiError(404, 'Inquiry not found');
    const fromStatus = inquiry.status;
    inquiry.status = payload.status;
    inquiry.updated_at = nowIso();
    const history = draft.inquiryHistory[id] ?? [];
    const entryId = history.reduce((max, entry) => Math.max(max, entry.id), 0) + 1;
    history.push({
      id: entryId,
      from_status: fromStatus,
      to_status: payload.status,
      note: payload.note ?? null,
      changed_by_id: 1,
      changed_by_name: 'Демо Администратор',
      created_at: inquiry.updated_at,
    });
    draft.inquiryHistory[id] = history;
    return inquiry;
  });
  return { ...updated };
}

export function adminAddRequestNote(id: number, note: string): Inquiry {
  const updated = updateDemoState((draft) => {
    const inquiry = draft.inquiries.find((item) => item.id === id);
    if (!inquiry) throw new DemoApiError(404, 'Inquiry not found');
    const existing = draft.inquiryNotes[id] ?? '';
    draft.inquiryNotes[id] = existing ? `${existing}\n${note}` : note;
    inquiry.updated_at = nowIso();
    return inquiry;
  });
  return { ...updated };
}

export function adminListRequestHistory(id: number): InquiryHistoryEntry[] {
  return (getDemoState().inquiryHistory[id] ?? []).map((entry) => ({ ...entry }));
}

export function adminListMessages(params: MessageListParams = {}): Paginated<ContactMessage> {
  const { page = 1, page_size: pageSize = 20, search, is_read } = params;
  const items = getDemoState()
    .messages.filter((message) => (is_read === undefined ? true : message.is_read === is_read))
    .filter((message) =>
      matchesSearch([message.name, message.email, message.subject, message.message, message.phone], search),
    );
  return paginate(items, page, pageSize);
}

export function adminUpdateMessage(id: number, isRead: boolean): ContactMessage {
  const updated = updateDemoState((draft) => {
    const message = draft.messages.find((item) => item.id === id);
    if (!message) throw new DemoApiError(404, 'Message not found');
    message.is_read = isRead;
    return message;
  });
  return { ...updated };
}

export function adminDeleteMessage(id: number): void {
  updateDemoState((draft) => {
    const index = draft.messages.findIndex((item) => item.id === id);
    if (index === -1) throw new DemoApiError(404, 'Message not found');
    draft.messages.splice(index, 1);
  });
}

export function adminListUsers(params: UserListParams = {}): Paginated<User> {
  requireDemoAdmin();
  const { page = 1, page_size: pageSize = 20, search, role } = params;
  const items = getDemoState()
    .users.filter((user) => (role ? user.role === role : true))
    .filter((user) => matchesSearch([user.full_name, user.email], search));
  return paginate(items, page, pageSize);
}

export function adminCreateUser(payload: UserCreatePayload): User {
  requireDemoAdmin();
  const created = updateDemoState((draft) => {
    const exists = draft.users.some(
      (user) => user.email.toLowerCase() === payload.email.trim().toLowerCase(),
    );
    if (exists) throw new DemoApiError(400, 'User with this email already exists');
    const id = draft.users.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    const user: User = {
      id,
      email: payload.email.trim(),
      full_name: payload.full_name,
      role: payload.role,
      is_active: payload.is_active,
      created_at: nowIso(),
    };
    draft.users.push(user);
    return user;
  });
  return { ...created };
}

export function adminUpdateUser(id: number, payload: UserUpdatePayload): User {
  requireDemoAdmin();
  const updated = updateDemoState((draft) => {
    const user = draft.users.find((item) => item.id === id);
    if (!user) throw new DemoApiError(404, 'User not found');
    if (payload.email !== undefined) user.email = payload.email.trim();
    if (payload.full_name !== undefined) user.full_name = payload.full_name;
    if (payload.role !== undefined) user.role = payload.role;
    if (payload.is_active !== undefined) user.is_active = payload.is_active;
    return user;
  });
  return { ...updated };
}

export function adminDeleteUser(id: number, currentUserId: number): void {
  requireDemoAdmin();
  updateDemoState((draft) => {
    if (id === currentUserId) {
      throw new DemoApiError(400, 'You cannot delete your own account');
    }
    const index = draft.users.findIndex((item) => item.id === id);
    if (index === -1) throw new DemoApiError(404, 'User not found');
    draft.users.splice(index, 1);
  });
}

export function adminResetUserPassword(id: number, newPassword: string): void {
  requireDemoAdmin();
  updateDemoState((draft) => {
    const user = draft.users.find((item) => item.id === id);
    if (!user) throw new DemoApiError(404, 'User not found');
    if (newPassword.length < 8) {
      throw new DemoApiError(422, 'Password must be at least 8 characters long');
    }
  });
}

export function adminGetSettings(): SiteInfo {
  return getSiteInfo();
}

export function adminUpdateSettings(payload: Partial<SiteInfo>): SiteInfo {
  const updated = updateDemoState((draft) => {
    Object.assign(draft.siteInfo, payload);
    return draft.siteInfo;
  });
  return { ...updated };
}

export function adminUpload(file: File): UploadResult {
  const name = file.name || 'upload';
  const extension = name.includes('.') ? name.slice(name.lastIndexOf('.') + 1).toLowerCase() : 'bin';
  return {
    id: Date.now(),
    filename: `demo-${name}`,
    url: `/media/uploads/demo-${name}`,
    content_type: file.type || `image/${extension}`,
    size_bytes: file.size,
  };
}
