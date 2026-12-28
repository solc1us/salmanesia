import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiExtraModels,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
  getSchemaPath,
} from '@nestjs/swagger';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AdminGuard } from '../auth/admin.guard.js';
import { JwtGuard } from '../auth/jwt.guard.js';
import { CreateEventDto, UpdateEventDto } from './event.dto.js';
import {
  EventPageResponseDto,
  EventResponseDto,
} from './event-response.dto.js';
import { FindEventsQueryDto } from './find-events-query.dto.js';
import { EventsService } from './events.service.js';

@ApiTags('Events')
@Controller('events')
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Get()
  @ApiOperation({ summary: 'Cari event, dengan pagination opsional' })
  @ApiExtraModels(EventResponseDto, EventPageResponseDto)
  @ApiOkResponse({
    description:
      'Array jika page dan limit tidak dikirim, atau objek halaman jika salah satunya dikirim.',
    schema: {
      oneOf: [
        { type: 'array', items: { $ref: getSchemaPath(EventResponseDto) } },
        { $ref: getSchemaPath(EventPageResponseDto) },
      ],
    },
  })
  @ApiBadRequestResponse({
    description: 'Filter atau parameter pagination tidak valid.',
  })
  findAll(@Query() query: FindEventsQueryDto) {
    return this.events.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Lihat detail event dan kapasitas' })
  @ApiParam({ name: 'id', type: String, example: 'evt-001' })
  @ApiOkResponse({ type: EventResponseDto })
  @ApiNotFoundResponse({ description: 'Event tidak ditemukan.' })
  findOne(@Param('id') id: string) {
    return this.events.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Buat event (ADMIN)' })
  @ApiBearerAuth()
  @ApiCreatedResponse({ type: EventResponseDto })
  @ApiBadRequestResponse({ description: 'Data event tidak valid.' })
  @ApiUnauthorizedResponse({
    description: 'Token tidak tersedia atau tidak valid.',
  })
  @ApiForbiddenResponse({ description: 'Khusus ADMIN.' })
  @UseGuards(JwtGuard, AdminGuard)
  create(@Body() body: CreateEventDto) {
    return this.events.create(body);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Ubah event (ADMIN)' })
  @ApiParam({ name: 'id', type: String, example: 'evt-001' })
  @ApiBearerAuth()
  @ApiOkResponse({ type: EventResponseDto })
  @ApiBadRequestResponse({ description: 'Data event tidak valid.' })
  @ApiUnauthorizedResponse({
    description: 'Token tidak tersedia atau tidak valid.',
  })
  @ApiForbiddenResponse({ description: 'Khusus ADMIN.' })
  @ApiNotFoundResponse({ description: 'Event tidak ditemukan.' })
  @ApiConflictResponse({
    description: 'Kapasitas di bawah jumlah peserta atau konflik transaksi.',
  })
  @UseGuards(JwtGuard, AdminGuard)
  update(@Param('id') id: string, @Body() body: UpdateEventDto) {
    return this.events.update(id, body);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Hapus event beserta registrasinya (ADMIN)' })
  @ApiParam({ name: 'id', type: String, example: 'evt-001' })
  @ApiNoContentResponse({ description: 'Event dihapus.' })
  @ApiBearerAuth()
  @ApiUnauthorizedResponse({
    description: 'Token tidak tersedia atau tidak valid.',
  })
  @ApiForbiddenResponse({ description: 'Khusus ADMIN.' })
  @ApiNotFoundResponse({ description: 'Event tidak ditemukan.' })
  @UseGuards(JwtGuard, AdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string) {
    return this.events.remove(id);
  }
}
