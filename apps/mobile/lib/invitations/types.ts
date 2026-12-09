export type InvitationStatus = 'PENDING' | 'USED' | 'EXPIRED';

export type Invitation = {
  id: number;
  email: string;
  status: InvitationStatus;
  expiresAt: string;
  usedAt: string | null;
  usedByUsername: string | null;
  createdAt: string;
};

// Le code n'est rendu qu'à la création : l'API n'en garde que l'empreinte.
export type InvitationCreated = {
  id: number;
  email: string;
  code: string;
  expiresAt: string;
};
