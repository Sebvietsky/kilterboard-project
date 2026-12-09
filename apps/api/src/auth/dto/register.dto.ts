import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @IsString()
  @MinLength(3)
  @MaxLength(20)
  @Matches(/^[a-zA-Z0-9_-]+$/, {
    message: 'Username can only contain letters, numbers, - and _',
  })
  username!: string;

  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(12)
  @MaxLength(32)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[#?!@$%^&*-]).{12,32}$/, {
    message:
      'Password must contain at least one uppercase, lowercase, number and special character',
  })
  password!: string;

  // Code reçu de l'admin (décision du 2026-12-09) : l'app est sur invitation.
  // Casse et tirets indifférents, la normalisation est faite par le service.
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  inviteCode!: string;
}
