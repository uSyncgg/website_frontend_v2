import type { components, paths } from './api.generated';

// Names API types from the generated schema types (ADR frontend-0001). Services pass ApiResponse as axios's generic
// argument, so the call itself doesn't change:
//   apiClient.get<ApiResponse<'/admin/passes/events', 'get'>>('/admin/passes/events')
// Nothing checks that the URL matches the path named here; reviewers do.

type HttpMethod = 'get' | 'put' | 'post' | 'delete' | 'patch';

export type ApiPath = keyof paths;

// The methods the schema has for a path. The generated types mark the rest `?: never`.
export type ApiMethod<Path extends ApiPath> = {
    [Method in HttpMethod]-?: [NonNullable<paths[Path][Method]>] extends [never] ? never : Method;
}[HttpMethod];

type Operation<Path extends ApiPath, Method extends ApiMethod<Path>> = NonNullable<paths[Path][Method]>;

type SuccessResponse<Responses> = Responses[{
    [Status in keyof Responses]: `${Status & (string | number)}` extends `2${string}` ? Status : never;
}[keyof Responses]];

// A response the schema gives no body (204) is unknown, so nothing reads it by mistake.
type JsonBody<Response> = Response extends { content: { 'application/json': infer Body } } ? Body : unknown;

// The JSON body of a call's success response.
export type ApiResponse<Path extends ApiPath, Method extends ApiMethod<Path>> = JsonBody<
    SuccessResponse<Operation<Path, Method>['responses']>
>;

// What a call can send in its URL's query, for axios's `params`.
export type ApiQuery<Path extends ApiPath, Method extends ApiMethod<Path>> =
    Operation<Path, Method> extends { parameters: { query?: infer Query } } ? NonNullable<Query> : never;

// A named schema, for request bodies and for naming a response's parts.
export type ApiSchema<Name extends keyof components['schemas']> = components['schemas'][Name];
