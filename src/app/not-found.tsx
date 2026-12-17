import Link from 'next/link';
export default function NotFound() { return <main className="not-found"><span className="eyebrow">RUSDRIVE / 404</span><h1>Этот маршрут<br/>пока не найден.</h1><p>Проверьте адрес или вернитесь к каталогу автомобилей.</p><Link className="button" href="/#cars">Открыть каталог</Link></main>; }
