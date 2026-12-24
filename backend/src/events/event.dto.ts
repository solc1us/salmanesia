import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsDateString,
  IsInt,
  IsString,
  IsUrl,
  Matches,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';

const nonBlankText = { message: 'must be a nonempty string' };

export class CreateEventDto {
  @ApiProperty({ example: 'Workshop React Dasar' })
  @IsString(nonBlankText)
  @Matches(/\S/, nonBlankText)
  title!: string;

  @ApiProperty({ example: 'Workshop' })
  @IsString(nonBlankText)
  @Matches(/\S/, nonBlankText)
  category!: string;

  @ApiProperty({ example: 'Belajar dasar React melalui praktik.' })
  @IsString(nonBlankText)
  @Matches(/\S/, nonBlankText)
  description!: string;

  @ApiProperty({ example: 'Aula Utama' })
  @IsString(nonBlankText)
  @Matches(/\S/, nonBlankText)
  location!: string;

  @ApiProperty({ example: 'Bandung' })
  @IsString(nonBlankText)
  @Matches(/\S/, nonBlankText)
  city!: string;

  @ApiProperty({ type: String, format: 'date', example: '2027-05-10' })
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'date must use YYYY-MM-DD format',
  })
  @IsDateString({ strict: true }, { message: 'date must be a valid date' })
  date!: string;

  @ApiProperty({
    type: String,
    example: '09:00',
    pattern: '^([01]\\d|2[0-3]):[0-5]\\d$',
  })
  @IsString()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: 'startTime must use HH:mm format',
  })
  startTime!: string;

  @ApiPropertyOptional({
    type: String,
    format: 'uri',
    example: 'https://example.com/event-cover.jpg',
  })
  @ValidateIf((_object, value) => value !== undefined && value !== '')
  @IsString()
  @IsUrl({
    protocols: ['http', 'https'],
    require_protocol: true,
    require_tld: false,
  })
  image?: string;

  @ApiProperty({ minimum: 1, maximum: 2147483647, example: 20 })
  @IsInt()
  @Min(1)
  @Max(2147483647)
  capacity!: number;
}

export class UpdateEventDto extends PartialType(CreateEventDto) {}
