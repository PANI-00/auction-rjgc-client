import type { Role } from '../api/types';
import { parseIsoToMs } from './datetime';

export type FieldErrors = Record<string, string>;
export type FormValidation = { ok: true } | { ok: false; errors: FieldErrors };

export interface RegisterValues {
  username: string;
  password: string;
  role: Role | string;
}

/**
 * 发布表单的 UI 值。图片在 UI 层为 1–6 张；落库时后端目前只有
 * `imageUrl` 封面字段，阶段 2 由映射层取 `images[0]`。
 */
export interface ListingValues {
  title: string;
  address: string;
  community?: string | null;
  area: number | string;
  layout: string;
  startPrice: number | string;
  step: number | string;
  startAt: string;
  endAt: string;
  images: string[];
}

/** 解析正整数（数字或纯数字字符串）；失败返回 null。 */
export function parsePositiveInteger(value: number | string): number | null {
  if (typeof value === 'number') {
    return Number.isSafeInteger(value) && value > 0 ? value : null;
  }
  const text = value.trim();
  if (!/^\d+$/.test(text)) return null;
  const parsed = Number(text);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function parsePositiveNumber(value: number | string): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value > 0 ? value : null;
  }
  const text = value.trim();
  if (text === '') return null;
  const parsed = Number(text);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

/** 注册纯校验：用户名 3–20，密码 ≥ 8，角色仅 BIDDER/SELLER。 */
export function validateRegister(values: RegisterValues): FormValidation {
  const errors: FieldErrors = {};

  const username = values.username.trim();
  if (username.length < 3 || username.length > 20) {
    errors.username = '用户名长度应为 3–20 个字符';
  }

  if (values.password.length < 8) {
    errors.password = '密码至少 8 个字符';
  }

  if (values.role !== 'BIDDER' && values.role !== 'SELLER') {
    errors.role = '角色必须为竞买人或卖方';
  }

  return Object.keys(errors).length === 0 ? { ok: true } : { ok: false, errors };
}

/** 发布纯校验：基本资料、起拍价/步长为正整数、开拍早于截止、图片 1–6 张。 */
export function validateListing(values: ListingValues): FormValidation {
  const errors: FieldErrors = {};

  if (values.title.trim() === '') errors.title = '请填写房源标题';
  if (values.address.trim() === '') errors.address = '请填写地址';
  if (values.layout.trim() === '') errors.layout = '请填写户型';

  if (parsePositiveNumber(values.area) === null) {
    errors.area = '建筑面积必须为正数';
  }

  const startPrice = parsePositiveInteger(values.startPrice);
  if (startPrice === null) errors.startPrice = '起拍价必须为正整数元';

  const step = parsePositiveInteger(values.step);
  if (step === null) errors.step = '加价步长必须为正整数元';

  const startMs = parseIsoToMs(values.startAt);
  const endMs = parseIsoToMs(values.endAt);
  if (startMs === null) {
    errors.startAt = '开拍时间格式不正确';
  }
  if (endMs === null) {
    errors.endAt = '截止时间格式不正确';
  } else if (startMs !== null && endMs <= startMs) {
    errors.endAt = '截止时间必须晚于开拍时间';
  }

  const imageCount = values.images.length;
  if (imageCount < 1) {
    errors.images = '至少上传 1 张图片';
  } else if (imageCount > 6) {
    errors.images = '最多上传 6 张图片';
  }

  return Object.keys(errors).length === 0 ? { ok: true } : { ok: false, errors };
}
