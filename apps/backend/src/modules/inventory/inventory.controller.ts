import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { ResponseMessage } from '../../common/decorators/response-message.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AdjustInventoryDto } from './dto/adjust-inventory.dto';
import { QueryInventoryDto } from './dto/query-inventory.dto';
import { InventoryService } from './inventory.service';

@Controller('inventory')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get()
  @ResponseMessage('Inventory retrieved successfully')
  listInventory(@Query() query: QueryInventoryDto) {
    return this.inventoryService.listInventory(query);
  }

  @Get('low-stock')
  @ResponseMessage('Low-stock variants retrieved successfully')
  getLowStock() {
    return this.inventoryService.getLowStockVariants();
  }

  @Get(':variantId')
  @ResponseMessage('Variant inventory retrieved successfully')
  getVariantInventory(@Param('variantId', ParseUUIDPipe) variantId: string) {
    return this.inventoryService.getVariantInventory(variantId);
  }

  @Patch(':variantId/adjust')
  @ResponseMessage('Inventory adjusted successfully')
  adjustStock(
    @Param('variantId', ParseUUIDPipe) variantId: string,
    @Body() dto: AdjustInventoryDto,
  ) {
    return this.inventoryService.adjustStock(variantId, dto);
  }
}
