import { imageVariants } from '../../lib/catalog';

type Props = {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  sizes?: string;
  /** Default lazy — eager seulement LCP / first paint. */
  loading?: 'lazy' | 'eager';
  fetchPriority?: 'high' | 'low' | 'auto';
  className?: string;
  onReady?: (img: HTMLImageElement) => void;
};

/**
 * Listing / thumbs : AVIF → WebP → JPG (pas le PNG 2 Mo).
 * crossOrigin = placeShot canvas OK sur CDN Supabase.
 */
export default function ProductShot({
  src,
  alt,
  width = 960,
  height = 1200,
  sizes,
  loading = 'lazy',
  fetchPriority,
  className,
  onReady,
}: Props) {
  const v = imageVariants(src);

  const ready = (img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth) onReady?.(img);
  };

  return (
    <picture className={className}>
      <source srcSet={v.avif} type="image/avif" />
      <source srcSet={v.webp} type="image/webp" />
      <img
        src={v.display}
        alt={alt}
        width={width}
        height={height}
        sizes={sizes}
        loading={loading}
        decoding="async"
        fetchPriority={fetchPriority}
        crossOrigin="anonymous"
        draggable={false}
        ref={ready}
        onLoad={(e) => onReady?.(e.currentTarget)}
        onError={(e) => {
          const img = e.currentTarget;
          if (v.master && img.src !== v.master) img.src = v.master;
        }}
      />
    </picture>
  );
}
