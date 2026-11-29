import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';

export class AddKpiResultCommentDto {
  @ApiProperty({ example: 'Great improvement on collections this week - keep it up.' })
  @IsString()
  @Length(1, 2000)
  body!: string;
}
