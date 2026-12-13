import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AdminGuard } from '../auth/admin.guard.js';
import { JwtGuard } from '../auth/jwt.guard.js';
import { AttendanceService } from './attendance.service.js';

@Controller()
@UseGuards(JwtGuard, AdminGuard)
export class AttendanceController {
  constructor(private readonly attendance: AttendanceService) {}

  @Get('events/:id/participants')
  findParticipants(@Param('id') eventId: string) {
    return this.attendance.findParticipants(eventId);
  }

  @Post('events/:id/check-in')
  @HttpCode(HttpStatus.OK)
  checkIn(@Param('id') eventId: string, @Body() body?: { ticketId?: unknown }) {
    return this.attendance.checkIn(eventId, body?.ticketId);
  }

  @Get('admin/stats')
  getStats() {
    return this.attendance.getStats();
  }
}
