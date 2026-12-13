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

@Controller('chat')
@UseGuards(JwtGuard)
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  ask(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.chat.ask(request.user.sub, body);
  }
}
