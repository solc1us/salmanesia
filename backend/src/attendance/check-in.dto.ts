
import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class CheckInDto {
  @ApiProperty({
    description: 'UUID ticketId dari QR tiket atau input manual.',
    format: 'uuid',
    example: 'c366114c-aadb-4c98-a767-09c777abc109',
  })
  @IsUUID()
  ticketId!: string;
}
