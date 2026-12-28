import { IsString, IsUUID, Matches } from 'class-validator';

export class EventRegistrationParamsDto {
  @IsString()
  @Matches(/\S/, { message: 'id must not be blank' })
  id!: string;
}

export class RegistrationParamsDto {
  @IsUUID()
  id!: string;
}
