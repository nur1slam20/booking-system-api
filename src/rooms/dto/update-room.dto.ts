import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class UpdateRoomDto {
  @ApiPropertyOptional({ example: 'Updated Conference Room' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ example: 12, minimum: 1, maximum: 1000 })
  @IsInt()
  @Min(1)
  @Max(1000)
  @IsOptional()
  capacity?: number;
}

