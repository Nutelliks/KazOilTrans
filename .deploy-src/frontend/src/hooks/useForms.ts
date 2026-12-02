import { useMutation } from '@tanstack/react-query';
import { formsService } from '@/services/forms';
import type { ContactPayload, RequestPayload } from '@/types';

export function useSubmitRequest() {
  return useMutation({
    mutationFn: (payload: RequestPayload) => formsService.submitRequest(payload),
  });
}

export function useSubmitContact() {
  return useMutation({
    mutationFn: (payload: ContactPayload) => formsService.submitContact(payload),
  });
}
