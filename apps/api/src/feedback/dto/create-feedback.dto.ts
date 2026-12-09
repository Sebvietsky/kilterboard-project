import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsIn,
  IsInt,
  IsISO8601,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { FeedbackKind } from '../../generated/prisma/client';

// Taille des tampons du mobile : les 5 derniers écrans, les 5 derniers échecs.
// Au-delà, le client enverrait autre chose qu'un contexte de bug.
export const MAX_RECENT_ITEMS = 5;

const HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;

export class RecentErrorDto {
  @IsIn(HTTP_METHODS)
  method!: (typeof HTTP_METHODS)[number];

  @IsString()
  @MaxLength(300)
  path!: string;

  // Absent ou null : pas de réponse (réseau coupé, timeout).
  @IsOptional()
  @IsInt()
  status?: number | null;

  @IsISO8601()
  at!: string;
}

// Retour d'un grimpeur, bug ou idée (décisions du 2026-12-09). Le message
// vient de lui, tout le reste est relevé par l'app : il ne sait pas quelle
// requête a échoué. Le contexte est joint aux deux sortes : une idée porte
// souvent sur l'écran qu'on vient de quitter.
// Pas d'userId : le retour est rattaché au compte du token.
export class CreateFeedbackDto {
  @IsEnum(FeedbackKind)
  kind!: FeedbackKind;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000) // = VarChar(2000)
  message!: string;

  @IsArray()
  @ArrayMaxSize(MAX_RECENT_ITEMS)
  @IsString({ each: true })
  @MaxLength(200, { each: true })
  recentScreens!: string[];

  @IsArray()
  @ArrayMaxSize(MAX_RECENT_ITEMS)
  @ValidateNested({ each: true })
  @Type(() => RecentErrorDto)
  recentErrors!: RecentErrorDto[];

  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  appVersion!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  osVersion!: string;
}

export class FeedbackCreatedDto {
  id!: number;
}
