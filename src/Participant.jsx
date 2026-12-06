import { useEffect, useState } from 'react';
import { CalendarDays, Gift, Heart, ShieldCheck } from 'lucide-react';
import { Extras, extrasCopy, useExtras } from './Extras.jsx';
import { Linkified, Photo, PhotoPicker, mediaCopy } from './Media.jsx';

const copy = {
  es: { tap: 'Toca el sobre para abrirlo', hide: 'Volver a cerrar', today: '¡Hoy es el gran día!', one: 'Falta 1 día', many: 'Faltan {n} días', past: 'La entrega ya ha pasado', card: 'Tu ficha de pistas', cardHelp: 'La verá quien te regala. Rellena lo que quieras.', size: 'Talla de ropa', color: 'Color favorito', snack: '¿Dulce o salado?', snacks: ['🍫 Dulce', '🥨 Salado', '😋 Los dos'], hobby: 'Lo que más te gusta hacer', never: 'Nunca me regales…', theirCard: 'Sus pistas', saveCard: 'Guardar ficha', savedCard: 'Ficha guardada' },
  ca: { tap: 'Toca el sobre per obrir-lo', hide: 'Torna a tancar', today: 'Avui és el gran dia!', one: 'Falta 1 dia', many: 'Falten {n} dies', past: 'El lliurament ja ha passat', card: 'La teva fitxa de pistes', cardHelp: 'La veurà qui et fa el regal. Omple el que vulguis.', size: 'Talla de roba', color: 'Color preferit', snack: 'Dolç o salat?', snacks: ['🍫 Dolç', '🥨 Salat', '😋 Tots dos'], hobby: 'El que més t’agrada fer', never: 'No em regalis mai…', theirCard: 'Les seves pistes', saveCard: 'Desa la fitxa', savedCard: 'Fitxa desada' },
  en: { tap: 'Tap the envelope to open it', hide: 'Close again', today: 'Today is the big day!', one: '1 day to go', many: '{n} days to go', past: 'Gift day has passed', card: 'Your hint card', cardHelp: 'Your gift giver will see it. Fill in whatever you like.', size: 'Clothing size', color: 'Favourite colour', snack: 'Sweet or savoury?', snacks: ['🍫 Sweet', '🥨 Savoury', '😋 Both'], hobby: 'What you love doing', never: 'Never give me…', theirCard: 'Their hints', saveCard: 'Save card', savedCard: 'Card saved' },
};
const fields = ['size', 'color', 'snack', 'hobby', 'never'];

function daysUntil(date) {
  const [y, m, d] = date.split('-').map(Number);
  const now = new Date();
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
}

