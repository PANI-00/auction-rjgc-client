import { describe, expect, it } from 'vitest';
import { ApiError, ERROR_MESSAGES, humanMessage } from './errors';

describe('error messages', () => {
  it('包含后端 PR #2 新增的错误码兜底文案', () => {
    expect(humanMessage('BID_CONFLICT')).toBe(ERROR_MESSAGES.BID_CONFLICT);
    expect(humanMessage('USERNAME_TAKEN')).toBe(ERROR_MESSAGES.USERNAME_TAKEN);
    expect(humanMessage('LOGIN_LOCKED')).toBe(ERROR_MESSAGES.LOGIN_LOCKED);
    expect(humanMessage('ENDED')).toBe(ERROR_MESSAGES.ENDED);
  });

  it('未知错误码使用传入的 fallback', () => {
    expect(humanMessage('UNKNOWN_CODE', '自定义提示')).toBe('自定义提示');
  });

  it('透传登录冻结剩余秒数', () => {
    const error = new ApiError(429, { code: 'LOGIN_LOCKED', message: '', retryAfterSeconds: 45 });
    expect(error.retryAfterSeconds).toBe(45);
    expect(error.message).toBe(ERROR_MESSAGES.LOGIN_LOCKED);
  });
});
