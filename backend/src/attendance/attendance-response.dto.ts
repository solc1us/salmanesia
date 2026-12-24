
import {
  ApiProperty,
  ApiPropertyOptional,
} from '@nestjs/swagger';

export class AttendanceRegistrationDto {
  @ApiProperty({
    format: 'uuid',
    example: 'a36fbb94-8130-4cc1-b6d7-0c197aa06242',
  })
  id!: string;

  @ApiProperty({
    example: 'evt-001',
  })
  eventId!: string;

  @ApiProperty({
    format: 'uuid',
    example: 'c366114c-aadb-4c98-a767-09c777abc109',
  })
  ticketId!: string;

  @ApiProperty({
    example: 'Peserta Demo',
  })
  participantName!: string;

  @ApiProperty({
    format: 'email',
    example: 'peserta@example.com',
  })
  participantEmail!: string;

  @ApiProperty({
    format: 'date-time',
    example: '2026-12-21T08:00:00.000Z',
  })
  registeredAt!: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: null,
  })
  checkedInAt!: string | null;
}

export class EventAttendanceStatsDto {
  @ApiProperty({
    example: 'evt-001',
  })
  eventId!: string;

  @ApiProperty({
    example: 12,
    minimum: 0,
  })
  registeredCount!: number;

  @ApiProperty({
    example: 8,
    minimum: 0,
  })
  checkedInCount!: number;
}

export class AttendanceStatsDto {
  @ApiProperty({
    example: 1,
    minimum: 0,
  })
  totalEvents!: number;

  @ApiProperty({
    example: 12,
    minimum: 0,
  })
  totalRegistrations!: number;

  @ApiProperty({
    example: 8,
    minimum: 0,
  })
  totalCheckedIn!: number;

  @ApiProperty({
    type: [EventAttendanceStatsDto],
  })
  perEvent!: EventAttendanceStatsDto[];
}

export class AttendanceErrorDto {
  @ApiProperty({
    example: 400,
  })
  statusCode!: number;

  @ApiProperty({
    oneOf: [
      {
        type: 'string',
      },
      {
        type: 'array',
        items: {
          type: 'string',
        },
      },
    ],
    example: ['ticketId must be a UUID'],
  })
  message!: string | string[];

  @ApiPropertyOptional({
    example: 'Bad Request',
  })
  error?: string;
}
