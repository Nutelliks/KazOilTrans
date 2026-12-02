import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { UseMutationResult } from '@tanstack/react-query';

export interface CrudOptions<T, TCreate, TUpdate> {
  create: (payload: TCreate) => Promise<T>;
  update: (variables: { id: number; payload: TUpdate }) => Promise<T>;
  remove: (id: number) => Promise<void>;
  /** Query key prefixes that must be invalidated after a successful mutation. */
  invalidationKeys: readonly (readonly string[])[];
}

export interface CrudMutations<T, TCreate, TUpdate> {
  create: UseMutationResult<T, Error, TCreate>;
  update: UseMutationResult<T, Error, { id: number; payload: TUpdate }>;
  remove: UseMutationResult<void, Error, number>;
}

/**
 * Generic create/update/delete mutations bound to a set of query keys.
 * Keeps the admin screens free of repetitive mutation boilerplate.
 */
export function useCrudMutations<T, TCreate, TUpdate>(
  options: CrudOptions<T, TCreate, TUpdate>,
): CrudMutations<T, TCreate, TUpdate> {
  const queryClient = useQueryClient();

  const invalidate = () => {
    options.invalidationKeys.forEach((queryKey) => {
      void queryClient.invalidateQueries({ queryKey: [...queryKey] });
    });
  };

  const create = useMutation({
    mutationFn: options.create,
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: options.update,
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: options.remove,
    onSuccess: invalidate,
  });

  return { create, update, remove };
}
