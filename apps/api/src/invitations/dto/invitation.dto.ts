import { IsEmail, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';

export class CreateInvitationDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(255) // = VarChar(255)
  email!: string;
}

export type InvitationStatus = 'PENDING' | 'USED' | 'EXPIRED';

// Le code n'est rendu qu'une fois, à la création : ensuite seule son
// empreinte existe.
export class InvitationCreatedDto {
  id!: number;
  email!: string;
  code!: string;
  expiresAt!: Date;
}

export class InvitationDto {
  id!: number;
  email!: string;
  status!: InvitationStatus;
  expiresAt!: Date;
  usedAt!: Date | null;
  usedByUsername!: string | null;
  createdAt!: Date;
}
