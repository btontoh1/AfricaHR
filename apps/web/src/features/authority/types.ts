import type { components } from '@/lib/api-types';

export type DelegationOfAuthority = components['schemas']['DelegationOfAuthorityResponseDto'];
export type DelegationOfAuthorityLimit = components['schemas']['DelegationOfAuthorityLimitResponseDto'];
export type CreateDelegationOfAuthorityInput = components['schemas']['CreateDelegationOfAuthorityDto'];
export type UpdateDelegationOfAuthorityInput = components['schemas']['UpdateDelegationOfAuthorityDto'];
export type DelegationOfAuthorityLimitInput = components['schemas']['DelegationOfAuthorityLimitDto'];
export type DelegationAuthorityLevel = DelegationOfAuthorityLimitInput['authorityLevel'];
