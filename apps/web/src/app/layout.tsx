import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Figtree } from 'next/font/google';
import './globals.css';

const figtree = Figtree({
  variable: '--font-figtree',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'DocVault | Enterprise document management',
  description:
    'Securely organize, access and manage your organization documents.',
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html
      lang='en'
      className={`${figtree.variable} h-full antialiased`}
    >
      <body className='min-h-full flex flex-col'>
        <script
          dangerouslySetInnerHTML={{
            __html: `try { const saved = localStorage.getItem('docvault-theme'); const dark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches; document.documentElement.classList.toggle('dark', dark); } catch {}`,
          }}
        />
        {children}
      </body>
    </html>
  );
}
