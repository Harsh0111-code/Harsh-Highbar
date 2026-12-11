import React, { useState } from 'react';
import { Utensils } from 'lucide-react';

interface DishImageProps {
  src?: string;
  alt: string;
  category?: string;
  className?: string;
}

export const DishImage: React.FC<DishImageProps> = ({
  src,
  alt,
  category = 'Culinary',
  className = 'w-full h-full object-cover',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#1C1C22] via-[#141418] to-[#0B0B0D] text-[#D4AF37]/80 p-6 text-center select-none"
        role="img"
        aria-label={alt}
      >
        <div className="w-11 h-11 rounded-full border border-[#D4AF37]/30 flex items-center justify-center mb-2.5 bg-[#0B0B0D]/60">
          <Utensils className="w-5 h-5 text-[#D4AF37]" />
        </div>
        <span className="text-[11px] tracking-[0.16em] uppercase text-[#9E998E] font-medium">
          {category}
        </span>
        <span className="font-display text-sm text-[#F5F2EB]/90 mt-1 line-clamp-1 max-w-[90%]">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
    />
  );
};
