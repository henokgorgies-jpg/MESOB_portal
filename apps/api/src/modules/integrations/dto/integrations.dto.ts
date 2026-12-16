import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class VerifyFaydaDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  nationalId!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(512)
  consentToken!: string;
}
