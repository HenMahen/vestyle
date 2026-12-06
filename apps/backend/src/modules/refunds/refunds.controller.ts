import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { RefundStatus, UserRole } from '@prisma/client';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { ResponseMessage } from '../../common/decorators/response-message.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { RequestRefundDto } from './dto/request-refund.dto';
import { ReviewRefundDto } from './dto/review-refund.dto';
import { RefundsService } from './refunds.service';

@Controller()
export class RefundsController {
  constructor(private readonly refundsService: RefundsService) {}

  @Post('refunds')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CUSTOMER)
  @ResponseMessage('Refund request submitted successfully')
  requestRefund(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: RequestRefundDto,
  ) {
    return this.refundsService.requestRefund(user.id, dto);
  }

  @Get('refunds/my-refunds')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CUSTOMER)
  @ResponseMessage('Refunds retrieved successfully')
  listMyRefunds(@CurrentUser() user: AuthenticatedUser) {
    return this.refundsService.listCustomerRefunds(user.id);
  }

  @Get('refunds/:id')
  @UseGuards(JwtAuthGuard)
  @ResponseMessage('Refund retrieved successfully')
  getRefund(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.refundsService.getRefundById(id, user);
  }

  @Get('admin/refunds')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ResponseMessage('Admin refunds retrieved successfully')
  listAdminRefunds(@Query('status') status?: RefundStatus) {
    return this.refundsService.listAdminRefunds(status);
  }

  @Patch('admin/refunds/:id/approve')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ResponseMessage('Refund approved successfully')
  approveRefund(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReviewRefundDto,
  ) {
    return this.refundsService.approveRefund(user.id, id, dto);
  }

  @Patch('admin/refunds/:id/reject')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ResponseMessage('Refund rejected successfully')
  rejectRefund(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReviewRefundDto,
  ) {
    return this.refundsService.rejectRefund(user.id, id, dto);
  }
}
