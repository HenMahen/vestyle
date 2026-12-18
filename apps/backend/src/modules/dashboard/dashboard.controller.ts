import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { ResponseMessage } from '../../common/decorators/response-message.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { DashboardService } from './dashboard.service';
import {
  DashboardPeriodQueryDto,
  TopProductsQueryDto,
  UpdateStoreSettingsDto,
} from './dto/dashboard.dto';

@Controller()
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('store/settings')
  @ResponseMessage('Store settings retrieved successfully')
  async getPublicStoreSettings() {
    const settings = await this.dashboardService.getStoreSettings();
    return {
      storeName: settings.storeName,
      currency: settings.currency,
      flatShippingFee: settings.flatShippingFee,
      supportContact: settings.supportContact,
    };
  }

  @Get('admin/dashboard/summary')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ResponseMessage('Dashboard summary retrieved successfully')
  getSummary(@Query() query: DashboardPeriodQueryDto) {
    return this.dashboardService.getSummary(query);
  }

  @Get('admin/dashboard/sales')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ResponseMessage('Sales data retrieved successfully')
  getSalesTrends(@Query() query: DashboardPeriodQueryDto) {
    return this.dashboardService.getSalesTrends(query);
  }

  @Get('admin/dashboard/top-products')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ResponseMessage('Best-selling products retrieved successfully')
  getTopProducts(@Query() query: TopProductsQueryDto) {
    return this.dashboardService.getTopProducts(query);
  }

  @Get('admin/dashboard/low-stock')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ResponseMessage('Low-stock variants retrieved successfully')
  getLowStock() {
    return this.dashboardService.getLowStock();
  }

  @Get('admin/dashboard/orders')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ResponseMessage('Order status summary retrieved successfully')
  getOrderStatusSummary() {
    return this.dashboardService.getOrderStatusSummary();
  }

  @Post('admin/dashboard/weekly-summary-email')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ResponseMessage('Weekly sales summary email processed')
  async sendWeeklySalesSummaryEmail() {
    const result = await this.dashboardService.dispatchWeeklySalesSummary();
    return {
      delivered: result?.delivered ?? false,
      skipped: result?.skipped ?? true,
    };
  }

  @Get('admin/settings')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ResponseMessage('Store settings retrieved successfully')
  getAdminSettings() {
    return this.dashboardService.getStoreSettings();
  }

  @Patch('admin/settings')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ResponseMessage('Store settings updated successfully')
  updateAdminSettings(@Body() dto: UpdateStoreSettingsDto) {
    return this.dashboardService.updateStoreSettings(dto);
  }
}
