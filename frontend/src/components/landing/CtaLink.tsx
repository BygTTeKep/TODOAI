import type { ReactNode } from 'react';
import { ArrowRightIcon } from '../Icons';

export type CtaLocation = 'header' | 'hero' | 'final';

interface CtaLinkProps {
  location: CtaLocation;
  variant?: 'primary' | 'light' | 'text';
  size?: 'regular' | 'small';
  className?: string;
  children?: ReactNode;
}

export function CtaLink({
  location,
  variant = 'primary',
  size = 'regular',
  className = '',
  children,
}: CtaLinkProps) {
  const classes = [
    'lp-cta',
    `lp-cta--${variant}`,
    size === 'small' ? 'lp-cta--small' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <a
      href="/app"
      className={classes}
      data-cta="start-list"
      data-cta-location={location}
    >
      <span>{children ?? 'Начать список'}</span>
      <ArrowRightIcon className="lp-cta-icon" />
    </a>
  );
}
