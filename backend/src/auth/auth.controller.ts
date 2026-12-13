import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { JwtGuard, type AuthenticatedRequest } from './jwt.guard.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  register(
    @Body()
    body?: {
      name?: unknown;
      username?: unknown;
      email?: unknown;
      password?: unknown;
    },
  ) {
    return this.auth.register(body ?? {});
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() body?: { username?: unknown; password?: unknown }) {
    return this.auth.login(body?.username, body?.password);
  }

  @Get('me')
  @UseGuards(JwtGuard)
  me(@Req() request: AuthenticatedRequest) {
    return this.auth.me(request.user.sub);
  }
}
