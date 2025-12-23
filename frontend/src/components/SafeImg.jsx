import React from 'react';
import isValidSrc from '../utils/isValidSrc';

export default function SafeImg({ src, alt = '', className = '', placeholder = null, ...props }) {
  if (!src || !isValidSrc(src)) {
    if (placeholder) return placeholder;
    return (
      <div className={`${className} bg-gray-100 flex items-center justify-center text-slate-400`}>
        <span className="text-sm">No image</span>
      </div>
    );
  }

  return <img src={src} alt={alt} className={className} {...props} />;
}
