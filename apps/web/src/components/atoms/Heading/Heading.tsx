import type { HTMLAttributes } from 'react'

export type HeadingLevel = 1 | 2

export interface HeadingProps extends HTMLAttributes<HTMLHeadingElement> {
  level?: HeadingLevel
}

const styles: Record<HeadingLevel, string> = {
  1: 'text-2xl/normal font-semibold text-offwhite lg:text-3xl/normal',
  2: 'text-xl/normal font-normal text-offwhite',
}

export function Heading({ level = 1, className = '', ...props }: HeadingProps) {
  const Tag = level === 1 ? 'h1' : 'h2'
  return <Tag className={`${styles[level]} ${className}`} {...props} />
}
