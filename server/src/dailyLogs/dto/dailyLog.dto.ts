import { LogDayType } from '@prisma/client';
import { IsDateString, IsEnum, IsNotEmpty, IsObject, IsOptional } from 'class-validator';

export class UpsertDailyLogDto {
  @IsNotEmpty()
  @IsDateString()
  createdAt: string;

  @IsNotEmpty()
  @IsObject()
  payload: Record<string, unknown>;

  @IsOptional()
  @IsEnum(LogDayType)
  dayType?: LogDayType;
}
