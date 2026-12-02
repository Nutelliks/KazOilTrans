import { isDemoMode } from '@/lib/env';
import * as demo from '@/lib/demo/api';
import { http } from './http';
import type {
  NewsArticle,
  NewsListParams,
  Paginated,
  Product,
  ProductCategory,
  ProductListParams,
  Service,
  ServiceListParams,
  SiteInfo,
  Station,
  StationListParams,
} from '@/types';

/** Public read-only content endpoints (see `docs/API_CONTRACT.md` §4). */
export const contentService = {
  getSiteInfo(): Promise<SiteInfo> {
    if (isDemoMode()) return Promise.resolve(demo.getSiteInfo());
    return http.get<SiteInfo>('/site-info');
  },

  listServices(params: ServiceListParams = {}): Promise<Paginated<Service>> {
    if (isDemoMode()) return Promise.resolve(demo.listServices(params));
    return http.get<Paginated<Service>>('/services', { ...params });
  },

  getService(id: number): Promise<Service> {
    if (isDemoMode()) return Promise.resolve(demo.getService(id));
    return http.get<Service>(`/services/${id}`);
  },

  listCategories(): Promise<ProductCategory[]> {
    if (isDemoMode()) return Promise.resolve(demo.listCategories());
    return http.get<ProductCategory[]>('/product-categories');
  },

  listProducts(params: ProductListParams = {}): Promise<Paginated<Product>> {
    if (isDemoMode()) return Promise.resolve(demo.listProducts(params));
    return http.get<Paginated<Product>>('/products', { ...params });
  },

  getProduct(id: number): Promise<Product> {
    if (isDemoMode()) return Promise.resolve(demo.getProduct(id));
    return http.get<Product>(`/products/${id}`);
  },

  listStations(params: StationListParams = {}): Promise<Paginated<Station>> {
    if (isDemoMode()) return Promise.resolve(demo.listStations(params));
    return http.get<Paginated<Station>>('/stations', { ...params });
  },

  getStation(id: number): Promise<Station> {
    if (isDemoMode()) return Promise.resolve(demo.getStation(id));
    return http.get<Station>(`/stations/${id}`);
  },

  listNews(params: NewsListParams = {}): Promise<Paginated<NewsArticle>> {
    if (isDemoMode()) return Promise.resolve(demo.listNews(params));
    return http.get<Paginated<NewsArticle>>('/news', { ...params });
  },

  getNewsBySlug(slug: string): Promise<NewsArticle> {
    if (isDemoMode()) return Promise.resolve(demo.getNewsBySlug(slug));
    return http.get<NewsArticle>(`/news/${encodeURIComponent(slug)}`);
  },
};
