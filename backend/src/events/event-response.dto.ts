import { ApiProperty, OmitType } from '@nestjs/swagger';
import { CreateEventDto } from './event.dto.js';

export class EventResponseDto extends OmitType(CreateEventDto, ['image']) {
  @ApiProperty({ example: 'evt-001' })
  id!: string;

  @ApiProperty({ example: '', description: 'URL gambar, atau string kosong.' })
  image!: string;

  @ApiProperty({ type: 'integer', example: 12 })
  registeredCount!: number;

  @ApiProperty({ type: 'integer', example: 8 })
  remainingCapacity!: number;
}

export class EventPageResponseDto {
  @ApiProperty({ type: [EventResponseDto] })
  items!: EventResponseDto[];

  @ApiProperty({ type: 'integer', example: 1 })
  page!: number;

  @ApiProperty({ type: 'integer', example: 8 })
  limit!: number;

  @ApiProperty({ type: 'integer', example: 20 })
  total!: number;
}
