import type { Metadata } from 'next';
import { Fraunces, Plus_Jakarta_Sans, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';

const fraunces = Fraunces({
  subsets: ['latin', 'latin-ext'],
  weight: ['500', '600', '700'],
  variable: '--font-fraunces',
  display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600'],
  variable: '--font-plex-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Okul Proje Asistanı',
  description:
    'Öğretmenler için TÜBİTAK 4006, Erasmus+ ve okul projelerinde adım adım onaylı hazırlık takvimi, görev dağılımı ve taslak üretim çalışma masası.',
  openGraph: {
    title: 'Okul Proje Asistanı',
    description:
      'Öğretmenler için TÜBİTAK 4006, Erasmus+ ve okul projelerinde adım adım onaylı hazırlık takvimi, görev dağılımı ve taslak üretim çalışma masası.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Okul Proje Asistanı',
    description:
      'Öğretmenler için TÜBİTAK 4006, Erasmus+ ve okul projelerinde adım adım onaylı hazırlık takvimi, görev dağılımı ve taslak üretim çalışma masası.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="tr"
      className={`${fraunces.variable} ${plusJakartaSans.variable} ${ibmPlexMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[#FBF9F5] font-sans text-[#1C1917] antialiased selection:bg-[#1E3A8A]/15 selection:text-[#1E3A8A]"
      >
        {children}
      </body>
    </html>
  );
}
