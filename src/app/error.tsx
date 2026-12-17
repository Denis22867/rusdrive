'use client';
export default function ErrorPage({ reset }: { reset: () => void }) { return <main className="not-found"><div className="eyebrow">RUSDRIVE</div><h1>Не удалось загрузить страницу</h1><p>Повторите попытку. Если ошибка сохраняется, проверьте доступность хранилища данных.</p><button onClick={reset} className="button">Попробовать ещё раз</button></main>; }
