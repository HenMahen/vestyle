import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ImgHTMLAttributes,
} from 'react';

interface BoutiqueImageProps
  extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'className' | 'style'> {
  src: string;
  alt: string;
  className?: string;
  wrapperClassName?: string;
  shimmerClassName?: string;
  showShimmer?: boolean;
  style?: CSSProperties;
}

export function BoutiqueImage({
  src,
  alt,
  width = 600,
  height = 800,
  className = '',
  wrapperClassName = 'relative h-full w-full',
  shimmerClassName = 'rounded-inherit',
  showShimmer = true,
  style,
  onLoad,
  onError,
  ...rest
}: BoutiqueImageProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  return (
    <span className={`block overflow-hidden ${wrapperClassName}`}>
      {showShimmer && !loaded ? (
        <span
          aria-hidden="true"
          className={`boutique-shimmer pointer-events-none absolute inset-0 ${shimmerClassName}`}
        />
      ) : null}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        width={width}
        height={height}
        style={style}
        onLoad={(event) => {
          setLoaded(true);
          onLoad?.(event);
        }}
        onError={(event) => {
          setLoaded(true);
          onError?.(event);
        }}
        className={`${className} ${
          loaded ? 'boutique-img-loaded' : 'boutique-img-loading'
        }`}
        {...rest}
      />
    </span>
  );
}