export default function Participant({ supabase, invite, data, lang, t, error, notice, wish, setWish, saveWish }) {
  const c = copy[lang] || copy.es;
  const [open, setOpen] = useState(false);
  const [profile, setProfile] = useState(null);
  const [state, setState] = useState('');
  const [tab, setTab] = useState('envelope');
  const game = useExtras(supabase, invite);
  const [seen, setSeen] = useState(() => { try { return JSON.parse(localStorage.getItem(`ai080-seen-${invite.slice(0, 12)}`)) || {}; } catch { return {}; } });
  const x = extrasCopy[lang] || extrasCopy.es;
  const incoming = {
    messages: game.extras ? [...game.extras.to_recipient, ...game.extras.from_santa].filter((m) => !m.mine).map((m) => m.id) : [],
    board: game.extras ? game.extras.board.filter((p) => !p.mine).map((p) => p.id) : [],
  };
  const unread = (key) => incoming[key]?.filter((id) => !seen[key]?.includes(id)).length || 0;
  useEffect(() => {
    if (!incoming[tab] || !unread(tab)) return;
    const next = { ...seen, [tab]: incoming[tab] };
    setSeen(next);
    try { localStorage.setItem(`ai080-seen-${invite.slice(0, 12)}`, JSON.stringify(next)); } catch { /* storage unavailable */ }
  });
  const person = data?.participant;
  const mine = profile ?? person?.profile ?? {};
  const m = mediaCopy[lang] || mediaCopy.es;
  async function addWishPhoto(photo) {
    if (!await game.run('send_photo', { p_target: 'wish', p_body: '', p_anonymous: false, p_photo: photo })) throw new Error('Upload failed');
  }
  const days = data?.game.reveal_date ? daysUntil(data.game.reveal_date) : null;
  const theirs = fields.filter((f) => person?.recipient_profile?.[f]);

  function setField(field, value) {
    setProfile({ ...mine, [field]: value });
    setState('');
  }

  function openEnvelope() {
    setOpen(true);
    supabase.rpc('mark_opened', { p_token: invite }).then(({ error: failure }) => { if (failure) console.error('Could not record opening', failure); });
  }

  async function saveCard(e) {
    e.preventDefault();
    setState('saving');
    try {
      const { error: failure } = await supabase.rpc('save_profile', { p_token: invite, p_profile: mine });
      if (failure) throw failure;
      setState('saved');
    } catch (err) {
      console.error('Could not save hint card', err);
      setState('error');
    }
  }

  return (
    <main className="participant-page">
      <p className="eyebrow">AMIGO INVISIBLE 080</p>
      <h1>{data ? `${t.title} ${person.name}` : t.reveal}</h1>
      {error && <div className="notice error" role="alert">{error}</div>}
      {data && <>
        <p className="lead">{data.game.name}</p>
        <div className="details-row"><span>€{data.game.budget}</span>{data.game.reveal_date && <span>{new Date(`${data.game.reveal_date}T12:00:00`).toLocaleDateString(lang)}</span>}</div>
        {days !== null && <div className="countdown"><CalendarDays size={18} />{days < 0 ? c.past : days === 0 ? c.today : days === 1 ? c.one : c.many.replace('{n}', days)}</div>}

        <nav className="tabs">{['envelope', 'messages', 'board', 'challenge'].map((key) => <button type="button" key={key} className={tab === key ? 'active' : ''} onClick={() => setTab(key)}><span aria-hidden="true">{{ envelope: '🎁', messages: '💬', board: '📌', challenge: '🎯' }[key]}</span>{x[key]}{tab !== key && unread(key) > 0 && <i>{unread(key)}</i>}</button>)}</nav>
        {tab !== 'envelope' && <Extras tab={tab} game={game} lang={lang} recipientName={open ? person.recipient : null} />}

        {tab === 'envelope' && <>
        <section className="wishlist-card">
          <label htmlFor="wish">{t.wishlist}</label>
          <textarea id="wish" maxLength="500" value={wish} onChange={(e) => setWish(e.target.value)} placeholder={t.wishHint} />
          <button type="button" className="button secondary full" onClick={saveWish}><Heart size={17} />{notice === t.saved ? t.saved : t.save}</button>
          {game.photos.wish.length > 0 && <div className="photo-grid">{game.photos.wish.map((id) => <Photo key={id} supabase={supabase} invite={invite} id={id} lang={lang} onRemove={() => game.run('delete_wish_photo', { p_photo: id })} />)}</div>}
          {game.photos.wish.length < 3 && <PhotoPicker lang={lang} label={m.wishAdd} onPick={addWishPhoto} />}
        </section>
        {!person.recipient && <div className="waiting-card"><ShieldCheck /><p>{t.waiting}</p></div>}
        {person.recipient && !open && <button type="button" className="gift-envelope" onClick={openEnvelope}><span className="envelope-icon"><Gift size={58} /></span><b>{c.tap}</b></button>}
        {person.recipient && open && <div className="reveal-card opened">
          <div className="confetti-rain" aria-hidden="true">{Array.from({ length: 36 }, (_, i) => <i key={i} style={{ left: `${(i * 29) % 100}%`, animationDelay: `${(i % 9) * 0.12}s`, background: ['#f2c14e', '#e4572e', '#f7f3e8', '#76b041'][i % 4] }} />)}</div>
          <p className="eyebrow">{t.assigned}</p>
          <div className="recipient-name">{person.recipient}</div>
          <div className="recipient-ideas"><p className="eyebrow">{t.theirIdeas}</p><p>{person.recipient_wishlist ? <Linkified text={person.recipient_wishlist} /> : game.photos.recipient_wish.length === 0 && t.noIdeas}</p>{game.photos.recipient_wish.length > 0 && <div className="photo-grid">{game.photos.recipient_wish.map((id) => <Photo key={id} supabase={supabase} invite={invite} id={id} lang={lang} />)}</div>}</div>
          {theirs.length > 0 && <div className="recipient-ideas"><p className="eyebrow">{c.theirCard}</p>{theirs.map((f) => <p key={f}><b>{c[f]}:</b> <Linkified text={person.recipient_profile[f]} /></p>)}</div>}
          <button type="button" className="hide-button" onClick={() => setOpen(false)}>{c.hide}</button>
        </div>}

        <form className="wishlist-card form-stack" onSubmit={saveCard}>
          <div><h2>{c.card}</h2><p className="helper">{c.cardHelp}</p></div>
          {fields.map((f) => f === 'snack'
            ? <fieldset className="choices" key={f}><legend>{c.snack}</legend>{c.snacks.map((option) => <button type="button" key={option} aria-pressed={mine.snack === option} onClick={() => setField('snack', mine.snack === option ? '' : option)}>{option}</button>)}</fieldset>
            : <label key={f}>{c[f]}<input maxLength="120" value={mine[f] || ''} onChange={(e) => setField(f, e.target.value)} /></label>)}
          <button className="button secondary full" disabled={state === 'saving'}><Heart size={17} />{state === 'saved' ? c.savedCard : c.saveCard}</button>
          {state === 'error' && <div className="notice error" role="alert">{t.errSave}</div>}
        </form>

        </>}
      </>}
    </main>
  );
}
