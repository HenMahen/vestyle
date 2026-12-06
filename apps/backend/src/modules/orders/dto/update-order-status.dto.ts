import { OrderStatus } from '@prisma/client';
import { IsEnum } from 'class-validator';

export class UpdateOrderStatusDto {
  @IsEnum(OrderStatus, {
    message: 'Status must be a valid OrderStatus',
  })
  status: OrderStatus;
}
