import 'reflect-metadata';
import { rejectedFields } from '../../../test/dto-validation';
import { CreateFeedbackDto } from './create-feedback.dto';

const valid = {
  kind: 'BUG',
  message: 'Le bouton Log ne répond plus',
  recentScreens: ['/explore', '/boulder/12'],
  recentErrors: [
    {
      method: 'POST',
      path: '/ascents',
      status: 500,
      at: '2026-12-09T10:00:00Z',
    },
    // Échec sans réponse (timeout) : pas de statut.
    { method: 'GET', path: '/boulders/12', at: '2026-12-09T10:00:05Z' },
  ],
  appVersion: '0.1.0',
  osVersion: '27.0',
};

describe('CreateFeedbackDto', () => {
  it('accepte un rapport complet, échec sans statut compris', async () => {
    await expect(rejectedFields(CreateFeedbackDto, valid)).resolves.toEqual([]);
  });

  it('accepte une idée', async () => {
    await expect(
      rejectedFields(CreateFeedbackDto, { ...valid, kind: 'IDEA' }),
    ).resolves.toEqual([]);
  });

  it('refuse un retour sans sorte, ou d’une sorte inconnue', async () => {
    const withoutKind: Record<string, unknown> = { ...valid };
    delete withoutKind.kind;
    await expect(
      rejectedFields(CreateFeedbackDto, withoutKind),
    ).resolves.toEqual(['kind']);
    await expect(
      rejectedFields(CreateFeedbackDto, { ...valid, kind: 'PRAISE' }),
    ).resolves.toEqual(['kind']);
  });

  it('accepte un rapport sans écran ni erreur', async () => {
    await expect(
      rejectedFields(CreateFeedbackDto, {
        ...valid,
        recentScreens: [],
        recentErrors: [],
      }),
    ).resolves.toEqual([]);
  });

  // Le message est la seule chose que le grimpeur écrit : sans lui, rien à
  // reproduire. Des espaces seuls ne comptent pas.
  it('refuse un message vide ou fait d’espaces', async () => {
    await expect(
      rejectedFields(CreateFeedbackDto, { ...valid, message: '   ' }),
    ).resolves.toEqual(['message']);
  });

  it('refuse un message de plus de 2 000 caractères', async () => {
    await expect(
      rejectedFields(CreateFeedbackDto, {
        ...valid,
        message: 'a'.repeat(2001),
      }),
    ).resolves.toEqual(['message']);
  });

  // Les tampons du mobile gardent 5 éléments : au-delà, ce n'est plus un
  // contexte de bug.
  it('refuse plus de 5 écrans ou plus de 5 erreurs', async () => {
    const error = valid.recentErrors[0];
    await expect(
      rejectedFields(CreateFeedbackDto, {
        ...valid,
        recentScreens: Array.from({ length: 6 }, (_, i) => `/s${i}`),
        recentErrors: Array.from({ length: 6 }, () => error),
      }),
    ).resolves.toEqual(['recentScreens', 'recentErrors']);
  });

  it('refuse une erreur mal formée', async () => {
    await expect(
      rejectedFields(CreateFeedbackDto, {
        ...valid,
        recentErrors: [{ method: 'TRACE', path: '/x', at: 'hier' }],
      }),
    ).resolves.toEqual(['recentErrors']);
  });
});
