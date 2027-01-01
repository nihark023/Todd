import React, { useState } from 'react';
import { Shield } from 'lucide-react';

interface ArtFrameProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  fallbackLabel?: string;
}

export const ArtFrame: React.FC<ArtFrameProps> = ({
  src,
  alt,
  className = '',
  imgClassName = 'w-full h-full object-cover',
  fallbackLabel,
}) => {
  const [failed, setFailed] = useState(false);

  return (
    <div className={`relative overflow-hidden bg-[#111827] ${className}`}>
      {!failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={imgClassName}
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#171b26] via-[#111827] to-[#0a0e18] p-4 text-center">
          <Shield className="w-7 h-7 text-[#f59e0b]/70" />
          <span className="text-xs font-medium text-[#d8c3ad]">{fallbackLabel || alt}</span>
        </div>
      )}
    </div>
  );
};
