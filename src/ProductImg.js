import React, { useEffect, useState } from 'react';
import { cardImageCandidates } from './tcgdex';

function ProductImg({ image, title, quality = 'low', loading = 'lazy' }) {
  const [attempt, setAttempt] = useState(0);
  const candidates = cardImageCandidates(image, quality);

  useEffect(() => setAttempt(0), [image]);

  const handleLoad = (event) => {
    const { naturalWidth, naturalHeight } = event.currentTarget;
    const aspectRatio = naturalWidth / naturalHeight;
    if (aspectRatio > 0.92 || aspectRatio < 0.52) {
      setAttempt((current) => current + 1);
    }
  };

  if (!candidates.length || attempt >= candidates.length) {
    return <div className="image-fallback" role="img" aria-label={`${title} card image unavailable`}><span>POKEMON TCG</span><strong>{title}</strong><small>Image unavailable</small></div>;
  }

  return <img className="pokemon-card-image" src={candidates[attempt]} alt={`${title} Pokemon trading card`} loading={loading} decoding="async" onLoad={handleLoad} onError={() => setAttempt((current) => current + 1)} />;
}

export default ProductImg;
