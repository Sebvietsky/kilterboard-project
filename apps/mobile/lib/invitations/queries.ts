import {
  useMutation,
  useQuery,
  useQueryClient,
  UseQueryResult,
} from '@tanstack/react-query';
import { api } from '../api/client';
import type { Invitation, InvitationCreated } from './types';

export const invitationKeys = {
  all: ['invitations'] as const,
};

export function useInvitations(): UseQueryResult<Invitation[], Error> {
  return useQuery({
    queryKey: invitationKeys.all,
    queryFn: () => api.get<Invitation[]>('/admin/invitations'),
  });
}

export function useCreateInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (email: string) =>
      api.post<InvitationCreated>('/admin/invitations', { email }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: invitationKeys.all });
    },
  });
}

// onSettled : après un 404 (déjà utilisé entre-temps), la liste se relit.
export function useRevokeInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/admin/invitations/${id}`),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: invitationKeys.all });
    },
  });
}
