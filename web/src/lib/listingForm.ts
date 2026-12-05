import { parseIsoToMs } from './datetime';

const BEIJING_OFFSET_MS = 8 * 60 * 60 * 1000;
const LOCAL_VALUE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/;

/** 后端 ISO → `<input type="datetime-local">` 的北京时间值。 */
export function toBeijingLocalInput(iso: string | null | undefined): string {
  if (!iso) return '';
  const ms = parseIsoToMs(iso);
  if (ms === null) return '';
  const date = new Date(ms + BEIJING_OFFSET_MS);
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  const hour = String(date.getUTCHours()).padStart(2, '0');
  const minute = String(date.getUTCMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hour}:${minute}`;
}

/** datetime-local 的北京时间值 → 带 +08:00 的 ISO 字符串。 */
export function fromBeijingLocalInput(value: string): string {
  const trimmed = value.trim();
  if (trimmed === '') return '';
  if (/(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed)) return trimmed;
  if (!LOCAL_VALUE.test(trimmed)) return trimmed;
  const normalized = trimmed.length === 16 ? `${trimmed}:00` : trimmed;
  return `${normalized}+08:00`;
}
