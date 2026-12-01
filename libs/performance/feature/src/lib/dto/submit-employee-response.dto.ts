import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';

/**
 * The employee's formal right of response to a COMPLETED review - a
 * one-shot statement (see PerformanceReviewService.submitResponseForSelf),
 * not a comment thread.
 */
export class SubmitEmployeeResponseDto {
  @ApiProperty({ description: "The employee's response to their manager's rating and comments" })
  @IsString()
  @Length(1, 2000)
  response!: string;
}
