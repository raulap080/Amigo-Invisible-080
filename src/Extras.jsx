import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw, Send, Trash2 } from 'lucide-react';
import { Linkified, Photo, PhotoPicker, mediaCopy } from './Media.jsx';

export const extrasCopy = {
  es: { envelope: 'Mi sobre', messages: 'Mensajes', board: 'Tablón', challenge: 'Mi reto', refresh: 'Actualizar', send: 'Enviar', write: 'Escribe un mensaje…', toRecipient: 'A quien regalas', toRecipientHelp: 'Pregúntale lo que quieras: no sabrá quién eres.', fromSanta: 'Tu amigo invisible', fromSantaHelp: 'Habla con quien te regala. Sigue siendo un secreto.', you: 'Tú', them: 'Respuesta', santa: 'Amigo invisible', empty: 'Todavía no hay mensajes.', wait: 'Disponible cuando se haga el sorteo.', boardHelp: 'Lo ve todo el grupo.', boardWrite: 'Una broma, una pista, un aviso…', anonymous: 'Publicar como anónimo', anon: 'Anónimo', publish: 'Publicar', remove: 'Borrar', confirmRemove: '¿Borrar este mensaje?', challengeHelp: 'Tu misión secreta. ¡No la cuentes!', done: '¡Reto cumplido!', undo: 'Marcar como pendiente', swap: 'Cambiar de reto (solo una vez)', score: 'Retos cumplidos en el grupo: {a} de {b}', error: 'No se pudo completar. Inténtalo de nuevo.', loading: 'Cargando…' },
  ca: { envelope: 'El meu sobre', messages: 'Missatges', board: 'Tauler', challenge: 'El meu repte', refresh: 'Actualitza', send: 'Envia', write: 'Escriu un missatge…', toRecipient: 'A qui regales', toRecipientHelp: 'Pregunta-li el que vulguis: no sabrà qui ets.', fromSanta: 'El teu amic invisible', fromSantaHelp: 'Parla amb qui et fa el regal. Continua sent un secret.', you: 'Tu', them: 'Resposta', santa: 'Amic invisible', empty: 'Encara no hi ha missatges.', wait: 'Disponible quan es faci el sorteig.', boardHelp: 'Ho veu tot el grup.', boardWrite: 'Una broma, una pista, un avís…', anonymous: 'Publica com a anònim', anon: 'Anònim', publish: 'Publica', remove: 'Esborra', confirmRemove: 'Vols esborrar aquest missatge?', challengeHelp: 'La teva missió secreta. No l’expliquis!', done: 'Repte complert!', undo: 'Marca com a pendent', swap: 'Canvia de repte (només un cop)', score: 'Reptes complerts al grup: {a} de {b}', error: 'No s’ha pogut completar. Torna-ho a provar.', loading: 'Carregant…' },
  en: { envelope: 'My envelope', messages: 'Messages', board: 'Board', challenge: 'My challenge', refresh: 'Refresh', send: 'Send', write: 'Write a message…', toRecipient: 'Your giftee', toRecipientHelp: 'Ask anything: they will not know who you are.', fromSanta: 'Your secret Santa', fromSantaHelp: 'Talk to your gift giver. It stays a secret.', you: 'You', them: 'Reply', santa: 'Secret Santa', empty: 'No messages yet.', wait: 'Available once the draw is made.', boardHelp: 'Everyone in the group can see it.', boardWrite: 'A joke, a hint, a reminder…', anonymous: 'Post anonymously', anon: 'Anonymous', publish: 'Post', remove: 'Delete', confirmRemove: 'Delete this post?', challengeHelp: 'Your secret mission. Keep it to yourself!', done: 'Challenge done!', undo: 'Mark as pending', swap: 'Swap challenge (once only)', score: 'Group challenges done: {a} of {b}', error: 'Could not complete that. Please try again.', loading: 'Loading…' },
};

