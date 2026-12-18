import React, { useState } from 'react';

interface Props {
  src: string;
  alt: string;
  className?: string;
}

export default function ImageWithFallback({ src, alt, className }: Props) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <span className={`img-failed ${className || ''}`.trim()} role="img" aria-label={alt}>
        图片加载失败
      </span>
    );
  }

  return <img src={src} alt={alt} className={className} onError={() => setFailed(true)} />;
}
