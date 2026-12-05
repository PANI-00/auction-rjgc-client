import { describe, expect, it } from 'vitest';
import { safeImageSrc } from './safeUrl';

describe('safeImageSrc', () => {
  it('允许 /uploads/ 相对路径', () => {
    expect(safeImageSrc('/uploads/cover.jpg')).toBe('/uploads/cover.jpg');
  });

  it('允许 /assets/ 内置示例图', () => {
    expect(safeImageSrc('/assets/img/lot-01.jpg')).toBe('/assets/img/lot-01.jpg');
  });

  it('允许 https:// 绝对地址', () => {
    expect(safeImageSrc('https://cdn.example.com/a.jpg')).toBe('https://cdn.example.com/a.jpg');
    expect(safeImageSrc('  https://cdn.example.com/a.jpg  ')).toBe('https://cdn.example.com/a.jpg');
  });

  it('拒绝 http、data、javascript、协议相对和空值', () => {
    expect(safeImageSrc('http://cdn.example.com/a.jpg')).toBeNull();
    expect(safeImageSrc('data:image/png;base64,abc')).toBeNull();
    expect(safeImageSrc('javascript:alert(1)')).toBeNull();
    expect(safeImageSrc('//cdn.example.com/a.jpg')).toBeNull();
    expect(safeImageSrc('/other/a.jpg')).toBeNull();
    expect(safeImageSrc('')).toBeNull();
    expect(safeImageSrc(null)).toBeNull();
    expect(safeImageSrc(undefined)).toBeNull();
  });

  it('拒绝格式错误的 https 地址', () => {
    expect(safeImageSrc('https://')).toBeNull();
  });
});
