import { useState } from 'react';
import type { HomeData } from '../types';

export function Logo({ home }: { home: HomeData }) {
  const [source, setSource] = useState('/images/logo.png');
  return (
    <img
      className="logo"
      src={source}
      alt={home.name}
      onError={() => setSource(home.logo)}
    />
  );
}
