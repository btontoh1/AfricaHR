import type { components } from '@/lib/api-types';

export type Policy = components['schemas']['PolicyResponseDto'];
export type CreatePolicyInput = components['schemas']['CreatePolicyDto'];
export type RequestPolicyUploadUrlInput = components['schemas']['RequestPolicyUploadUrlDto'];
export type PolicyUploadUrlResult = components['schemas']['PolicyUploadUrlResponseDto'];
export type UpdatePolicyInput = components['schemas']['UpdatePolicyDto'];
export type PolicyAcknowledgement = components['schemas']['PolicyAcknowledgementResponseDto'];
export type AudienceScope = Policy['audienceScope'];
