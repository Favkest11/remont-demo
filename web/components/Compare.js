'use client';

import { useState } from 'react';

export default function Compare({ before, after, t, title = '', className = '', eager = false, start = 50 }) {
  const [position, setPosition] = useState(start);
  const loading = eager ? 'eager' : 'lazy';

  return (
    <div className={`compare ${className}`} style={{ '--position': `${position}%` }}>
      <img src={after} alt={`${title} ${t.after}`.trim()} loading={loading} />
      <img className="compare-before" src={before} alt={`${title} ${t.before}`.trim()} loading={loading} />
      <span className="compare-label left" style={{ opacity: position < 18 ? 0 : 1 }}>{t.before}</span>
      <span className="compare-label right" style={{ opacity: position > 82 ? 0 : 1 }}>{t.after}</span>
      <input
        type="range"
        min="0"
        max="100"
        value={position}
        onChange={(event) => setPosition(Number(event.target.value))}
        aria-label={title ? `${t.slider}: ${title}` : t.slider}
      />
      <span className="level" aria-hidden="true">
        <span className="vial"><span className="bubble" style={{ translate: `0 ${(position - 50) * 0.3}px` }} /></span>
      </span>
    </div>
  );
}
