import { ApiTags, ApiBearerAuth, ApiBody } from '@nestjs/swagger';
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

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  @ApiBody({
    schema: {
      type: 'object',
      example: {
        name: 'Peserta Uji',
        username: 'peserta',
        email: 'peserta@example.com',
        password: '',
      },
    },
  })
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
  @ApiBody({
    schema: { type: 'object', example: { username: 'peserta', password: '' } },
  })
  @HttpCode(HttpStatus.OK)
  login(@Body() body?: { username?: unknown; password?: unknown }) {
    return this.auth.login(body?.username, body?.password);
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(JwtGuard)
  me(@Req() request: AuthenticatedRequest) {
    return this.auth.me(request.user.sub);
  }
}
