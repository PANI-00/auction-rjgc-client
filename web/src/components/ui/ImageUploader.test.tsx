/* @vitest-environment jsdom */
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ImageUploader, type UploadedImage } from './ImageUploader';

function Harness() {
  const [images, setImages] = useState<UploadedImage[]>([]);
  return <ImageUploader images={images} onChange={setImages} />;
}

function file(name: string, type: string, size = 4): File {
  return new File([new Uint8Array(size)], name, { type });
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('ImageUploader', () => {
  it('超过 6 张被拒', async () => {
    render(<Harness />);
    const input = screen.getByLabelText('选择图片');
    const files = Array.from({ length: 7 }, (_, index) =>
      file(`image-${index}.jpg`, 'image/jpeg'),
    );

    fireEvent.change(input, { target: { files } });

    expect(await screen.findByText('最多上传 6 张图片')).toBeTruthy();
  });

  it('单张超过 5MB 被拒', async () => {
    render(<Harness />);
    const input = screen.getByLabelText('选择图片');

    fireEvent.change(input, {
      target: { files: [file('large.jpg', 'image/jpeg', 5 * 1024 * 1024 + 1)] },
    });

    expect(await screen.findByText('单张图片不能超过 5MB')).toBeTruthy();
  });

  it('上传失败显示重试，点击后重试请求', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('network'));
    vi.stubGlobal('fetch', fetchMock);
    render(<Harness />);

    const input = screen.getByLabelText('选择图片');
    fireEvent.change(input, {
      target: { files: [file('cover.jpg', 'image/jpeg')] },
    });

    const retry = await screen.findByRole('button', {
      name: '第 1 张图片上传失败，点击重试',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fireEvent.click(retry);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });
});
