import Image from 'next/image';
import { img } from '@/lib/content';

// next/image for a file under content/images: AVIF (or WebP) from the optimizer, the real width and height, lazy
// unless `loading="eager"`. React preloads every eager image in <head> itself, before the stylesheet, in page order.
type Props = { file: string; alt: string; sizes: string; loading?: 'eager' | 'lazy'; priority?: boolean; className?: string };

export function Img({ file, alt, sizes, loading = 'lazy', priority = false, className }: Props) {
  const { src, width, height } = img(file);
  return (
    <Image
      src={src}
      width={width}
      height={height}
      alt={alt}
      sizes={sizes}
      loading={priority ? 'eager' : loading}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      className={className}
    />
  );
}
