import { ProductStatus } from '@prisma/client';
import { IsEnum } from 'class-validator';

export class UpdateProductStatusDto {
  @IsEnum(ProductStatus, {
    message: 'Status must be DRAFT, ACTIVE, or ARCHIVED',
  })
  status: ProductStatus;
}
