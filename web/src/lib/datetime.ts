/** 北京时间固定偏移；不依赖运行机器时区。 */
const BEIJING_OFFSET = '+08:00';
const HAS_OFFSET = /(?:Z|[+-]\d{2}:?\d{2})$/i;
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * 把后端 ISO 时间解析为绝对毫秒数。
 * - 带 Z / ±hh:mm 的字符串按原偏移解析；
 * - 不带偏移的字符串按 +08:00 解析（后端 AuctionTime 固定北京时间）。
 */
export function parseIsoToMs(value: string): number | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (trimmed === '') return null;

  let normalized: string;
  if (HAS_OFFSET.test(trimmed)) {
    normalized = trimmed;
  } else if (DATE_ONLY.test(trimmed)) {
    normalized = `${trimmed}T00:00:00${BEIJING_OFFSET}`;
  } else {
    normalized = `${trimmed}${BEIJING_OFFSET}`;
  }

  const ms = Date.parse(normalized);
  return Number.isNaN(ms) ? null : ms;
}

/** 服务器时间 - 本机时间；页面所有倒计时都用这个偏移校准。 */
export function computeServerOffset(serverTimeIso: string, localNowMs: number): number {
  const serverMs = parseIsoToMs(serverTimeIso);
  if (serverMs === null) {
    throw new RangeError(`无效的服务器时间：${serverTimeIso}`);
  }
  return serverMs - localNowMs;
}

/** 当前服务器时间（毫秒）。 */
export function serverNow(offsetMs: number): number {
  return Date.now() + offsetMs;
}

/** 距离目标时间还剩多少毫秒，结果不小于 0。 */
export function remainingMs(targetIso: string | null, offsetMs: number): number {
  if (!targetIso) return 0;
  const targetMs = parseIsoToMs(targetIso);
  if (targetMs === null) return 0;
  return Math.max(0, targetMs - serverNow(offsetMs));
}

const dateTimeFormatter = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const dateTimeSecondsFormatter = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

/** 以北京时间展示 `YYYY-MM-DD HH:mm`；非法/空值显示“待确认”。 */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '待确认';
  const ms = parseIsoToMs(iso);
  if (ms === null) return '待确认';
  const parts = dateTimeFormatter.formatToParts(new Date(ms));
  const value = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${value('year')}-${value('month')}-${value('day')} ${value('hour')}:${value('minute')}`;
}

/** 以北京时间展示 `YYYY-MM-DD HH:mm:ss`（出价历史等需要秒级精度的场景）。 */
export function formatDateTimeSeconds(iso: string | null | undefined): string {
  if (!iso) return '待确认';
  const ms = parseIsoToMs(iso);
  if (ms === null) return '待确认';
  const parts = dateTimeSecondsFormatter.formatToParts(new Date(ms));
  const value = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${value('year')}-${value('month')}-${value('day')} ${value('hour')}:${value('minute')}:${value('second')}`;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * 倒计时格式化：
 * - 小于 24h：`HH:MM:SS`
 * - 不小于 24h：`D天 HH:MM:SS`
 */
export function formatCountdown(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '00:00:00';

  const totalSeconds = Math.floor(ms / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const clock = `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;

  return days > 0 ? `${days}天 ${clock}` : clock;
}
