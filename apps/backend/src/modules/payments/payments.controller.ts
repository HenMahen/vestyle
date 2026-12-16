import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { ResponseMessage } from '../../common/decorators/response-message.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import {
  MidtransNotificationPayload,
  PaymentsService,
} from './payments.service';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('midtrans/notification')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Midtrans notification processed')
  handleMidtransNotification(@Body() payload: MidtransNotificationPayload) {
    return this.paymentsService.handleMidtransNotification(payload);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ResponseMessage('Payment retrieved successfully')
  getPayment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.paymentsService.getPayment(id, user);
  }

  @Post(':id/midtrans-token')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CUSTOMER)
  @ResponseMessage('Midtrans payment session created')
  createMidtransToken(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body?: { channelHint?: string },
  ) {
    return this.paymentsService.createMidtransSnapToken(
      user.id,
      id,
      body?.channelHint,
    );
  }

  @Post(':id/sync-midtrans')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CUSTOMER)
  @ResponseMessage('Midtrans payment status synced')
  syncMidtransStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.paymentsService.syncMidtransStatus(user.id, id);
  }

  @Post(':id/simulate-success')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CUSTOMER)
  @ResponseMessage('Payment completed successfully')
  simulateSuccess(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.paymentsService.simulateSuccess(user.id, id);
  }
}
