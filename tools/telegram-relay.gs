/**
 * Пересылка заявок с сайта «Призма возможностей» в Telegram.
 * Google Apps Script (script.google.com). Токен бота хранится здесь, а не на сайте.
 *
 * Настройка:
 * 1. Project Settings → Script properties → Add property:
 *      BOT_TOKEN = токен от @BotFather
 * 2. Напишите своему боту в Telegram любое сообщение (например, /start).
 * 3. Выберите функцию setup и нажмите Run: она найдёт ваш chat id и пришлёт тестовое сообщение.
 *    Чтобы заявки приходили в группу: добавьте бота в группу, напишите там сообщение и снова запустите setup.
 * 4. Deploy → New deployment → Web app: Execute as «Me», Who has access «Anyone» → Deploy.
 *    Скопируйте URL вида https://script.google.com/macros/s/.../exec — его вставляют в js/main.js → FORM_ENDPOINT.
 */

function props_() { return PropertiesService.getScriptProperties(); }

function tg_(method, payload) {
  const token = props_().getProperty('BOT_TOKEN');
  if (!token) throw new Error('BOT_TOKEN не задан в Script properties');
  const res = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/' + method, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload || {}),
    muteHttpExceptions: true
  });
  return JSON.parse(res.getContentText());
}

/** Запустите один раз после того, как написали боту. */
function setup() {
  const upd = tg_('getUpdates', {});
  const msgs = (upd.result || []).map(u => u.message || u.channel_post || u.my_chat_member).filter(Boolean);
  if (!msgs.length) throw new Error('Бот не видит сообщений. Напишите ему /start и запустите setup ещё раз.');
  const chat = msgs[msgs.length - 1].chat;
  props_().setProperty('CHAT_ID', String(chat.id));
  tg_('sendMessage', { chat_id: chat.id, text: '✅ Готово! Сюда будут приходить заявки с сайта «Призма возможностей».' });
  Logger.log('CHAT_ID = ' + chat.id + ' (' + (chat.title || chat.username || chat.first_name) + ')');
}

function esc_(s) {
  return String(s == null ? '' : s).slice(0, 1500)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    const d = JSON.parse((e.postData && e.postData.contents) || '{}');
    if (d.website) return json_({ ok: true }); // honeypot
    if (!d.name || !d.contact) return json_({ ok: false, error: 'name and contact required' });

    const chatId = props_().getProperty('CHAT_ID');
    if (!chatId) return json_({ ok: false, error: 'CHAT_ID не задан: запустите setup' });

    const interests = Array.isArray(d.interests) ? d.interests.join(', ') : '';
    const lines = [
      '🔷 <b>Новая заявка — Призма возможностей</b>',
      '',
      '<b>Имя:</b> ' + esc_(d.name),
      '<b>Контакт:</b> ' + esc_(d.contact),
      '<b>Роль:</b> ' + esc_(d.role || '—'),
      interests ? '<b>Интересы:</b> ' + esc_(interests) : '',
      d.message ? '\n<b>Сообщение:</b>\n' + esc_(d.message) : '',
      '',
      '<i>' + Utilities.formatDate(new Date(), 'Asia/Tashkent', 'dd.MM.yyyy HH:mm') + ' (Ташкент)</i>'
    ].filter(l => l !== '');

    const r = tg_('sendMessage', { chat_id: chatId, text: lines.join('\n'), parse_mode: 'HTML', disable_web_page_preview: true });
    return json_({ ok: !!r.ok, error: r.ok ? undefined : r.description });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function doGet() { return json_({ ok: true, service: 'prizma-form-relay' }); }
