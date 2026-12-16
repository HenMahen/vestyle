import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import { CookieOptions, Request, Response } from 'express';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { ResponseMessage } from '../../common/decorators/response-message.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AuthService } from './auth.service';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';

export const REFRESH_COOKIE_NAME = 'vestyle_refresh_token';

@Controller('auth')
export class AuthController {
  private readonly isProduction: boolean;
  private readonly allowedOrigins: string[];

  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {
    this.isProduction =
      this.configService.get<string>('NODE_ENV') === 'production';
    const corsOriginRaw =
      this.configService.get<string>('CORS_ORIGIN') ||
      this.configService.get<string>('FRONTEND_URL') ||
      'http://localhost:5173';
    this.allowedOrigins = corsOriginRaw
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean);
  }

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ResponseMessage('Registration successful')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ResponseMessage('Login successful')
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.login(dto);

    res.cookie(
      REFRESH_COOKIE_NAME,
      result.refreshToken,
      this.buildRefreshCookieOptions(
        result.rememberMe ? result.refreshMaxAgeMs : undefined,
      ),
    );

    return {
      accessToken: result.accessToken,
      user: result.user,
    };
  }

  @Post('admin/login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 6, ttl: 60000 } })
  @ResponseMessage('Admin login successful')
  async loginAdmin(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.loginAdmin(dto);

    res.cookie(
      REFRESH_COOKIE_NAME,
      result.refreshToken,
      this.buildRefreshCookieOptions(
        result.rememberMe ? result.refreshMaxAgeMs : undefined,
      ),
    );

    return {
      accessToken: result.accessToken,
      user: result.user,
    };
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Token refreshed successfully')
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    this.assertTrustedOrigin(req);

    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME] as
      | string
      | undefined;

    try {
      const result = await this.authService.refresh(rawRefreshToken);

      res.cookie(
        REFRESH_COOKIE_NAME,
        result.refreshToken,
        this.buildRefreshCookieOptions(result.refreshMaxAgeMs),
      );

      return {
        accessToken: result.accessToken,
      };
    } catch (error) {
      res.clearCookie(REFRESH_COOKIE_NAME, this.buildClearCookieOptions());
      throw error;
    }
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ResponseMessage('Logout successful')
  async logout(
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME] as
      | string
      | undefined;

    await this.authService.logout(user.id, rawRefreshToken);
    res.clearCookie(REFRESH_COOKIE_NAME, this.buildClearCookieOptions());

    return null;
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ResponseMessage('User retrieved successfully')
  getMe(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.getMe(user.id);
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ResponseMessage(
    'If the account exists, a password reset link will be sent',
  )
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    await this.authService.forgotPassword(dto);
    return null;
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ResponseMessage('Password reset successful')
  async resetPassword(@Body() dto: ResetPasswordDto) {
    await this.authService.resetPassword(dto);
    return null;
  }

  private buildRefreshCookieOptions(maxAge?: number): CookieOptions {
    const options: CookieOptions = {
      httpOnly: true,
      secure: this.isProduction,
      sameSite: this.isProduction ? 'none' : 'lax',
      path: '/api/v1/auth',
    };

    if (maxAge !== undefined) {
      options.maxAge = maxAge;
    }

    return options;
  }

  private buildClearCookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      secure: this.isProduction,
      sameSite: this.isProduction ? 'none' : 'lax',
      path: '/api/v1/auth',
    };
  }

  private assertTrustedOrigin(req: Request): void {
    const originHeader = req.headers.origin;
    if (originHeader && !this.allowedOrigins.includes(originHeader)) {
      throw new ForbiddenException('Untrusted request origin');
    }
  }
}
