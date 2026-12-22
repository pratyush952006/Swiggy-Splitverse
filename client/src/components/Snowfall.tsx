import React, { useMemo } from 'react';

interface SnowfallProps {
  count?: number;
}

const GLYPHS = ['❄', '❅', '❆', '•', '✦'];

export const Snowfall: React.FC<SnowfallProps> = ({ count = 24 }) => {
  const flakes = useMemo(
    () =>
      Array.from({ length: count }).map((_, i) => {
        const left = ((i * 4.3 + (i % 5) * 3.1) % 98) + 1;
        const duration = 9 + (i % 7) * 2.2;
        const delay = -((i * 1.37) % 14);
        const size = i % 4 === 0 ? 18 : i % 3 === 0 ? 14 : 10;
        const opacity = i % 3 === 0 ? 0.8 : 0.45;
        return {
          id: i,
          left: `${left}%`,
          duration: `${duration}s`,
          delay: `${delay}s`,
          fontSize: `${size}px`,
          opacity,
          glyph: GLYPHS[i % GLYPHS.length],
        };
      }),
    [count]
  );

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-20">
      {flakes.map((f) => (
        <span
          key={f.id}
          className="snowflake"
          style={{
            left: f.left,
            animationDuration: f.duration,
            animationDelay: f.delay,
            fontSize: f.fontSize,
            opacity: f.opacity,
          }}
        >
          {f.glyph}
        </span>
      ))}
    </div>
  );
};
