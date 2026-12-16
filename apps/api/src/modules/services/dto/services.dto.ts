import { ServiceDeliveryMode, ServiceStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../shared/dto/pagination-query.dto';

export class ServicesQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  categoryId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  institutionId?: string;

  @IsOptional()
  @IsEnum(ServiceStatus)
  status?: ServiceStatus;

  @IsOptional()
  @IsIn(['true', 'false'])
  isOnlineAvailable?: string;
}

export class CreateServiceDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  nameAm!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  nameEn!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  institutionId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  categoryId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50000)
  descriptionAm?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50000)
  descriptionEn?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10000)
  eligibility?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  fees?: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  feeDescription?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  feeDescriptionAm?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  processingDays?: number;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  processingTimeAm?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  processingTimeEn?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  legalBasis?: string;

  @IsOptional()
  @IsEnum(ServiceDeliveryMode)
  deliveryMode?: ServiceDeliveryMode;

  @IsOptional()
  @IsBoolean()
  requiresAppointment?: boolean;

  @IsOptional()
  @IsBoolean()
  isOnlineAvailable?: boolean;
}

export class UpdateServiceDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  nameAm?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  nameEn?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  categoryId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50000)
  descriptionAm?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50000)
  descriptionEn?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10000)
  eligibility?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  fees?: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  feeDescription?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  feeDescriptionAm?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  processingDays?: number;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  processingTimeAm?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  processingTimeEn?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  legalBasis?: string;

  @IsOptional()
  @IsEnum(ServiceDeliveryMode)
  deliveryMode?: ServiceDeliveryMode;

  @IsOptional()
  @IsBoolean()
  requiresAppointment?: boolean;

  @IsOptional()
  @IsBoolean()
  isOnlineAvailable?: boolean;

  @IsOptional()
  @IsEnum(ServiceStatus)
  status?: ServiceStatus;
}
