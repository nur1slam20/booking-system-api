import { ApiProperty } from '@nestjs/swagger';
import { IsEmail } from 'class-validator';

export class UpdateProfileDto {
  @ApiProperty({ example: 'updated-user@example.com' })
  @IsEmail()
  email!: string;
}
