import React, { useState, useEffect, memo } from 'react';
import { getFallbackProductImage } from '../utils/imageFallback';

function SmartImage({ src, fallbackSrc, alt = '', className = '', style, decoding = 'async', ...rest }) {
  const [imgSrc, setImgSrc] = useState(src || fallbackSrc || getFallbackProductImage(src, alt));
  const [triedFallbackSrc, setTriedFallbackSrc] = useState(false);

  useEffect(() => {
    setImgSrc(src || fallbackSrc || getFallbackProductImage(src, alt));
    setTriedFallbackSrc(false);
  }, [src, fallbackSrc, alt]);

  const handleError = () => {
    if (!triedFallbackSrc && fallbackSrc && imgSrc !== fallbackSrc) {
      setTriedFallbackSrc(true);
      setImgSrc(fallbackSrc);
      return;
    }
    const generated = getFallbackProductImage(src || imgSrc, alt);
    if (imgSrc !== generated) {
      setImgSrc(generated);
    }
  };

  return (
    <img
      src={imgSrc}
      alt={alt}
      decoding={decoding}
      onError={handleError}
      className={className}
      style={style}
      {...rest}
    />
  );
}

export default memo(SmartImage);
