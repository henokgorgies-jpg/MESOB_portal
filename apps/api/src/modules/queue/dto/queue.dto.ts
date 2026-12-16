import { CounterStatus, QueuePriority } from '@prisma/client';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class IssueTicketDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  serviceId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  visitId?: string;

  @IsOptional()
  @IsEnum(QueuePriority)
  priority?: QueuePriority;
}

export class QueueWaitingQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  serviceId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  institutionId?: string;
}

export class QueueStatsQueryDto {
  @IsOptional()
  @IsDateString()
  date?: string;
}

export class CreateCounterDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  number!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nameAm!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nameEn!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  institutionId!: string;
}

export class UpdateCounterStatusDto {
  @IsOptional()
  @IsEnum(CounterStatus)
  status?: CounterStatus;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
