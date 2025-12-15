import React, { useEffect, useState } from 'react';

export function CountUp({ target, duration = 800, className = '' }: { target: number, duration?: number, className?: string }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let start = 0;
    const step = Math.ceil(target / (duration / 16));
    if (target === 0) { setCount(0); return; }
    const interval = setInterval(() => {
      start += step;
      if (start >= target) {
        setCount(target);
        clearInterval(interval);
      } else {
        setCount(start);
      }
    }, 16);
    return () => clearInterval(interval);
  }, [target, duration]);

  return <span className={className}>{count}</span>;
} 