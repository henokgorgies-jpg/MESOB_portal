import type { Metadata } from 'next';
import { headers } from 'next/headers';
import './globals.css';
import { Providers } from '@/components/providers';
import { ClientToaster } from '@/components/client-toaster';

export const metadata: Metadata = {
  title: {
    default: 'Wolkite MESOB One-Stop Service Portal',
    template: '%s | MESOB Portal',
  },
  description:
    'Official portal of the Wolkite MESOB One-Stop Service Center, Gurage Zone, Central Ethiopia. Access government services efficiently and transparently.',
  keywords: ['MESOB', 'Wolkite', 'Gurage Zone', 'government services', 'one-stop service', 'Ethiopia'],
  openGraph: {
    type: 'website',
    locale: 'am_ET',
    url: 'https://wolkite.mesob.et',
    siteName: 'Wolkite MESOB Portal',
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  void nonce;

  return (
    <html lang="am" suppressHydrationWarning>
      <body className="font-sans antialiased" suppressHydrationWarning>
        <Providers>
          {children}
        </Providers>
        <ClientToaster />
      </body>
    </html>
  );
}
