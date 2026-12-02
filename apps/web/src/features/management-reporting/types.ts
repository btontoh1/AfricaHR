import type { components } from '@/lib/api-types';

export type MeetingMinutes = components['schemas']['MeetingMinutesResponseDto'];
export type Decision = components['schemas']['DecisionResponseDto'];
export type CreateMeetingMinutesInput = components['schemas']['CreateMeetingMinutesDto'];
export type UpdateMeetingMinutesInput = components['schemas']['UpdateMeetingMinutesDto'];
export type CreateDecisionInput = components['schemas']['CreateDecisionDto'];
export type UpdateDecisionInput = components['schemas']['UpdateDecisionDto'];
export type DecisionStatus = Decision['status'];

export type Correspondence = components['schemas']['CorrespondenceResponseDto'];
export type CreateCorrespondenceInput = components['schemas']['CreateCorrespondenceDto'];
export type UpdateCorrespondenceInput = components['schemas']['UpdateCorrespondenceDto'];
export type CorrespondenceDirection = Correspondence['direction'];
export type CorrespondenceStatus = Correspondence['status'];
