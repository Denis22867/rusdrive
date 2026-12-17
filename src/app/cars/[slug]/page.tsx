import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { readContent } from '@/lib/server/store';
import { ModelPage } from '@/components/model-page';
export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> { const { slug } = await params; const car = (await readContent()).cars.find(car => car.slug === slug); if (!car) return { title: 'Автомобиль не найден' }; return { title: `Русификация ${car.brand} ${car.name}`, description: `Русификация ${car.brand} ${car.name}: проверка версии ПО, настройка интерфейса и совместимых функций. Стоимость и сроки уточняются индивидуально.`, openGraph: { images: [car.image] } }; }
export default async function Page({ params }: Props) { const { slug } = await params; const content = await readContent(); const car = content.cars.find(car => car.slug === slug); if (!car) notFound(); return <ModelPage car={car} content={content}/>; }
