import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class CheckInDto {
  @ApiProperty({
    format: 'uuid',
    example: 'c366114c-aadb-4c98-a767-09c777abc109',
  })
  @IsUUID()
  ticketId!: string;
}
