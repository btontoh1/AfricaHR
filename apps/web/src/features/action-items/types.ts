import type { components } from '@/lib/api-types';

export type ActionItem = components['schemas']['ActionItemResponseDto'];
export type CreateActionItemInput = components['schemas']['CreateActionItemDto'];
export type UpdateActionItemInput = components['schemas']['UpdateActionItemDto'];
export type ActionItemStatus = ActionItem['status'];
