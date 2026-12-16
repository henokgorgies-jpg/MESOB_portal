import { ApplicationStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { PaginationQueryDto } from '../../shared/dto/pagination-query.dto';

export class ApplicationFieldValueDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  fieldName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  fieldValue?: string;
}

export class CreateApplicationDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  serviceId!: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => ApplicationFieldValueDto)
  fieldValues?: ApplicationFieldValueDto[];

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  notes?: string;
}

export class UpdateApplicationStatusDto {
  @IsEnum(ApplicationStatus)
  status!: ApplicationStatus;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}

export class CitizenApplicationsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(ApplicationStatus)
  status?: ApplicationStatus;
}

export class StaffApplicationsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(ApplicationStatus)
  status?: ApplicationStatus;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  institutionId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;
}

export class UploadApplicationDocumentDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  documentType?: string;
}
