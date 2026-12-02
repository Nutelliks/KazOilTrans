import { isDemoMode } from '@/lib/env';
import * as demo from '@/lib/demo/api';
import { http } from './http';
import type { ContactAccepted, ContactPayload, RequestAccepted, RequestPayload } from '@/types';

/** Public form endpoints (see `docs/API_CONTRACT.md` §5). */
export const formsService = {
  submitRequest(payload: RequestPayload): Promise<RequestAccepted> {
    if (isDemoMode()) return Promise.resolve(demo.submitRequest(payload));
    return http.post<RequestAccepted>('/requests', payload);
  },

  submitContact(payload: ContactPayload): Promise<ContactAccepted> {
    if (isDemoMode()) return Promise.resolve(demo.submitContact(payload));
    return http.post<ContactAccepted>('/contact', payload);
  },
};
