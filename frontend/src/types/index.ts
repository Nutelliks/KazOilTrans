/**
 * TypeScript mirrors of `docs/API_CONTRACT.md`.
 * Field names, enum values and shapes MUST stay in sync with the backend.
 */

export type UserRole = 'ADMIN' | 'EDITOR';

export type InquiryType = 'WHOLESALE' | 'LOGISTICS' | 'GENERAL';

export type InquiryStatus = 'NEW' | 'IN_PROGRESS' | 'COMPLETED' | 'REJECTED';

export type VerificationStatus = 'VERIFIED' | 'UNVERIFIED' | 'PENDING';

export type FuelCategory =
  | 'DIESEL'
  | 'GASOLINE'
  | 'PETROL_95'
  | 'PETROL_92'
  | 'JET_A1'
  | 'LPG'
  | 'OIL'
  | 'OTHER';

export const USER_ROLES: UserRole[] = ['ADMIN', 'EDITOR'];

export const INQUIRY_TYPES: InquiryType[] = ['WHOLESALE', 'LOGISTICS', 'GENERAL'];

export const INQUIRY_STATUSES: InquiryStatus[] = ['NEW', 'IN_PROGRESS', 'COMPLETED', 'REJECTED'];

export const VERIFICATION_STATUSES: VerificationStatus[] = ['VERIFIED', 'UNVERIFIED', 'PENDING'];

export const FUEL_CATEGORIES: FuelCategory[] = [
  'DIESEL',
  'GASOLINE',
  'PETROL_95',
  'PETROL_92',
  'JET_A1',
  'LPG',
  'OIL',
  'OTHER',
];

/** Pagination envelope used by every list endpoint. */
export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  token_type: 'bearer';
  expires_in: number;
  user: User;
}

export interface SiteInfo {
  company_name: string;
  legal_name: string;
  director: string;
  registration_date: string;
  main_activity: string;
  activities: string[];
  mission: string;
  values: string[];
  phone: string;
  email: string;
  address: string;
  working_hours: string;
  map_latitude: number | null;
  map_longitude: number | null;
  disclaimer: string;
}

/** Optional localisation hints. The backend may omit them — always fall back to `title`. */
export interface LocalizedText {
  title_kk?: string | null;
  title_en?: string | null;
  name_kk?: string | null;
  name_en?: string | null;
  summary_kk?: string | null;
  summary_en?: string | null;
  description_kk?: string | null;
  description_en?: string | null;
  content_kk?: string | null;
  content_en?: string | null;
  cta_text_kk?: string | null;
  cta_text_en?: string | null;
}

export interface Service extends LocalizedText {
  id: number;
  title: string;
  slug: string;
  summary: string;
  description: string;
  image_url: string | null;
  cta_text: string | null;
  cta_url: string | null;
  sort_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
  is_demo?: boolean;
}

export interface ProductCategory extends LocalizedText {
  id: number;
  name: string;
  slug: string;
  code: string;
  description: string | null;
  sort_order: number;
}

export interface Product extends LocalizedText {
  id: number;
  name: string;
  slug: string;
  category_id: number | null;
  category_code: string | null;
  category_name: string | null;
  description: string;
  image_url: string | null;
  specs: Record<string, string>;
  is_published: boolean;
  created_at: string;
  updated_at: string;
  is_demo?: boolean;
}

export interface Station extends LocalizedText {
  id: number;
  name: string;
  address: string;
  city: string;
  region: string;
  latitude: number | null;
  longitude: number | null;
  description: string | null;
  image_url: string | null;
  verification_status: VerificationStatus;
  is_published: boolean;
  created_at: string;
  updated_at: string;
  is_demo?: boolean;
}

export interface NewsArticle extends LocalizedText {
  id: number;
  title: string;
  slug: string;
  summary: string;
  content: string;
  image_url: string | null;
  is_published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  is_demo?: boolean;
}

export interface Inquiry {
  id: number;
  type: InquiryType;
  status: InquiryStatus;
  contact_name: string;
  company_name: string | null;
  phone: string;
  email: string;
  product_type: string | null;
  quantity: number | null;
  message: string | null;
  cargo_description: string | null;
  pickup_location: string | null;
  destination: string | null;
  extra_info: string | null;
  created_at: string;
  updated_at: string;
}

export interface InquiryHistoryEntry {
  id: number;
  from_status: InquiryStatus | null;
  to_status: InquiryStatus;
  note: string | null;
  changed_by_id: number | null;
  changed_by_name: string | null;
  created_at: string;
}

export interface InquiryDetail extends Inquiry {
  notes: string;
  history: InquiryHistoryEntry[];
}

