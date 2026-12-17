import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: { default: 'RUSDRIVE — Твой автомобиль. Теперь на русском.', template: '%s | RUSDRIVE' },
  description: 'Русификация китайских автомобилей Changan, Toyota, GAC и Deepal. Проверка совместимости, настройка мультимедиа и навигации. Выберите свой автомобиль.',
  openGraph: { title: 'RUSDRIVE — Теперь на русском', description: 'Привычный язык. Новые возможности вашего автомобиля.', locale: 'ru_RU', type: 'website', images: ['/images/hero.webp'] },
  robots: { index: true, follow: true },
};
export const viewport: Viewport = { themeColor: '#080A0F' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ru"><body>{children}</body></html>;
}
