import {
  ApiTags,
  ApiBearerAuth,
  ApiOkResponse,
  ApiConflictResponse,
} from '@nestjs/swagger';
import { CheckInDto } from './check-in.dto.js';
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

@ApiTags('Attendance')
@Controller()
@ApiBearerAuth()
@UseGuards(JwtGuard, AdminGuard)
export class AttendanceController {
  constructor(private readonly attendance: AttendanceService) {}

  @Get('events/:id/participants')
  findParticipants(@Param('id') eventId: string) {
    return this.attendance.findParticipants(eventId);
  }

  @Post('events/:id/check-in')
  @ApiOkResponse({ description: 'Kehadiran tercatat.' })
  @ApiConflictResponse({ description: 'Tiket sudah digunakan.' })
  @HttpCode(HttpStatus.OK)
  checkIn(@Param('id') eventId: string, @Body() body: CheckInDto) {
    return this.attendance.checkIn(eventId, body.ticketId);
  }

  @Get('admin/stats')
  getStats() {
    return this.attendance.getStats();
  }
}
