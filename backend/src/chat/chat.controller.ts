import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AdminGuard } from '../auth/admin.guard.js';
import { JwtGuard, type AuthenticatedRequest } from '../auth/jwt.guard.js';
import { ChatDto, GenerateDescriptionDto } from './chat.dto.js';
import { ChatService } from './chat.service.js';

@ApiTags('Chat')
@Controller()
@ApiBearerAuth()
@UseGuards(JwtGuard)
@ApiBadRequestResponse({ description: 'Input kosong atau tidak valid.' })
@ApiUnauthorizedResponse({ description: 'Token tidak valid atau kedaluwarsa.' })
@ApiTooManyRequestsResponse({ description: 'Tunggu tiga detik per akun.' })
@ApiServiceUnavailableResponse({ description: 'Salma AI tidak tersedia.' })
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @Post('chat')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Tanya Salma AI (USER dan ADMIN)' })
  @ApiOkResponse({
    schema: {
      type: 'object',
      properties: {
        reply: { type: 'string', example: 'Masih tersedia 8 kursi.' },
      },
    },
  })
  ask(@Req() request: AuthenticatedRequest, @Body() body: ChatDto) {
    return this.chat.ask(request.user.sub, body);
  }

  @Post('events/generate-description')
  @UseGuards(AdminGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Buat draf deskripsi tanpa menyimpan (ADMIN)' })
  @ApiForbiddenResponse({ description: 'Khusus ADMIN.' })
  @ApiOkResponse({
    schema: {
      type: 'object',
      properties: {
        description: {
          type: 'string',
          example: 'Pelajari komponen dan state React di Aula.',
        },
      },
    },
  })
  generateDescription(
    @Req() request: AuthenticatedRequest,
    @Body() body: GenerateDescriptionDto,
  ) {
    return this.chat.generateDescription(request.user.sub, body);
  }
}
