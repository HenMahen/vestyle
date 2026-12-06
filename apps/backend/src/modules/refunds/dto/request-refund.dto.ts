import { Transform } from 'class-transformer';
import { IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

export class RequestRefundDto {
  @IsUUID('4', { message: 'Order ID must be a valid UUID' })
  orderId: string;

  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MinLength(5, { message: 'Refund reason must be at least 5 characters' })
  @MaxLength(500)
  reason: string;
}