const challenges = {
  es: ['Envuelve tu regalo de la forma más original que puedas.', 'Acompaña el regalo con una poesía de cuatro versos.', 'Esconde una pista falsa para despistar sobre quién eres.', 'Consigue que alguien diga la palabra «turrón» sin pedírselo.', 'Haz un cumplido sincero a tres personas del grupo.', 'Añade al regalo algo hecho con tus manos.', 'Escribe la dedicatoria como si fueras un pirata.', 'Entrega tu regalo con una pequeña actuación.', 'Empieza un brindis el día de la entrega.', 'Haz una foto de grupo en la que todos pongan una cara rara.', 'Publica en el tablón un chiste malísimo.', 'Cuenta un recuerdo bonito de alguien de la familia.', 'Lleva puesto algo rojo y no expliques por qué.', 'Tararea un villancico hasta que alguien te siga.', 'Pon en el paquete un acertijo que haya que resolver antes de abrirlo.', 'Ofrécete a ayudar en algo antes de que te lo pidan.'],
  ca: ['Embolica el regal de la manera més original que puguis.', 'Acompanya el regal amb un poema de quatre versos.', 'Amaga una pista falsa per despistar sobre qui ets.', 'Aconsegueix que algú digui la paraula «torró» sense demanar-li.', 'Fes un compliment sincer a tres persones del grup.', 'Afegeix al regal alguna cosa feta amb les teves mans.', 'Escriu la dedicatòria com si fossis un pirata.', 'Entrega el regal amb una petita actuació.', 'Comença un brindis el dia del lliurament.', 'Fes una foto de grup on tothom faci una cara estranya.', 'Publica al tauler un acudit dolentíssim.', 'Explica un record bonic d’algú de la família.', 'Porta alguna cosa vermella i no expliquis per què.', 'Taral·leja una nadala fins que algú et segueixi.', 'Posa al paquet una endevinalla que s’hagi de resoldre abans d’obrir-lo.', 'Ofereix-te a ajudar en alguna cosa abans que t’ho demanin.'],
  en: ['Wrap your gift as creatively as you can.', 'Add a four-line poem to your gift.', 'Plant a false clue about who you are.', 'Get someone to say “nougat” without asking them to.', 'Give a sincere compliment to three people.', 'Add something handmade to your gift.', 'Write the card as if you were a pirate.', 'Hand over your gift with a little performance.', 'Start a toast on gift day.', 'Take a group photo with everyone making a funny face.', 'Post a really bad joke on the board.', 'Share a lovely memory about a family member.', 'Wear something red and do not explain why.', 'Hum a carol until someone joins in.', 'Add a riddle to solve before opening the parcel.', 'Offer to help with something before being asked.'],
};

export function useExtras(supabase, invite) {
  const [extras, setExtras] = useState(null);
  const [failed, setFailed] = useState(false);
  const latest = useRef(0);
  const [photos, setPhotos] = useState({ messages: {}, posts: {}, wish: [], recipient_wish: [] });
  const load = useCallback(async () => {
    const request = ++latest.current;
    try {
      const [{ data, error }, index] = await Promise.all([supabase.rpc('get_extras', { p_token: invite }), supabase.rpc('get_photo_index', { p_token: invite })]);
      if (index.error) console.error('Could not load photos', index.error);
      else if (index.data?.messages && request === latest.current) setPhotos(index.data);
      if (error) throw error;
      if (request !== latest.current) return; // a newer reload is on its way
      setExtras(data);
      setFailed(false);
    } catch (err) {
      console.error('Could not load game extras', err);
      setFailed(true);
    }
  }, [supabase, invite]);
  useEffect(() => {
    load();
    // Periodic reload stays as a fallback if the live connection drops.
    const refreshIfVisible = () => { if (document.visibilityState === 'visible') load(); };
    const timer = setInterval(refreshIfVisible, 30000);
    document.addEventListener('visibilitychange', refreshIfVisible);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', refreshIfVisible); };
  }, [load]);
  useEffect(() => {
    let active = true;
    let channels = [];
    supabase.rpc('get_channels', { p_token: invite }).then(({ data, error }) => {
      if (error) console.error('Live updates unavailable', error);
      if (!active || !data) return;
      channels = [data.personal, data.group].map((topic) => supabase
        .channel(topic)
        .on('broadcast', { event: 'ping' }, () => load())
        .subscribe((status) => { if (status === 'SUBSCRIBED') load(); }));
    });
    return () => { active = false; channels.forEach((channel) => supabase.removeChannel(channel)); };
  }, [supabase, invite, load]);
  const run = useCallback(async (fn, args) => {
    try {
      const { error } = await supabase.rpc(fn, { p_token: invite, ...args });
      if (error) throw error;
      await load();
      return true;
    } catch (err) {
      console.error(`${fn} failed`, err);
      setFailed(true);
      return false;
    }
  }, [supabase, invite, load]);
  return { extras, photos, failed, load, run, supabase, invite };
}

const time = (at, lang) => new Date(at).toLocaleString(lang, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

function Composer({ placeholder, label, onSend, lang, children }) {
  const m = mediaCopy[lang] || mediaCopy.es;
  const [body, setBody] = useState('');
  const [photo, setPhoto] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (!body.trim() && !photo) return;
    setBusy(true);
    if (await onSend(body, photo)) { setBody(''); setPhoto(''); }
    setBusy(false);
  }
  return <form className="composer" onSubmit={submit}><textarea aria-label={placeholder} maxLength="500" rows="2" value={body} onChange={(e) => setBody(e.target.value)} placeholder={placeholder} />
    {photo ? <div className="photo-preview"><img src={photo} alt={m.alt} /><button type="button" className="text-button" onClick={() => setPhoto('')}>{m.discard}</button></div> : <PhotoPicker lang={lang} onPick={setPhoto} disabled={busy} />}
    {children}<button className="button primary full" disabled={busy || (!body.trim() && !photo)}><Send size={15} />{label}</button></form>;
}

