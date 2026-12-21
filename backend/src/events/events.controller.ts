import {
  ApiTags,
  ApiBearerAuth,
  ApiBody,
  ApiNoContentResponse,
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
  UseGuards,
} from '@nestjs/common';
import { AdminGuard } from '../auth/admin.guard.js';
import { JwtGuard } from '../auth/jwt.guard.js';
import { EventsService } from './events.service.js';

@ApiTags('Events')
@Controller('events')
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Get()
  findAll() {
    return this.events.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.events.findOne(id);
  }

  @Post()
  @ApiBody({
    schema: {
      type: 'object',
      example: {
        title: 'Workshop React',
        category: 'Workshop',
        description: 'Belajar React',
        location: 'Aula',
        city: 'Bandung',
        date: '2027-05-10',
        startTime: '09:00',
        capacity: 20,
      },
    },
  })
  @ApiBearerAuth()
  @UseGuards(JwtGuard, AdminGuard)
  create(@Body() body: unknown) {
    return this.events.create(body);
  }

  @Patch(':id')
  @ApiBody({ schema: { type: 'object', example: { capacity: 30 } } })
  @ApiBearerAuth()
  @UseGuards(JwtGuard, AdminGuard)
  update(@Param('id') id: string, @Body() body: unknown) {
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
