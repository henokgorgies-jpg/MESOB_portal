import { IsOptional, IsString, MaxLength } from 'class-validator';

export class DashboardQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  institutionId?: string;
}
