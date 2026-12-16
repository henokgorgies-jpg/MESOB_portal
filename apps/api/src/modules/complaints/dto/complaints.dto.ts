import { ComplaintCategory, ComplaintStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  registerDecorator,
  ValidationOptions,
} from 'class-validator';
import { PaginationQueryDto } from '../../shared/dto/pagination-query.dto';
import { IsSafeUrl } from '../../shared/validators/safe-url.validator';

function IsFutureDate(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isFutureDate',
      target: object.constructor,
      propertyName,
      options: {
        message: `${propertyName} must be a future ISO date string`,
        ...validationOptions,
      },
      validator: {
        validate(value: unknown) {
          if (typeof value !== 'string') return false;
          const parsed = new Date(value);
          return !Number.isNaN(parsed.getTime()) && parsed.getTime() > Date.now();
        },
      },
    });
  };
}

export class CreateComplaintDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  institutionId?: string;

  @IsIn([...Object.values(ComplaintCategory), 'DELAY'])
  category!: ComplaintCategory | 'DELAY';

  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  subject!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  description!: string;

  @IsOptional()
  @IsBoolean()
  isAnonymous?: boolean;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsSafeUrl({ allowRelativeUploads: true }, { each: true })
  attachmentUrls?: string[];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  priority?: number;

  @IsOptional()
  @IsDateString()
  @IsFutureDate()
  resolutionDeadline?: string;
}

export class ComplaintsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(ComplaintStatus)
  status?: ComplaintStatus;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  institutionId?: string;

  @IsOptional()
  @IsEnum(ComplaintCategory)
  category?: ComplaintCategory;
}

export class UpdateComplaintStatusDto {
  @IsEnum(ComplaintStatus)
  status!: ComplaintStatus;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}
