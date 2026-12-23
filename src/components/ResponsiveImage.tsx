type Props = {
  src: string;
  alt: string;
  className?: string;
  srcSet?: string;
  sizes?: string;
  width?: number;
  height?: number;
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'low' | 'auto';
};

export function ResponsiveImage({
  src,
  alt,
  className,
  srcSet,
  sizes,
  width,
  height,
  loading = 'lazy',
  fetchPriority = 'auto',
}: Props) {
  return (
    <img
      src={src}
      srcSet={srcSet}
      sizes={sizes}
      width={width}
      height={height}
      alt={alt}
      className={className}
      loading={loading}
      {...{ fetchpriority: fetchPriority }}
      decoding="async"
      style={width && height ? { aspectRatio: `${width} / ${height}` } : undefined}
    />
  );
}
