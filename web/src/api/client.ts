import { ApiError } from './errors';
import type { ApiErrorBody } from './types';

const API_BASE: string = import.meta.env.VITE_API_BASE ?? '/api';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

/** 把可选查询参数拼成 query string（跳过空值）。 */
export function buildQuery(params?: object): string {
  if (!params) return '';
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

async function parseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/**
 * 统一 fetch 封装。
 * - credentials: 'include'，依赖 JSESSIONID Cookie（token 不入 localStorage）。
 * - 非 2xx 解析 body 为 ApiError（含 status/code/message/field/currentPrice/minNextPrice）。
 * - 网络错误映射为 code: 'NETWORK'。
 * - 不做跳转；401 由上层（router/stores）统一处理，这里只抛错。
 */
export async function request<T>(method: HttpMethod, path: string, body?: unknown): Promise<T> {
  const url = `${API_BASE}${path}`;
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      credentials: 'include',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, { code: 'NETWORK', message: '网络连接失败，请检查网络后重试' }, path);
  }

  const data = await parseBody(response);

  if (!response.ok) {
    const err = (data ?? {}) as Partial<ApiErrorBody>;
    throw new ApiError(
      response.status,
      {
        code: err.code ?? 'UNKNOWN',
        message: err.message ?? '',
        field: err.field,
        currentPrice: typeof err.currentPrice === 'number' ? err.currentPrice : undefined,
        minNextPrice: typeof err.minNextPrice === 'number' ? err.minNextPrice : undefined,
        maxNextPrice: typeof err.maxNextPrice === 'number' ? err.maxNextPrice : undefined,
        retryAfterSeconds: typeof err.retryAfterSeconds === 'number' ? err.retryAfterSeconds : undefined,
      },
      path,
    );
  }

  return data as T;
}
