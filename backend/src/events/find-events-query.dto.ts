import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsString, ValidateIf } from 'class-validator';

function trimQueryValue({ value }: { value: unknown }) {
  return typeof value === 'string' ? value.trim() : value;
}

function isPresentQueryValue(_object: unknown, value: unknown) {
  return value !== undefined && value !== '';
}

export class FindEventsQueryDto {
  @ApiPropertyOptional({
    description: 'Cari judul event tanpa membedakan huruf besar dan kecil.',
    example: 'react',
  })
  @Transform(trimQueryValue)
  @ValidateIf(isPresentQueryValue)
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description: 'Filter kategori event secara sama persis.',
    example: 'Workshop',
  })
  @Transform(trimQueryValue)
  @ValidateIf(isPresentQueryValue)
  @IsString()
  category?: string;

  @ApiPropertyOptional({
    description: 'Filter kota event secara sama persis.',
    example: 'Bandung',
  })
  @Transform(trimQueryValue)
  @ValidateIf(isPresentQueryValue)
  @IsString()
  city?: string;

  @ApiPropertyOptional({
    enum: ['upcoming', 'past'],
    description:
      'upcoming mencakup hari ini dan tanggal setelahnya di Asia/Jakarta; past sebelum hari ini.',
  })
  @IsIn(['upcoming', 'past'])
  status?: 'upcoming' | 'past';
}
