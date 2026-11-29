import { ApiProperty } from '@nestjs/swagger';

export class KpiResultCommentResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty() authorName!: string;
  @ApiProperty() body!: string;
  @ApiProperty() createdAt!: string;
}
