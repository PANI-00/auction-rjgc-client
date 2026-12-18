import type { ApiErrorBody } from './types';

/** 已知错误码 -> 兜底文案（后端未返回 message 或网络错误时使用）。 */
export const ERROR_MESSAGES: Record<string, string> = {
  NETWORK: '网络连接失败，请检查网络后重试',
  UNAUTHENTICATED: '请先登录',
  FORBIDDEN: '当前角色无权访问',
  INVALID_CREDENTIALS: '用户名或密码错误',
  PRICE_TOO_LOW: '报价低于最低可报价',
  PRICE_TOO_HIGH: '单次加价不能超过 10 个步长',
  ALREADY_LEADING: '当前账号已是领先者',
  INVALID_STEP: '报价与起拍价的差额必须为加价步长的整数倍',
  BID_CONFLICT: '出价人数较多，请刷新行情后重试',
  ENDED: '场次已截止',
  NOT_STARTED: '场次尚未开始',
  USERNAME_TAKEN: '用户名已被占用',
  LOGIN_LOCKED: '密码连续错误，登录已冻结，请稍后重试',
  AUCTION_NOT_FOUND: '场次不存在或尚未上架',
  LISTING_NOT_FOUND: '房源不存在',
  LISTING_NOT_EDITABLE: '只有已驳回的房源可以修改',
  REVIEW_NOT_PENDING: '只有待审场次可以审核',
  AUCTION_NOT_PUBLISHED: '只有已上架且未落槌的场次可以撤销发布',
  START_TIME_PASSED: '已到达开始时间，请驳回后重新排期',
  INVALID_ARGUMENT: '请求参数不合法',
  INTERNAL_ERROR: '服务器内部错误',
};

/** 根据错误码取兜底文案。 */
export function humanMessage(code: string, fallback = '请求失败，请重试'): string {
  return ERROR_MESSAGES[code] ?? fallback;
}

/** 统一 API 错误：携带 HTTP 状态码、业务错误码与可选字段。 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly field?: string;
  readonly currentPrice?: number;
  readonly minNextPrice?: number;
  readonly maxNextPrice?: number;
  readonly retryAfterSeconds?: number;
  /** 发起请求的 API path（不含 /api 前缀），用于区分登录/会话接口的 401。 */
  readonly path?: string;

  constructor(status: number, body: ApiErrorBody, path?: string) {
    super(body.message || humanMessage(body.code));
    this.name = 'ApiError';
    this.status = status;
    this.code = body.code;
    this.field = body.field;
    this.currentPrice = body.currentPrice;
    this.minNextPrice = body.minNextPrice;
    this.maxNextPrice = body.maxNextPrice;
    this.retryAfterSeconds = body.retryAfterSeconds;
    this.path = path;
  }
}

/** 统一的用户可读错误文案；403 按设计方向统一为“当前账号无权限”。 */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403 || error.code === 'FORBIDDEN') return '当前账号无权限';
    return error.message || humanMessage(error.code);
  }
  if (error instanceof Error && error.message) return error.message;
  return '请求失败，请重试';
}
