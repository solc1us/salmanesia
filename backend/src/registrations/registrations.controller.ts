import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtGuard, type AuthenticatedRequest } from '../auth/jwt.guard.js';
import { Role } from '../generated/prisma/enums.js';
import {
  EventRegistrationParamsDto,
  RegistrationParamsDto,
} from './registration-params.dto.js';
import {
  RegistrationResponseDto,
  TicketResponseDto,
} from './registration-response.dto.js';
import { RegistrationsService } from './registrations.service.js';

@ApiTags('Registrations')
@Controller()
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: 'Sesi tidak valid atau akun tidak tersedia.',
})
@ApiForbiddenResponse({
  description: 'Hanya akun dengan role USER yang diizinkan.',
})
@UseGuards(JwtGuard)
export class RegistrationsController {
  constructor(private readonly registrations: RegistrationsService) {}

  @Post('events/:id/register')
  @ApiOperation({ summary: 'Daftar event dengan akun USER aktif' })
  @ApiParam({
    name: 'id',
    schema: { type: 'string', example: 'evt-001' },
    description: 'ID event',
  })
  @ApiCreatedResponse({ type: RegistrationResponseDto })
  @ApiBadRequestResponse({ description: 'ID event tidak valid.' })
  @ApiNotFoundResponse({ description: 'Event tidak ditemukan.' })
  @ApiConflictResponse({
    description:
      'Sudah terdaftar, kuota penuh, tanggal lewat, atau konflik transaksi.',
  })
  register(
    @Param() { id }: EventRegistrationParamsDto,
    @Req() request: AuthenticatedRequest,
  ) {
    if (request.user.role !== Role.USER) throw new ForbiddenException();
    return this.registrations.register(id, request.user.sub);
  }

  @Get('me/tickets')
  @ApiOperation({ summary: 'Lihat tiket milik akun USER aktif' })
  @ApiOkResponse({ type: TicketResponseDto, isArray: true })
  findMyTickets(@Req() request: AuthenticatedRequest) {
    if (request.user.role !== Role.USER) throw new ForbiddenException();
    return this.registrations.findMyTickets(request.user.sub);
  }

  @Delete('me/registrations/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Batalkan registrasi milik akun USER aktif' })
  @ApiParam({
    name: 'id',
    schema: {
      type: 'string',
      format: 'uuid',
      example: '1507305a-26d6-49e1-ae24-637221d60880',
    },
    description: 'ID registrasi, bukan ID tiket atau event',
  })
  @ApiNoContentResponse({
    description: 'Registrasi dibatalkan. Tidak ada isi respons.',
  })
  @ApiBadRequestResponse({
    description: 'ID registrasi bukan UUID yang valid.',
  })
  @ApiNotFoundResponse({
    description: 'Registrasi tidak ditemukan atau bukan milik akun aktif.',
  })
  @ApiConflictResponse({
    description: 'Sudah check-in, event sudah dimulai, atau konflik transaksi.',
  })
  cancel(
    @Param() { id }: RegistrationParamsDto,
    @Req() request: AuthenticatedRequest,
  ) {
    if (request.user.role !== Role.USER) throw new ForbiddenException();
    return this.registrations.cancel(id, request.user.sub);
  }
}
