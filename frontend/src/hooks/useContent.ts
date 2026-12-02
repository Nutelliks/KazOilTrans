import { useQuery } from '@tanstack/react-query';
import { contentService } from '@/services/content';
import type {
  NewsListParams,
  ProductListParams,
  ServiceListParams,
  StationListParams,
} from '@/types';

export const contentKeys = {
  siteInfo: ['site-info'] as const,
  services: (params: ServiceListParams) => ['services', params] as const,
  service: (id: number) => ['services', 'detail', id] as const,
  categories: ['product-categories'] as const,
  products: (params: ProductListParams) => ['products', params] as const,
  product: (id: number) => ['products', 'detail', id] as const,
  stations: (params: StationListParams) => ['stations', params] as const,
  station: (id: number) => ['stations', 'detail', id] as const,
  news: (params: NewsListParams) => ['news', params] as const,
  newsArticle: (slug: string) => ['news', 'detail', slug] as const,
};

export function useSiteInfo() {
  return useQuery({
    queryKey: contentKeys.siteInfo,
    queryFn: () => contentService.getSiteInfo(),
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}

export function useServices(params: ServiceListParams = {}) {
  return useQuery({
    queryKey: contentKeys.services(params),
    queryFn: () => contentService.listServices(params),
    staleTime: 60 * 1000,
  });
}

export function useService(id: number | null) {
  return useQuery({
    queryKey: contentKeys.service(id ?? 0),
    queryFn: () => contentService.getService(id as number),
    enabled: id !== null,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: contentKeys.categories,
    queryFn: () => contentService.listCategories(),
    staleTime: 5 * 60 * 1000,
  });
}

export function useProducts(params: ProductListParams = {}) {
  return useQuery({
    queryKey: contentKeys.products(params),
    queryFn: () => contentService.listProducts(params),
    staleTime: 60 * 1000,
  });
}

export function useProduct(id: number | null) {
  return useQuery({
    queryKey: contentKeys.product(id ?? 0),
    queryFn: () => contentService.getProduct(id as number),
    enabled: id !== null,
  });
}

export function useStations(params: StationListParams = {}) {
  return useQuery({
    queryKey: contentKeys.stations(params),
    queryFn: () => contentService.listStations(params),
    staleTime: 60 * 1000,
  });
}

export function useStation(id: number | null) {
  return useQuery({
    queryKey: contentKeys.station(id ?? 0),
    queryFn: () => contentService.getStation(id as number),
    enabled: id !== null,
  });
}

export function useNews(params: NewsListParams = {}) {
  return useQuery({
    queryKey: contentKeys.news(params),
    queryFn: () => contentService.listNews(params),
    staleTime: 60 * 1000,
  });
}

export function useNewsArticle(slug: string | undefined) {
  return useQuery({
    queryKey: contentKeys.newsArticle(slug ?? ''),
    queryFn: () => contentService.getNewsBySlug(slug as string),
    enabled: Boolean(slug),
  });
}
