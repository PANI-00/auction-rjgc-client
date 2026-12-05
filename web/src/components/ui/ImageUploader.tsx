import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from 'react';
import { endpoints } from '../../api/endpoints';
import { errorMessage } from '../../api/errors';
import { Info, Loader2, Plus, RefreshCw, X } from '../icons';
import { InlineError } from '../ui/InlineError';
import '../../styles/pages/image-uploader.css';

const MAX_IMAGES = 6;
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export type UploadStatus = 'uploading' | 'done' | 'error';

export interface UploadedImage {
  id: string;
  preview: string;
  url: string | null;
  status: UploadStatus;
}

export interface ImageUploaderProps {
  images: UploadedImage[];
  onChange: (images: UploadedImage[]) => void;
  max?: number;
}

let nextId = 1;

export function validateImageFile(file: File): string | null {
  if (!ACCEPTED_TYPES.has(file.type)) return '只支持 JPG、PNG、WebP 图片';
  if (file.size > MAX_FILE_SIZE) return '单张图片不能超过 5MB';
  return null;
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('读取图片失败'));
    reader.readAsDataURL(file);
  });
}

/** 1–6 张图片；封面写入后端，其余图片仅本机可见。 */
export function ImageUploader({ images, onChange, max = MAX_IMAGES }: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const imagesRef = useRef(images);
  imagesRef.current = images;
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const update = (next: UploadedImage[]) => {
    imagesRef.current = next;
    onChange(next);
  };

  const patch = (id: string, changes: Partial<UploadedImage>) => {
    update(
      imagesRef.current.map((image) =>
        image.id === id ? { ...image, ...changes } : image,
      ),
    );
  };

  const uploadOne = async (image: UploadedImage) => {
    patch(image.id, { status: 'uploading' });
    try {
      const response = await endpoints.uploadImage(image.preview);
      patch(image.id, { status: 'done', url: response.url });
    } catch (uploadError) {
      patch(image.id, { status: 'error' });
      setError(errorMessage(uploadError));
    }
  };

  const addFiles = async (files: File[]) => {
    setError(null);
    if (files.length === 0) return;
    if (imagesRef.current.length + files.length > max) {
      setError(`最多上传 ${max} 张图片`);
      return;
    }

    for (const file of files) {
      const validation = validateImageFile(file);
      if (validation) {
        setError(validation);
        return;
      }
    }

    for (const file of files) {
      let preview: string;
      try {
        preview = await readAsDataUrl(file);
      } catch {
        setError('读取图片失败，请重试');
        return;
      }

      const image: UploadedImage = {
        id: `image-${nextId++}`,
        preview,
        url: null,
        status: 'uploading',
      };
      update([...imagesRef.current, image]);
      void uploadOne(image);
    }
  };

  const handleInput = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    void addFiles(files);
    event.target.value = '';
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    void addFiles(Array.from(event.dataTransfer.files));
  };

  const openPicker = () => inputRef.current?.click();

  const retry = (image: UploadedImage) => {
    setError(null);
    void uploadOne(image);
  };

  const remove = (id: string) => {
    update(imagesRef.current.filter((image) => image.id !== id));
  };

  const handleSlotKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    image: UploadedImage | null,
  ) => {
    if (!image) return;
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      remove(image.id);
    }
  };

  return (
    <div className="image-uploader">
      <input
        ref={inputRef}
        className="visually-hidden"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        onChange={handleInput}
        aria-label="选择图片"
      />

      <div
        className={`image-grid${dragging ? ' is-dragging' : ''}`}
        onDragEnter={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        {Array.from({ length: max }, (_, index) => {
          const image = images[index] ?? null;
          if (!image) {
            return (
              <button
                key={`empty-${index}`}
                type="button"
                className="image-slot image-slot-empty"
                onClick={openPicker}
                aria-label={index === 0 ? '添加封面图片' : `添加第 ${index + 1} 张图片`}
              >
                <Plus size={24} aria-hidden="true" />
                <span>{index === 0 ? '封面' : '添加'}</span>
              </button>
            );
          }

          return (
            <div key={image.id} className="image-slot-wrap">
              <button
                type="button"
                className={`image-slot image-slot-filled is-${image.status}`}
                onClick={() => {
                  if (image.status === 'error') retry(image);
                }}
                onKeyDown={(event) => handleSlotKeyDown(event, image)}
                aria-label={
                  image.status === 'error'
                    ? `第 ${index + 1} 张图片上传失败，点击重试`
                    : `第 ${index + 1} 张图片${index === 0 ? '（封面）' : ''}`
                }
              >
                <img src={image.preview} alt="" />
                {index === 0 ? <span className="image-cover-tag">封面</span> : null}
                {image.status === 'uploading' ? (
                  <span className="image-progress" aria-label="上传中">
                    <Loader2 size={20} aria-hidden="true" />
                  </span>
                ) : null}
                {image.status === 'error' ? (
                  <span className="image-error" role="status">
                    <RefreshCw size={20} aria-hidden="true" />
                    重试
                  </span>
                ) : null}
              </button>
              <button
                type="button"
                className="image-remove"
                onClick={() => remove(image.id)}
                aria-label={`删除第 ${index + 1} 张图片`}
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>

      <InlineError message={error} />
      <p className="image-note">
        <Info size={16} aria-hidden="true" />
        其余图片仅本机可见；后端仅保存封面。
      </p>
    </div>
  );
}
