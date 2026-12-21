import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import {
  Controller,
  ForbiddenException,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtGuard, type AuthenticatedRequest } from '../auth/jwt.guard.js';
import { Role } from '../generated/prisma/enums.js';
import { RegistrationsService } from './registrations.service.js';

@ApiTags('Registrations')
@Controller()
@ApiBearerAuth()
@UseGuards(JwtGuard)
export class RegistrationsController {
  constructor(private readonly registrations: RegistrationsService) {}

  @Post('events/:id/register')
  register(@Param('id') eventId: string, @Req() request: AuthenticatedRequest) {
    if (request.user.role !== Role.USER) throw new ForbiddenException();
    return this.registrations.register(eventId, request.user.sub);
  }

  @Get('me/tickets')
  findMyTickets(@Req() request: AuthenticatedRequest) {
    if (request.user.role !== Role.USER) throw new ForbiddenException();
    return this.registrations.findMyTickets(request.user.sub);
  }
}
