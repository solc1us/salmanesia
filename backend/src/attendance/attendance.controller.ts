
import {
  ApiTags,
  ApiBearerAuth,
  ApiOkResponse,
  ApiConflictResponse,
  ApiBadRequestResponse,
  ApiUnauthorizedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiBody,
} from '@nestjs/swagger';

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

import { CheckInDto } from './check-in.dto.js';

import {
  AttendanceErrorDto,
  AttendanceRegistrationDto,
  AttendanceStatsDto,
} from './attendance-response.dto.js';

import { AdminGuard } from '../auth/admin.guard.js';
import { JwtGuard } from '../auth/jwt.guard.js';
import { AttendanceService } from './attendance.service.js';

@ApiTags('Attendance')
@Controller()
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  type: AttendanceErrorDto,
  description: 'Token tidak tersedia atau tidak valid.',
})
@ApiForbiddenResponse({
  type: AttendanceErrorDto,
  description: 'Endpoint khusus ADMIN.',
})
@UseGuards(JwtGuard, AdminGuard)
export class AttendanceController {
  constructor(
    private readonly attendance: AttendanceService,
  ) {}

  @Get('events/:id/participants')
  @ApiOperation({
    summary: 'Daftar peserta berdasarkan event',
  })
  @ApiParam({
    name: 'id',
    type: String,
    example: 'evt-001',
  })
  @ApiOkResponse({
    type: [AttendanceRegistrationDto],
  })
  @ApiNotFoundResponse({
    type: AttendanceErrorDto,
    description: 'Event tidak ditemukan.',
  })
  findParticipants(
    @Param('id') eventId: string,
  ) {
    return this.attendance.findParticipants(eventId);
  }

  @Post('events/:id/check-in')
  @ApiOperation({
    summary: 'Check-in tiket peserta secara atomik',
  })
  @ApiParam({
    name: 'id',
    type: String,
    example: 'evt-001',
  })
  @ApiBody({
    type: CheckInDto,
  })
  @ApiOkResponse({
    type: AttendanceRegistrationDto,
    description: 'Kehadiran tercatat.',
  })
  @ApiBadRequestResponse({
    type: AttendanceErrorDto,
    description:
      'Ticket ID kosong, format UUID salah, atau field tidak diizinkan.',
  })
  @ApiNotFoundResponse({
    type: AttendanceErrorDto,
    description:
      'Event/tiket tidak ditemukan, tiket dibatalkan, atau tiket milik event lain.',
  })
  @ApiConflictResponse({
    type: AttendanceErrorDto,
    description: 'Tiket sudah digunakan.',
  })
  @HttpCode(HttpStatus.OK)
  checkIn(
    @Param('id') eventId: string,
    @Body() body: CheckInDto,
  ) {
    return this.attendance.checkIn(
      eventId,
      body.ticketId,
    );
  }

  @Get('admin/stats')
  @ApiOperation({
    summary: 'Statistik keseluruhan dan per event',
  })
  @ApiOkResponse({
    type: AttendanceStatsDto,
  })
  getStats() {
    return this.attendance.getStats();
  }
}
