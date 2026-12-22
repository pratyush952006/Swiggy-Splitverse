import React, { useState } from 'react';

interface FoodImageProps {
  src: string;
  alt: string;
  emoji?: string;
  className?: string;
}

export const FoodImage: React.FC<FoodImageProps> = ({
  src,
  alt,
  emoji = '🍽️',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-[#FFF3E8] to-[#FFE1C6] text-3xl select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <span>{emoji}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
      loading="lazy"
    />
  );
};
