import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsObject,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

export class HistoryEntryDto {
  @ApiProperty({ enum: ['user', 'assistant'], example: 'user' })
  @IsIn(['user', 'assistant'])
  role!: 'user' | 'assistant';

  @ApiProperty({ example: 'Ada workshop apa?', maxLength: 1000 })
  @IsString()
  @Matches(/\S/)
  @MaxLength(1000)
  content!: string;
}

export class ChatDto {
  @ApiProperty({ example: 'Berapa sisa kursinya?', maxLength: 1000 })
  @IsString()
  @Matches(/\S/)
  @MaxLength(1000)
  message!: string;

  @ApiPropertyOptional({ type: [HistoryEntryDto], maxItems: 10 })
  @ValidateIf((body: ChatDto) => body.history !== undefined)
  @IsArray()
  @ArrayMaxSize(10)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => HistoryEntryDto)
  history?: HistoryEntryDto[];
}

export class GenerateDescriptionDto {
  @ApiProperty({ example: 'Workshop React' })
  @IsString()
  @Matches(/\S/)
  title!: string;

  @ApiProperty({ example: 'Workshop' })
  @IsString()
  @Matches(/\S/)
  category!: string;

  @ApiProperty({ example: 'Aula' })
  @IsString()
  @Matches(/\S/)
  location!: string;

  @ApiProperty({ example: 'Komponen dan state' })
  @IsString()
  @Matches(/\S/)
  points!: string;
}
