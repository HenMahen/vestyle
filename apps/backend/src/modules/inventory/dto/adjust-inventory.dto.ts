import { Transform, Type } from 'class-transformer';
import {
  IsInt,
  IsNotIn,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class AdjustInventoryDto {
  @Type(() => Number)
  @IsInt({ message: 'Quantity delta must be an integer' })
  @IsNotIn([0], { message: 'Quantity delta must be non-zero' })
  quantity: number;

  @IsOptional()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MaxLength(100)
  reason?: string;

  @IsOptional()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MaxLength(300)
  note?: string;
}
