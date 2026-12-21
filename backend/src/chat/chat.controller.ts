import { ApiTags, ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtGuard, type AuthenticatedRequest } from '../auth/jwt.guard.js';
import { ChatService } from './chat.service.js';

@ApiTags('Chat')
@Controller('chat')
@ApiBearerAuth()
@UseGuards(JwtGuard)
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @Post()
  @ApiBody({
    schema: {
      type: 'object',
      example: { message: 'Event apa yang masih tersedia?' },
    },
  })
  @HttpCode(HttpStatus.OK)
  ask(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.chat.ask(request.user.sub, body);
  }
}
