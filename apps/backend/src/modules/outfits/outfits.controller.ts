import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { UserRole } from '@prisma/client';
import { memoryStorage } from 'multer';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { ResponseMessage } from '../../common/decorators/response-message.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import {
  CreateOutfitDto,
  QueryOutfitsDto,
  UpdateOutfitDto,
} from './dto/outfit.dto';
import { OutfitsService } from './outfits.service';

@Controller()
export class OutfitsController {
  constructor(private readonly outfitsService: OutfitsService) {}

  @Get('outfits')
  @ResponseMessage('Outfits retrieved successfully')
  listPublicOutfits(@Query() query: QueryOutfitsDto) {
    return this.outfitsService.listPublicOutfits(query);
  }

  @Get('outfits/:id')
  @ResponseMessage('Outfit retrieved successfully')
  getPublicOutfit(@Param('id') idOrSlug: string) {
    return this.outfitsService.getPublicOutfit(idOrSlug);
  }

  @Get('admin/outfits')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ResponseMessage('Admin outfits retrieved successfully')
  listAdminOutfits(@Query() query: QueryOutfitsDto) {
    return this.outfitsService.listAdminOutfits(query);
  }

  @Post('outfits')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ResponseMessage('Outfit created successfully')
  createOutfit(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateOutfitDto,
  ) {
    return this.outfitsService.createOutfit(user.id, dto);
  }

  @Patch('outfits/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ResponseMessage('Outfit updated successfully')
  updateOutfit(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateOutfitDto,
  ) {
    return this.outfitsService.updateOutfit(id, dto);
  }

  @Post('outfits/:id/cover-image')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
    }),
  )
  @ResponseMessage('Outfit cover image uploaded successfully')
  uploadCoverImage(
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.outfitsService.uploadCoverImage(id, file);
  }

  @Delete('outfits/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ResponseMessage('Outfit deleted successfully')
  deleteOutfit(@Param('id', ParseUUIDPipe) id: string) {
    return this.outfitsService.deleteOutfit(id);
  }
}
