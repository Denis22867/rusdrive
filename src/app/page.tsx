import { readContent } from '@/lib/server/store';
import { Home } from '@/components/home';
export const dynamic = 'force-dynamic';
export default async function Page() { return <Home content={await readContent()} />; }
