import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'About Us',
  description: 'Learn about the Wolkite MESOB One-Stop Service Center',
};

export default function AboutLayout({ children }: { children: ReactNode }) {
  return children;
}