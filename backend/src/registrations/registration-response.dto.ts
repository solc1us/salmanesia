import { ApiProperty } from '@nestjs/swagger';

export class RegistrationResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '1507305a-26d6-49e1-ae24-637221d60880',
  })
  id!: string;

  @ApiProperty({ example: 'evt-001' })
  eventId!: string;

  @ApiProperty({
    format: 'uuid',
    example: 'c366114c-aadb-4c98-a767-09c777abc109',
  })
  ticketId!: string;

  @ApiProperty({ example: 'Budi Santoso' })
  participantName!: string;

  @ApiProperty({ format: 'email', example: 'budi@example.com' })
  participantEmail!: string;

  @ApiProperty({ format: 'date-time', example: '2026-10-22T03:00:00.000Z' })
  registeredAt!: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: null,
  })
  checkedInAt!: string | null;
}

export class TicketEventResponseDto {
  @ApiProperty({ example: 'evt-001' })
  id!: string;

  @ApiProperty({ example: 'Workshop React' })
  title!: string;

  @ApiProperty({ example: 'Workshop' })
  category!: string;

  @ApiProperty({ example: 'Belajar dasar React.' })
  description!: string;

  @ApiProperty({ example: 'Aula Kampus' })
  location!: string;

  @ApiProperty({ example: 'Jakarta' })
  city!: string;

  @ApiProperty({ format: 'date', example: '2026-11-20' })
  date!: string;

  @ApiProperty({
    example: '10:00',
    description: 'Waktu mulai Asia/Jakarta (HH:mm)',
  })
  startTime!: string;

  @ApiProperty({ example: '' })
  image!: string;

  @ApiProperty({ type: 'integer', example: 40 })
  capacity!: number;

  @ApiProperty({ type: 'integer', example: 12 })
  registeredCount!: number;

  @ApiProperty({ type: 'integer', example: 28 })
  remainingCapacity!: number;
}

export class TicketResponseDto extends RegistrationResponseDto {
  @ApiProperty({ type: TicketEventResponseDto })
  event!: TicketEventResponseDto;
}
