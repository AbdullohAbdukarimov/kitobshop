import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class CreateBookDto {
  @ApiProperty({ example: 'O‘tkan kunlar' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ example: 'Abdulla Qodiriy' })
  @IsString()
  @IsNotEmpty()
  author: string;
}