function Content({ body, photoId, game, lang }) {
  return <>{!(photoId && body === '📷') && <Linkified text={body} />}{photoId && <Photo supabase={game.supabase} invite={game.invite} id={photoId} lang={lang} />}</>;
}

function Thread({ title, help, list, other, c, lang, onSend, game }) {
  return <section className="wishlist-card"><h2>{title}</h2><p className="helper">{help}</p>
    <div className="thread">{list.length === 0 && <p className="helper">{c.empty}</p>}{list.map((m) => <div key={m.id} className={`bubble ${m.mine ? 'mine' : ''}`}><small>{m.mine ? c.you : other} · {time(m.at, lang)}</small><Content body={m.body} photoId={game.photos.messages[m.id]} game={game} lang={lang} /></div>)}</div>
    <Composer placeholder={c.write} label={c.send} onSend={onSend} lang={lang} />
  </section>;
}

export function Extras({ tab, game, lang, recipientName }) {
  const c = extrasCopy[lang] || extrasCopy.es;
  const { extras, failed, load, run } = game;
  const [anonymous, setAnonymous] = useState(false);
  const send = (target, body, photo) => {
    if (photo) return run('send_photo', { p_target: target, p_body: body, p_anonymous: anonymous, p_photo: photo });
    if (target === 'board') return run('add_post', { p_body: body, p_anonymous: anonymous });
    return run('send_message', { p_thread: target, p_body: body });
  };
  const refresh = <button type="button" className="copy-button refresh" onClick={load}><RefreshCw size={13} />{c.refresh}</button>;
  const problem = failed && <div className="notice error" role="alert">{c.error}</div>;
  if (!extras) return <>{problem || <p className="helper">{c.loading}</p>}{refresh}</>;

  if (tab === 'messages') {
    if (!extras.drawn) return <div className="waiting-card"><p>{c.wait}</p></div>;
    return <>{problem}{refresh}
      <Thread title={recipientName ? `${c.toRecipient}: ${recipientName}` : c.toRecipient} help={c.toRecipientHelp} list={extras.to_recipient} other={c.them} c={c} lang={lang} game={game} onSend={(body, photo) => send('recipient', body, photo)} />
      <Thread title={c.fromSanta} help={c.fromSantaHelp} list={extras.from_santa} other={c.santa} c={c} lang={lang} game={game} onSend={(body, photo) => send('santa', body, photo)} />
    </>;
  }
  if (tab === 'board') {
    return <>{problem}{refresh}<section className="wishlist-card"><h2>{c.board}</h2><p className="helper">{c.boardHelp}</p>
      <Composer placeholder={c.boardWrite} label={c.publish} lang={lang} onSend={(body, photo) => send('board', body, photo)}><label className="check"><input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />{c.anonymous}</label></Composer>
      <div className="thread">{extras.board.length === 0 && <p className="helper">{c.empty}</p>}{extras.board.map((p) => <div key={p.id} className={`bubble ${p.mine ? 'mine' : ''}`}><small>{p.author || c.anon}{p.mine ? ` (${c.you})` : ''} · {time(p.at, lang)}</small><Content body={p.body} photoId={game.photos.posts[p.id]} game={game} lang={lang} />{p.mine && <button type="button" className="bubble-delete" aria-label={c.remove} title={c.remove} onClick={() => window.confirm(c.confirmRemove) && run('delete_post', { p_post: p.id })}><Trash2 size={13} /></button>}</div>)}</div>
    </section></>;
  }
  const mine = extras.challenge;
  if (!mine) return <div className="waiting-card"><p>{c.wait}</p></div>;
  return <>{problem}<section className={`challenge-card ${mine.done ? 'done' : ''}`}><span className="challenge-emoji" aria-hidden="true">{mine.done ? '🏆' : '🎯'}</span><p className="helper">{c.challengeHelp}</p><h2>{(challenges[lang] || challenges.es)[mine.n]}</h2>
    <button type="button" className="button primary full" onClick={() => run('update_challenge', { p_action: mine.done ? 'undo' : 'done' })}>{mine.done ? c.undo : c.done}</button>
    {!mine.done && !mine.swapped && <button type="button" className="text-button" onClick={() => run('update_challenge', { p_action: 'swap' })}>{c.swap}</button>}
    <p className="helper">{c.score.replace('{a}', extras.challenges_done).replace('{b}', extras.players)}</p></section>{refresh}</>;
}