export interface ContactMessage {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  subject: string | null;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface DashboardData {
  total_inquiries: number;
  new_inquiries: number;
  in_progress_inquiries: number;
  completed_inquiries: number;
  rejected_inquiries: number;
  total_messages: number;
  unread_messages: number;
  total_stations: number;
  total_products: number;
  total_services: number;
  total_news: number;
  inquiries_by_type: Record<InquiryType, number>;
  inquiries_by_status: Record<InquiryStatus, number>;
  monthly_trend: MonthlyTrendPoint[];
  recent_inquiries: DashboardInquiry[];
  recent_messages: DashboardMessage[];
}

export interface MonthlyTrendPoint {
  month: string;
  total: number;
  wholesale: number;
  logistics: number;
  general: number;
}

export interface DashboardInquiry {
  id: number;
  type: InquiryType;
  contact_name: string;
  company_name: string | null;
  status: InquiryStatus;
  created_at: string;
}

export interface DashboardMessage {
  id: number;
  name: string;
  subject: string | null;
  is_read: boolean;
  created_at: string;
}

export interface UploadResult {
  id: number;
  filename: string;
  url: string;
  content_type: string;
  size_bytes: number;
}

export interface ApiErrorDetail {
  loc: (string | number)[];
  msg: string;
  type: string;
}

/* ------------------------------------------------------------------ */
/* Request / response payloads                                          */
/* ------------------------------------------------------------------ */

export interface RequestPayload {
  type: InquiryType;
  contact_name: string;
  company_name?: string;
  phone: string;
  email: string;
  product_type?: string;
  quantity?: number;
  message?: string;
  cargo_description?: string;
  pickup_location?: string;
  destination?: string;
  extra_info?: string;
}

export interface RequestAccepted {
  id: number;
  type: InquiryType;
  status: InquiryStatus;
  created_at: string;
  message: string;
}

export interface ContactPayload {
  name: string;
  email: string;
  phone?: string;
  subject?: string;
  message: string;
}

export interface ContactAccepted {
  id: number;
  created_at: string;
  message: string;
}

/* ------------------------------------------------------------------ */
/* List query parameters                                                */
/* ------------------------------------------------------------------ */

export interface ListParams {
  page?: number;
  page_size?: number;
  search?: string;
}

export interface ServiceListParams extends ListParams {
  is_published?: boolean;
}

export interface ProductListParams extends ListParams {
  category_id?: number;
  category_code?: string;
  is_published?: boolean;
}

export interface StationListParams extends ListParams {
  city?: string;
  region?: string;
  is_published?: boolean;
  verification_status?: VerificationStatus;
}

export interface NewsListParams extends ListParams {
  is_published?: boolean;
}

export interface InquiryListParams extends ListParams {
  type?: InquiryType;
  status?: InquiryStatus;
  date_from?: string;
  date_to?: string;
}

export interface MessageListParams extends ListParams {
  is_read?: boolean;
}

export interface UserListParams extends ListParams {
  role?: UserRole;
}

export interface StatusUpdatePayload {
  status: InquiryStatus;
  note?: string;
}

export interface NotePayload {
  note: string;
}

export interface MessagePatchPayload {
  is_read: boolean;
}

export interface UserCreatePayload {
  email: string;
  full_name: string;
  password: string;
  role: UserRole;
  is_active: boolean;
}

export interface UserUpdatePayload {
  email?: string;
  full_name?: string;
  password?: string;
  role?: UserRole;
  is_active?: boolean;
}

export interface ResetPasswordPayload {
  new_password: string;
}

/** Payload accepted by the admin CRUD endpoints (partial updates use `Partial`). */
export type StationPayload = Partial<
  Pick<
    Station,
    | 'name'
    | 'address'
    | 'city'
    | 'region'
    | 'latitude'
    | 'longitude'
    | 'description'
    | 'image_url'
    | 'verification_status'
    | 'is_published'
  >
>;

export type ProductPayload = Partial<
  Pick<
    Product,
    | 'name'
    | 'slug'
    | 'category_id'
    | 'category_code'
    | 'description'
    | 'image_url'
    | 'specs'
    | 'is_published'
  >
>;

export type ServicePayload = Partial<
  Pick<
    Service,
    'title' | 'slug' | 'summary' | 'description' | 'image_url' | 'cta_text' | 'cta_url' | 'sort_order' | 'is_published'
  >
>;

export type NewsPayload = Partial<
  Pick<NewsArticle, 'title' | 'slug' | 'summary' | 'content' | 'image_url' | 'is_published' | 'published_at'>
>;

export type ProductCategoryPayload = Partial<
  Pick<ProductCategory, 'name' | 'slug' | 'code' | 'description' | 'sort_order'>
>;
