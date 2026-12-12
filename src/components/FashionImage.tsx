import { ImageCropRegion } from '../types/store';
import { isSafeDisplayUrl } from '../utils/formatters';

interface FashionImageProps {
  src: string;
  alt: string;
  crop?: ImageCropRegion;
  className?: string;
  loading?: 'lazy' | 'eager';
}

export function FashionImage({
  src,
  alt,
  crop,
  className = '',
  loading = 'lazy',
}: FashionImageProps) {
  if (!isSafeDisplayUrl(src)) {
    return null;
  }

  if (crop === 'hoodie') {
    return (
      <img
        src={src}
        alt={alt}
        loading={loading}
        referrerPolicy="no-referrer"
        className={`w-[240%] max-w-none h-auto absolute left-[-120%] top-[-2%] ${className}`}
      />
    );
  }

  if (crop === 'tshirt') {
    return (
      <img
        src={src}
        alt={alt}
        loading={loading}
        referrerPolicy="no-referrer"
        className={`w-[390%] max-w-none h-auto absolute left-[-170%] top-[-170%] ${className}`}
      />
    );
  }

  if (crop === 'sweatshirt') {
    return (
      <img
        src={src}
        alt={alt}
        loading={loading}
        referrerPolicy="no-referrer"
        className={`w-[380%] max-w-none h-auto absolute left-[-274%] top-[-166%] ${className}`}
      />
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      className={`w-full h-full object-cover ${className}`}
    />
  );
}
