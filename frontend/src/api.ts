import type { Session } from './types';

export interface ApiOptions extends Omit<RequestInit, 'body'> {
    body?: unknown;
}

export class ApiError extends Error {
    constructor(
        message: string,
        public readonly status: number,
        public readonly data: unknown,
    ) {
        super(message);
        this.name = 'ApiError';
    }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : 'An unexpected error occurred.';
}

const csrfSafeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);
const invalidCsrfTokenCode = 'invalid_csrf_token';

let csrfToken = '';
let csrfRefreshPromise: Promise<void> | null = null;

export function setCsrfToken(token: string): void {
    csrfToken = token;
}

async function refreshCsrfToken(): Promise<void> {
    if (csrfRefreshPromise === null) {
        csrfRefreshPromise = apiRequest<Session>('/api/auth/session', {}, false)
            .then((session) => {
                setCsrfToken(session.csrfToken);
            })
            .finally(() => {
                csrfRefreshPromise = null;
            });
    }

    return csrfRefreshPromise;
}

async function apiRequest<T>(path: string, options: ApiOptions, retryInvalidCsrfToken: boolean): Promise<T> {
    const method = (options.method ?? 'GET').toUpperCase();
    const headers = new Headers(options.headers);
    const { body, ...requestOptions } = options;

    if (body !== undefined && !(body instanceof FormData) && !headers.has('Content-Type')) {
        headers.set('Content-Type', method === 'PATCH' ? 'application/merge-patch+json' : 'application/json');
    }

    if (!csrfSafeMethods.has(method) && csrfToken) {
        headers.set('X-CSRF-TOKEN', csrfToken);
    }

    const response = await fetch(path, {
        credentials: 'same-origin',
        ...requestOptions,
        method,
        headers,
        body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    });

    const contentType = response.headers.get('content-type') ?? '';
    const data: unknown = contentType.includes('application/json')
        ? await response.json() as unknown
        : await response.text();

    if (!response.ok) {
        if (
            retryInvalidCsrfToken
            && !csrfSafeMethods.has(method)
            && response.status === 403
            && isRecord(data)
            && data.code === invalidCsrfTokenCode
        ) {
            await refreshCsrfToken();

            return apiRequest<T>(path, options, false);
        }

        const message = isRecord(data) && typeof data.message === 'string'
            ? data.message
            : `Request failed (${response.status}).`;
        throw new ApiError(message, response.status, data);
    }

    return data as T;
}

export function api<T = unknown>(path: string, options: ApiOptions = {}): Promise<T> {
    return apiRequest<T>(path, options, true);
}
