import {
  useInfiniteQuery,
  UseInfiniteQueryResult,
  useMutation,
  useQuery,
  useQueryClient,
  UseQueryResult,
} from '@tanstack/react-query';
import {
  Ascent,
  AscentStatus,
  LogAscentInput,
  MyAscent,
  MyAscentHistoryItem,
  MyProject,
  UpdateAscentInput,
} from './types';
import { api } from '../api/client';
import { boulderKeys } from '../boulders/keys';
import type { PaginatedResponse } from '../boulders/types';
import { sessionKeys } from '../sessions/keys';
import { userKeys } from '../users/keys';
import { ascentKeys } from './keys';

export function useLogAscent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ comment, visibility, ...ascent }: LogAscentInput) => {
      const created = await api.post<Ascent>('/ascents', ascent);
      if (comment?.trim()) {
        await api.post(`/ascents/${created.id}/notes`, {
          content: comment.trim(),
          visibility: visibility ?? 'PRIVATE',
        });
      }
      return created;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: boulderKeys.detail(variables.boulderId),
      });
      queryClient.invalidateQueries({
        queryKey: boulderKeys.lists(),
      });
      queryClient.invalidateQueries({
        queryKey: ascentKeys.byBoulder(variables.boulderId),
      });
      // Logger une ascension ouvre un projet ou en referme un : la liste de
      // Library est périmée dans les deux cas.
      queryClient.invalidateQueries({
        queryKey: ascentKeys.myProjects(),
      });
      queryClient.invalidateQueries({ queryKey: ascentKeys.myHistory() });
      // Le serveur rattache l'ascension à la session active : la liste des
      // blocs de l'écran Session est périmée.
      queryClient.invalidateQueries({ queryKey: sessionKeys.all });
      // Une ligne d'ascension de plus : le compteur « Ascents » du profil
      // aussi. `all` et non `me` : son propre profil peut aussi être en cache
      // sous son username.
      queryClient.invalidateQueries({ queryKey: userKeys.all });
    },
  });
}

/**
 * Enregistre une séance sur un projet, ou le clôt en envoi.
 *
 * Même forme que useLogAscent : la note passe par une ressource séparée
 * (POST /ascents/:id/notes), donc deux appels enchaînés. Le commentaire est
 * envoyé APRÈS le PATCH — si le PATCH échoue, aucune note orpheline ne reste
 * accrochée à une ascension qui n'a pas bougé.
 */
export function useUpdateAscent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      ascentId,
      boulderId: _boulderId,
      comment,
      visibility,
      ...patch
    }: UpdateAscentInput) => {
      const updated = await api.patch<Ascent>(`/ascents/${ascentId}`, patch);
      if (comment?.trim()) {
        await api.post(`/ascents/${ascentId}/notes`, {
          content: comment.trim(),
          visibility: visibility ?? 'PRIVATE',
        });
      }
      return updated;
    },
    // onSettled et non onSuccess : après un échec aussi, l'écran relit l'état.
    // Un 409 dit que l'ascension n'est plus un projet (complétion renvoyée
    // après une réponse perdue) : relire montre l'envoi déjà enregistré au
    // lieu de laisser un bouton qui échoue. Même règle que Start et End.
    onSettled: (_data, _error, variables) => {
      // Le détail du bloc porte le compteur d'ascensions et les commentaires
      // publics ; la liste, le statut ; myProjects, la ligne du projet — qui
      // en sort quand on le clôt.
      queryClient.invalidateQueries({
        queryKey: boulderKeys.detail(variables.boulderId),
      });
      queryClient.invalidateQueries({ queryKey: boulderKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: ascentKeys.byBoulder(variables.boulderId),
      });
      queryClient.invalidateQueries({ queryKey: ascentKeys.myProjects() });
      // La complétion change le statut de la ligne dans l'historique.
      queryClient.invalidateQueries({ queryKey: ascentKeys.myHistory() });
      // Une séance ou une complétion rattache le projet à la session active.
      queryClient.invalidateQueries({ queryKey: sessionKeys.all });
    },
  });
}

export function fetchMyAscentsOnBoulder(
  boulderId: number,
): Promise<MyAscent[]> {
  return api.get<MyAscent[]>(`/ascents/me/${boulderId}`);
}

export function useMyAscentsOnBoulder(
  boulderId: number,
): UseQueryResult<MyAscent[], Error> {
  return useQuery({
    enabled: Number.isFinite(boulderId),
    queryKey: ascentKeys.byBoulder(boulderId),
    queryFn: () => fetchMyAscentsOnBoulder(boulderId),
  });
}

export function fetchMyProjects(): Promise<MyProject[]> {
  return api.get<MyProject[]>('/users/me/projects');
}

// Route dans le module Users côté backend, mais query rangée ici : la donnée
// EST une ascension, et sa clé descend de ascentKeys — c'est l'invalidation
// qui doit rester cohérente, pas le préfixe d'URL.
// Non paginé côté serveur, d'où un useQuery simple.
export function useMyProjects(): UseQueryResult<MyProject[], Error> {
  return useQuery({
    queryKey: ascentKeys.myProjects(),
    queryFn: fetchMyProjects,
  });
}

export function fetchMyAscents(
  page: number,
  limit: number,
): Promise<PaginatedResponse<MyAscentHistoryItem>> {
  return api.get<PaginatedResponse<MyAscentHistoryItem>>(
    `/ascents/me?page=${page}&limit=${limit}`,
  );
}

export const RECENT_ASCENTS_COUNT = 5;

// Aperçu du profil : la première page seulement, sans pagination. `total`
// est gardé pour savoir s'il y a plus à voir.
// `enabled` : la route ne sert que le profil courant. Un profil tiers monte le
// même composant, le hook doit donc pouvoir rester inactif.
export function useMyRecentAscents(
  enabled: boolean,
): UseQueryResult<PaginatedResponse<MyAscentHistoryItem>, Error> {
  return useQuery({
    enabled,
    queryKey: ascentKeys.myHistoryRecent(),
    queryFn: () => fetchMyAscents(1, RECENT_ASCENTS_COUNT),
  });
}

// Historique complet, chargé par pages au scroll.
export function useMyAscentsInfinite(): UseInfiniteQueryResult<
  MyAscentHistoryItem[],
  Error
> {
  return useInfiniteQuery({
    queryKey: ascentKeys.myHistoryList(),
    queryFn: ({ pageParam }) => fetchMyAscents(pageParam, 20),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.meta.page < lastPage.meta.totalPages
        ? lastPage.meta.page + 1
        : undefined,
    select: (data) => data.pages.flatMap((p) => p.data),
  });
}

export function deriveAvailableStatuses(ascents: MyAscent[]): AscentStatus[] {
  const hasAnyAscent = ascents.length > 0;
  const hasActiveProject = ascents.some((a) => a.status === 'PROJECT');

  // Un projet actif ne ferme plus le formulaire : il le réduit à PROJECT, où
  // l'écran bascule en gestion du projet en cours (enregistrer une séance ou
  // le clore). Renvoyer [] laissait l'utilisateur sans aucune action — le seul
  // chemin sans issue de l'app.
  if (hasActiveProject) return ['PROJECT'];
  if (hasAnyAscent) return ['SENT'];

  return ['FLASH', 'SENT', 'PROJECT'];
}
