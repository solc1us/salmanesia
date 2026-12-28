import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, Matches } from 'class-validator';
import type { Role } from '../generated/prisma/enums.js';

export class RegisterDto {
  @ApiProperty({ example: 'Peserta Uji' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({ example: 'peserta' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsString()
  @IsNotEmpty()
  username!: string;

  @ApiProperty({ example: 'peserta@example.com' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  email!: string;

  @ApiProperty({
    example: 'Password123!',
    description: 'Maksimal 72 byte UTF-8. Isi password tidak di-trim.',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/, { message: 'password should not be whitespace only' })
  password!: string;
}

export class LoginDto {
  @ApiProperty({ example: 'peserta' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsString()
  @IsNotEmpty()
  username!: string;

  @ApiProperty({
    example: 'Password123!',
    description: 'Maksimal 72 byte UTF-8. Isi password tidak di-trim.',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/, { message: 'password should not be whitespace only' })
  password!: string;
}

export class UserResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: 'c366114c-aadb-4c98-a767-09c777abc109',
  })
  id!: string;

  @ApiProperty({ example: 'Peserta Uji' })
  name!: string;

  @ApiProperty({ example: 'peserta' })
  username!: string;

  @ApiProperty({ example: 'peserta@example.com' })
  email!: string;

  @ApiProperty({ enum: ['USER', 'ADMIN'], example: 'USER' })
  role!: Role;
}

export class SessionResponseDto {
  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  accessToken!: string;

  @ApiProperty({ type: UserResponseDto })
  user!: UserResponseDto;
}
