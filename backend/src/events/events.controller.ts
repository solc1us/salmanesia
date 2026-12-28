import { ApiTags, ApiBearerAuth, ApiNoContentResponse } from '@nestjs/swagger';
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
import { FindEventsQueryDto } from './find-events-query.dto.js';
import { EventsService } from './events.service.js';

@ApiTags('Events')
@Controller('events')
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Get()
  findAll(@Query() query: FindEventsQueryDto) {
    return this.events.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.events.findOne(id);
  }

  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtGuard, AdminGuard)
  create(@Body() body: CreateEventDto) {
    return this.events.create(body);
  }

  @Patch(':id')
  @ApiBearerAuth()
  @UseGuards(JwtGuard, AdminGuard)
  update(@Param('id') id: string, @Body() body: UpdateEventDto) {
    return this.events.update(id, body);
  }

  @Delete(':id')
  @ApiNoContentResponse({ description: 'Event dihapus.' })
  @ApiBearerAuth()
  @UseGuards(JwtGuard, AdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string) {
    return this.events.remove(id);
  }
}
