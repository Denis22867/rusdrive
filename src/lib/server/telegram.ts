import type { LeadRecord } from './store';
export async function notifyTelegram(lead: LeadRecord, photo?: { bytes: Buffer; type: string; name: string }): Promise<string> {
  const token = process.env.TELEGRAM_BOT_TOKEN; const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return 'not_configured';
  const p = lead.payload;
  const text = `Новая заявка RUSDRIVE\n${p.name}\n${p.phone}\n${p.model}\nГод: ${p.year || 'не указан'}\nГород: ${p.city || 'не указан'}\n${p.comment || ''}\nНомер: ${lead.id}`;
  try {
    const form = new FormData(); form.set('chat_id', chatId);
    form.set('text', text);
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: 'POST', body: form, signal: AbortSignal.timeout(8000) });
    const result = await response.json();
    if (!response.ok || !result.ok) return 'failed';
    if (photo) {
      const upload = new FormData(); upload.set('chat_id', chatId); upload.set('caption', `Фото версии ПО. Заявка ${lead.id}`);
      upload.set('photo', new Blob([new Uint8Array(photo.bytes)], { type: photo.type }), photo.name);
      const sent = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, { method: 'POST', body: upload, signal: AbortSignal.timeout(8000) });
      const uploaded = await sent.json(); if (!sent.ok || !uploaded.ok) return 'photo_failed';
    }
    return 'sent';
  } catch { return 'failed'; }
}
