import { ContentStatus } from '@prisma/client';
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
  MaxLength,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../shared/dto/pagination-query.dto';
import { IsSafeUrl } from '../../shared/validators/safe-url.validator';

export class GetNewsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;

  @IsOptional()
  @IsIn(['true', 'false'])
  featured?: string;
}

export class GetAdminNewsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(ContentStatus)
  status?: ContentStatus;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;
}

export class GetAnnouncementsQueryDto extends PaginationQueryDto {}

export class GetAdminCommentsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(ContentStatus)
  status?: ContentStatus;
}

export class CreateNewsCommentDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(3000)
  content!: string;
}

export class UpdateNewsCommentStatusDto {
  @IsIn([ContentStatus.PUBLISHED, ContentStatus.REVIEW, ContentStatus.ARCHIVED])
  status!: ContentStatus;
}

export class CreateNewsDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  titleAm!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  titleEn!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  summaryAm?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  summaryEn?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100000)
  contentAm?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100000)
  contentEn?: string;

  @IsOptional()
  @IsSafeUrl({ allowRelativeUploads: true })
  coverImage?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(60, { each: true })
  tags?: string[];

  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @IsOptional()
  @IsEnum(ContentStatus)
  status?: ContentStatus;
}

export class UpdateNewsDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  titleAm?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  titleEn?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  summaryAm?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  summaryEn?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100000)
  contentAm?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100000)
  contentEn?: string;

  @IsOptional()
  @IsSafeUrl({ allowRelativeUploads: true })
  coverImage?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(60, { each: true })
  tags?: string[];

  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @IsOptional()
  @IsEnum(ContentStatus)
  status?: ContentStatus;
}

export class CreateBannerDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  titleAm!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  titleEn!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  subtitleAm?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  subtitleEn?: string;

  @IsString()
  @IsNotEmpty()
  @IsSafeUrl({ allowRelativeUploads: true })
  imageUrl!: string;

  @IsOptional()
  @IsSafeUrl({ allowRelativePath: true })
  linkUrl?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  displayOrder?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;
}

export class UpdateBannerDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  titleAm?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  titleEn?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  subtitleAm?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  subtitleEn?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @IsSafeUrl({ allowRelativeUploads: true })
  imageUrl?: string;

  @IsOptional()
  @IsSafeUrl({ allowRelativePath: true })
  linkUrl?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  displayOrder?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;
}

export class CreateFaqDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  questionAm!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  questionEn!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(20000)
  answerAm!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(20000)
  answerEn!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  categoryId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  displayOrder?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class CreateAnnouncementDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  titleAm!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  titleEn!: string;

  @IsOptional()
  @IsString()
  @MaxLength(50000)
  contentAm?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50000)
  contentEn?: string;

  @IsOptional()
  @IsBoolean()
  isUrgent?: boolean;

  @IsOptional()
  @IsEnum(ContentStatus)
  status?: ContentStatus;

  @IsOptional()
  @IsDateString()
  expiresAt?: string;
}

export class CreatePageDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  slug!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  titleAm!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  titleEn!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100000)
  contentAm?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100000)
  contentEn?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  metaTitle?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  metaDesc?: string;

  @IsOptional()
  @IsEnum(ContentStatus)
  status?: ContentStatus;
}

export class UpdatePageDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  slug?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  titleAm?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  titleEn?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100000)
  contentAm?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100000)
  contentEn?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  metaTitle?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  metaDesc?: string;

  @IsOptional()
  @IsEnum(ContentStatus)
  status?: ContentStatus;
}

export class CreateContactInquiryDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  contact!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  subject!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  message!: string;
}

export class UpdateContactInquiryStatusDto {
  @IsEnum(['NEW', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'] as const)
  status!: 'NEW' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}
