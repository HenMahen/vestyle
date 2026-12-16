import { GenderTag, ProductStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

import { MAX_OUTFIT_PRODUCTS } from '../../../common/constants/app.constants';

export class CreateOutfitDto {
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MinLength(2, { message: 'Outfit name must be at least 2 characters' })
  @MaxLength(150)
  name: string;

  @IsOptional()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MaxLength(1000)
  description?: string;

  @IsEnum(GenderTag, { message: 'Gender tag must be MEN or WOMEN' })
  genderTag: GenderTag;

  @IsOptional()
  @IsEnum(ProductStatus, {
    message: 'Status must be DRAFT, ACTIVE, or ARCHIVED',
  })
  status?: ProductStatus = ProductStatus.ACTIVE;

  @IsArray()
  @ArrayMinSize(1, { message: 'An outfit must include at least 1 product' })
  @ArrayMaxSize(MAX_OUTFIT_PRODUCTS, {
    message: `An outfit can contain a maximum of ${MAX_OUTFIT_PRODUCTS} products`,
  })
  @IsUUID('4', { each: true, message: 'Each product ID must be a valid UUID' })
  productIds: string[];
}

export class UpdateOutfitDto {
  @IsOptional()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MinLength(2)
  @MaxLength(150)
  name?: string;

  @IsOptional()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MaxLength(1000)
  description?: string;

  @IsOptional()
  @IsEnum(GenderTag)
  genderTag?: GenderTag;

  @IsOptional()
  @IsEnum(ProductStatus)
  status?: ProductStatus;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1, { message: 'An outfit must include at least 1 product' })
  @ArrayMaxSize(MAX_OUTFIT_PRODUCTS, {
    message: `An outfit can contain a maximum of ${MAX_OUTFIT_PRODUCTS} products`,
  })
  @IsUUID('4', { each: true, message: 'Each product ID must be a valid UUID' })
  productIds?: string[];
}

export class QueryOutfitsDto {
  @IsOptional()
  @IsEnum(GenderTag)
  genderTag?: GenderTag;

  @IsOptional()
  @IsEnum(ProductStatus)
  status?: ProductStatus;
}
