// Type tests for ApiResponse, checked by `npm run type-check`. Nothing imports this file, so it never ships.
import type { ApiResponse, ApiSchema } from './api';
import type { Equal, Expect } from './typeTest';

export type NamesTheSuccessBody = Expect<
    Equal<ApiResponse<'/admin/passes/events', 'get'>, ApiSchema<'StaffPassEventsOut'>>
>;

export type NamesACreatedBody = Expect<
    Equal<ApiResponse<'/admin/passes/events/{event_id}/bracket', 'post'>, ApiSchema<'StaffPassBracket'>>
>;

export type KeepsANullableBody = Expect<
    Equal<ApiResponse<'/events/lans/{path}/bracket', 'get'>, ApiSchema<'LanBracketOut'> | null>
>;

export type NoContentIsUnknown = Expect<Equal<ApiResponse<'/admin/events/{event_id}/bracket', 'delete'>, unknown>>;

// @ts-expect-error The schema has no such path, so naming it is a type error.
export type RejectsAnUnknownPath = ApiResponse<'/admin/passes/event', 'get'>;

// @ts-expect-error The path exists but has no POST, so naming it is a type error.
export type RejectsAnUnknownMethod = ApiResponse<'/admin/passes/events', 'post'>;

// @ts-expect-error The schema has no such component, so naming it is a type error.
export type RejectsAnUnknownSchema = ApiSchema<'StaffPassEvent'>;
