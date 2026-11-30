import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: { default: 'Field Notes', template: '%s | Field Notes' },
  description: 'Short essays on building software.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header>
          <a href="/">Field Notes</a>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
