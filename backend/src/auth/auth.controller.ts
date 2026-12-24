import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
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
import {
  LoginDto,
  RegisterDto,
  SessionResponseDto,
  UserResponseDto,
} from './auth.dto.js';
import { AuthService } from './auth.service.js';
import { JwtGuard, type AuthenticatedRequest } from './jwt.guard.js';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  @ApiCreatedResponse({
    type: UserResponseDto,
    description: 'Akun berhasil dibuat dengan role USER.',
  })
  @ApiBadRequestResponse({ description: 'Input tidak valid.' })
  @ApiConflictResponse({ description: 'Username atau email sudah dipakai.' })
  register(@Body() body: RegisterDto) {
    return this.auth.register(body);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({
    type: SessionResponseDto,
    description: 'Login berhasil.',
  })
  @ApiBadRequestResponse({ description: 'Input tidak valid.' })
  @ApiUnauthorizedResponse({ description: 'Username atau password salah.' })
  @ApiServiceUnavailableResponse({ description: 'Database tidak tersedia.' })
  login(@Body() body: LoginDto) {
    return this.auth.login(body.username, body.password);
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(JwtGuard)
  @ApiOkResponse({
    type: UserResponseDto,
    description: 'Data akun yang sedang login.',
  })
  @ApiUnauthorizedResponse({
    description: 'Token tidak valid, kedaluwarsa, atau akun tidak tersedia.',
  })
  me(@Req() request: AuthenticatedRequest) {
    return this.auth.me(request.user.sub);
  }
}
