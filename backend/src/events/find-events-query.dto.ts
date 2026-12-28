import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsString, Max, Min, ValidateIf } from 'class-validator';

function trimQueryValue({ value }: { value: unknown }) {
  return typeof value === 'string' ? value.trim() : value;
}

function isPresentQueryValue(_object: unknown, value: unknown) {
  return value !== undefined && value !== '';
}

function isDefinedQueryValue(_object: unknown, value: unknown) {
  return value !== undefined;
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
    description:
      'Filter kategori lengkap tanpa membedakan huruf besar dan kecil.',
    example: 'Workshop',
  })
  @Transform(trimQueryValue)
  @ValidateIf(isPresentQueryValue)
  @IsString()
  category?: string;

  @ApiPropertyOptional({
    description:
      'Filter nama kota lengkap tanpa membedakan huruf besar dan kecil.',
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
  @ValidateIf(isDefinedQueryValue)
  @IsIn(['upcoming', 'past'])
  status?: 'upcoming' | 'past';

  @ApiPropertyOptional({
    type: Number,
    minimum: 1,
    example: 1,
    description:
      'Nomor halaman. Jika page atau limit dikirim, nilai default page adalah 1.',
  })
  @Type(() => Number)
  @ValidateIf(isDefinedQueryValue)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({
    type: Number,
    minimum: 1,
    maximum: 50,
    example: 8,
    description:
      'Jumlah event per halaman. Jika page atau limit dikirim, nilai default limit adalah 8.',
  })
  @Type(() => Number)
  @ValidateIf(isDefinedQueryValue)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}
