import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import { resolveInternalPath } from '../utils';

type Props = {
  href: string;
  slug?: string;
  className?: string;
  children: ReactNode;
  ariaLabel?: string;
  afTarget?: string;
};

export function SmartLink({ href, slug = '', className, children, ariaLabel, afTarget }: Props) {
  const internalPath = resolveInternalPath(href, slug);
  const afProps = afTarget ? { 'data-af-target': afTarget } : {};
  if (internalPath) {
    return (
      <Link to={internalPath} className={className} aria-label={ariaLabel} {...afProps}>
        {children}
      </Link>
    );
  }
  const externalHref = href.startsWith('/') ? new URL(href, 'https://www.orfoteknik.com').toString() : href;
  return (
    <a href={externalHref} className={className} aria-label={ariaLabel} target="_blank" rel="noreferrer" {...afProps}>
      {children}
    </a>
  );
}