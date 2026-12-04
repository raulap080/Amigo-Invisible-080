import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { ArrowRight, Check, ChevronDown, Gift, Globe2, Heart, LogOut, Mail, Plus, RefreshCw, ShieldCheck, Sparkles, Users, X } from 'lucide-react';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

const copy = {
  es: { tagline: 'La magia de regalar empieza aquí', admin: 'Organiza tu sorteo', participant: 'Tu sobre te espera', name: 'Nombre del sorteo', budget: 'Presupuesto por regalo (€)', date: 'Día de apertura', people: 'Participantes', peopleHint: 'Añade un nombre por línea', create: 'Crear sorteo', draw: 'Hacer el sorteo', drawing: 'Sorteando…', email: 'Tu correo electrónico', password: 'Contraseña', login: 'Entrar como administrador', signup: 'Crear cuenta', logout: 'Salir', add: 'Añadir participantes', links: 'Enlaces privados', copy: 'Copiar', copied: '¡Copiado!', reveal: 'Abrir mi sobre', waiting: 'El administrador aún no ha realizado el sorteo.', assigned: 'Te ha tocado regalar a', budgetLabel: 'Presupuesto', dateLabel: 'Apertura de regalos', wish: 'Ideas de regalo', wishHint: '¿Qué te haría ilusión recibir?', save: 'Guardar pista', saved: 'Pista guardada', noConfig: 'Conecta Supabase para empezar', setup: 'Añade la URL y la clave pública de Supabase en un archivo .env (consulta README).', configError: 'No se pudo conectar con Supabase. Comprueba la configuración.', authError: 'No se pudo iniciar sesión. Revisa tus datos.', gameError: 'No se pudo crear el sorteo.', drawError: 'No se pudo realizar el sorteo. Comprueba participantes y restricciones.', participantError: 'Este enlace no es válido o ha caducado.', title: '¡Hola!', loginHelp: 'Usa tu cuenta de organizador para crear y gestionar el sorteo.', empty: 'Aún no tienes sorteos. Crea el primero y comparte los enlaces con tu familia.', inviteHelp: 'Copia cada enlace y envíalo a esa persona por WhatsApp o SMS. Guárdalos: por seguridad, el enlace secreto no se muestra después.', language: 'Idioma', home: 'Inicio', socialSoon: 'El tablón de mensajes y las pistas públicas llegarán en la siguiente versión.', constraints: 'Las restricciones entre parejas se pueden configurar en Supabase antes de sortear.' },
  ca: { tagline: 'La màgia de regalar comença aquí', admin: 'Organitza el sorteig', participant: 'El teu sobre t’espera', name: 'Nom del sorteig', budget: 'Pressupost per regal (€)', date: 'Dia d’obertura', people: 'Participants', peopleHint: 'Afegeix un nom per línia', create: 'Crear sorteig', draw: 'Fer el sorteig', drawing: 'Sortejant…', email: 'Correu electrònic', password: 'Contrasenya', login: 'Entra com a administrador', signup: 'Crear compte', logout: 'Surt', add: 'Afegeix participants', links: 'Enllaços privats', copy: 'Copia', copied: 'Copiat!', reveal: 'Obre el meu sobre', waiting: 'L’administrador encara no ha fet el sorteig.', assigned: 'T’ha tocat regalar a', budgetLabel: 'Pressupost', dateLabel: 'Obertura dels regals', wish: 'Idees de regal', wishHint: 'Què et faria il·lusió rebre?', save: 'Desa la pista', saved: 'Pista desada', noConfig: 'Connecta Supabase per començar', setup: 'Afegeix la URL i la clau pública de Supabase a un fitxer .env (consulta README).', configError: 'No s’ha pogut connectar amb Supabase. Comprova la configuració.', authError: 'No s’ha pogut iniciar la sessió. Revisa les dades.', gameError: 'No s’ha pogut crear el sorteig.', drawError: 'No s’ha pogut fer el sorteig. Comprova participants i restriccions.', participantError: 'Aquest enllaç no és vàlid o ha caducat.', title: 'Hola!', loginHelp: 'Fes servir el teu compte d’organitzador per crear i gestionar el sorteig.', empty: 'Encara no tens cap sorteig. Crea’n un i comparteix els enllaços amb la família.', inviteHelp: 'Copia cada enllaç i envia’l a aquella persona per WhatsApp o SMS. Desa’ls: per seguretat, l’enllaç secret no es mostrarà després.', language: 'Idioma', home: 'Inici', socialSoon: 'El tauler de missatges i les pistes públiques arribaran en la propera versió.', constraints: 'Les restriccions entre parelles es poden configurar a Supabase abans de fer el sorteig.' },
  en: { tagline: 'The joy of giving starts here', admin: 'Set up your draw', participant: 'Your envelope is waiting', name: 'Draw name', budget: 'Gift budget (€)', date: 'Gift opening day', people: 'Participants', peopleHint: 'Add one name per line', create: 'Create draw', draw: 'Make the draw', drawing: 'Drawing…', email: 'Email address', password: 'Password', login: 'Sign in as organizer', signup: 'Create account', logout: 'Sign out', add: 'Add participants', links: 'Private links', copy: 'Copy', copied: 'Copied!', reveal: 'Open my envelope', waiting: 'The organizer has not made the draw yet.', assigned: 'Your gift is for', budgetLabel: 'Budget', dateLabel: 'Gift opening', wish: 'Gift ideas', wishHint: 'What would you love to receive?', save: 'Save hint', saved: 'Hint saved', noConfig: 'Connect Supabase to get started', setup: 'Add your Supabase URL and public key to a .env file (see README).', configError: 'Could not connect to Supabase. Check your configuration.', authError: 'Could not sign in. Check your details.', gameError: 'Could not create the draw.', drawError: 'Could not make the draw. Check participants and restrictions.', participantError: 'This link is invalid or has expired.', title: 'Hello!', loginHelp: 'Use your organizer account to create and manage the draw.', empty: 'No draws yet. Create one and share the links with your family.', inviteHelp: 'Copy each link and send it to that person via WhatsApp or SMS. Save them: for security, secret links are not shown again.', language: 'Language', home: 'Home', socialSoon: 'The message board and public hints are coming in a later version.', constraints: 'Pair restrictions can be configured in Supabase before making the draw.' },
};

function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
async function hashToken(token) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export default function App() {
  const [language, setLanguage] = useState(localStorage.getItem('ai080-language') || 'es');
  const t = copy[language];
  const inviteToken = useMemo(() => new URLSearchParams(window.location.search).get('invite'), []);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [error, setError] = useState('');
  const [signup, setSignup] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [games, setGames] = useState([]);
  const [name, setName] = useState('');
  const [budget, setBudget] = useState('30');
  const [date, setDate] = useState('');
  const [participantNames, setParticipantNames] = useState('');
  const [busy, setBusy] = useState(false);
  const [inviteView, setInviteView] = useState(null);
  const [wishlist, setWishlist] = useState('');
  const [links, setLinks] = useState([]);
  const [copied, setCopied] = useState('');

  useEffect(() => {
    localStorage.setItem('ai080-language', language);
  }, [language]);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false); });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => listener.subscription.unsubscribe();
  }, []);

  async function loadGames() {
    if (!session?.user) return;
    const { data, error: resultError } = await supabase.from('games').select('id,name,budget,reveal_date,status,created_at,participants(id,name,phone,wishlist)').order('created_at', { ascending: false });
    if (resultError) setError(t.configError); else setGames(data || []);
  }
  useEffect(() => { loadGames(); }, [session?.user?.id]);

  useEffect(() => {
    if (!supabase || !inviteToken) return;
    (async () => {
      const { data, error: rpcError } = await supabase.rpc('open_invite', { p_token: inviteToken });
      if (rpcError || !data?.participant) setError(t.participantError);
      else { setInviteView(data); setWishlist(data.participant.wishlist || ''); }
    })();
  }, [inviteToken, language]);

  async function authenticate(event) {
    event.preventDefault(); setBusy(true); setError('');
    const result = signup
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (result.error) setError(t.authError);
    else if (signup && !result.data.session) setError(language === 'es' ? 'Revisa tu correo para confirmar la cuenta y luego inicia sesión.' : language === 'ca' ? 'Revisa el correu per confirmar el compte i després inicia sessió.' : 'Check your email to confirm your account, then sign in.');
  }

  async function createGame(event) {
    event.preventDefault(); setBusy(true); setError(''); setLinks([]);
    const names = participantNames.split('\n').map((item) => item.trim()).filter(Boolean);
    if (names.length < 2) { setError(t.drawError); setBusy(false); return; }
    const { data: game, error: gameError } = await supabase.from('games').insert({ owner_id: session.user.id, name: name.trim(), budget: Number(budget), reveal_date: date || null }).select().single();
    if (gameError) { setError(t.gameError); setBusy(false); return; }
    const participants = names.map((participantName) => ({ game_id: game.id, name: participantName }));
    const { data: inserted, error: peopleError } = await supabase.from('participants').insert(participants).select('id,name');
    if (peopleError) { setError(t.gameError); setBusy(false); return; }
    const origin = window.location.origin + window.location.pathname;
    const generated = [];
    for (const participant of inserted) {
      const token = randomToken();
      const { error: updateError } = await supabase.from('participants').update({ token_hash: await hashToken(token) }).eq('id', participant.id);
      if (updateError) { setError(t.gameError); setBusy(false); return; }
      generated.push({ id: participant.id, name: participant.name, url: `${origin}?invite=${token}` });
    }
    setLinks(generated);
    setName(''); setParticipantNames(''); setBusy(false); await loadGames();
  }

  async function makeDraw(gameId) {
    setBusy(true); setError('');
    const { error: resultError } = await supabase.rpc('draw_game', { p_game_id: gameId });
    setBusy(false);
    if (resultError) setError(t.drawError); else await loadGames();
  }

  async function saveWishlist() {
    const { error: saveError } = await supabase.rpc('save_wishlist', { p_token: inviteToken, p_wishlist: wishlist });
    if (saveError) setError(t.participantError);
    else setCopied('wishlist');
  }

  async function copyLink(link) {
    await navigator.clipboard.writeText(link.url);
    setCopied(link.id); window.setTimeout(() => setCopied(''), 1800);
  }

  if (!supabase) return <main className="setup-screen"><div className="setup-card"><div className="brand-mark"><Gift size={28} /></div><p className="eyebrow">AMIGO INVISIBLE 080</p><h1>{t.noConfig}</h1><p>{t.setup}</p><CodeHint /></div><LanguageSelect language={language} setLanguage={setLanguage} t={t} /></main>;
  if (loading) return <main className="loading-screen"><div className="brand-mark"><Gift /></div><p>Amigo Invisible 080</p></main>;

  return <div className="app-shell">
    <header className="topbar"><a className="brand" href="/" aria-label="Amigo Invisible 080"><span className="brand-mark small"><Gift size={19} /></span><span>amigo invisible <b>080</b></span></a><div className="top-actions"><LanguageSelect language={language} setLanguage={setLanguage} t={t} />{session && <button className="icon-button" onClick={() => supabase.auth.signOut()} title={t.logout}><LogOut size={18}/></button>}</div></header>
    {inviteToken ? <main className="participant-page">
      <div className="hero-art"><span className="spark spark-one">✦</span><span className="spark spark-two">✧</span><div className="envelope"><div className="envelope-flap"/><Gift size={54} strokeWidth={1.4}/></div></div>
      <p className="eyebrow">AMIGO INVISIBLE 080</p><h1>{inviteView ? `${t.title} ${inviteView.participant.name}` : t.participant}</h1>
      {error && <div className="notice error">{error}</div>}
      {inviteView && <>
        <p className="lead">{inviteView.game.name}</p>
        <div className="details-row"><span>{t.budgetLabel}: <b>€{inviteView.game.budget}</b></span>{inviteView.game.reveal_date && <span>{t.dateLabel}: <b>{new Date(`${inviteView.game.reveal_date}T12:00:00`).toLocaleDateString(language)}</b></span>}</div>
        {inviteView.participant.recipient ? <div className="reveal-card"><p className="eyebrow">{t.assigned}</p><div className="recipient-name">{inviteView.participant.recipient}</div><span className="confetti">✦　✧　✦</span></div> : <div className="waiting-card"><ShieldCheck size={23}/><p>{t.waiting}</p></div>}
        <section className="wishlist-card"><label htmlFor="wishlist">{t.wish}</label><textarea id="wishlist" value={wishlist} onChange={(e) => setWishlist(e.target.value)} placeholder={t.wishHint} maxLength={500}/><button className="button secondary full" onClick={saveWishlist}>{copied === 'wishlist' ? <Check size={17}/> : <Heart size={17}/>} {copied === 'wishlist' ? t.saved : t.save}</button></section>
        <p className="social-note"><Sparkles size={16}/> {t.socialSoon}</p>
      </>}
    </main> : <main className="admin-page">
      <section className="admin-intro"><div className="intro-icon"><Sparkles size={23}/></div><p className="eyebrow">AMIGO INVISIBLE 080</p><h1>{t.admin}<span className="period">.</span></h1><p className="lead">{t.tagline}</p></section>
      {!session ? <section className="panel auth-panel"><h2>{signup ? t.signup : t.login}</h2><p>{t.loginHelp}</p><form onSubmit={authenticate} className="form-stack"><label>{t.email}<input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)}/></label><label>{t.password}<input type="password" autoComplete={signup ? 'new-password' : 'current-password'} minLength="8" required value={password} onChange={(e) => setPassword(e.target.value)}/></label><button className="button primary full" disabled={busy}>{busy ? '…' : signup ? t.signup : t.login}<ArrowRight size={17}/></button></form><button className="text-button" onClick={() => setSignup(!signup)}>{signup ? t.login : t.signup}</button></section> : <>
        {error && <div className="notice error">{error}</div>}
        <div className="admin-grid"><section className="panel create-panel"><div className="panel-heading"><div className="panel-icon"><Plus size={19}/></div><div><h2>{t.create}</h2><p>{language === 'es' ? 'Prepara el plan perfecto para tu familia.' : language === 'ca' ? 'Prepara el pla perfecte per a la família.' : 'Set up the perfect plan for your family.'}</p></div></div><form onSubmit={createGame} className="form-stack"><label>{t.name}<input required maxLength="80" value={name} onChange={(e) => setName(e.target.value)} placeholder="Navidad en familia"/></label><div className="two-fields"><label>{t.budget}<input type="number" min="1" max="10000" step="1" required value={budget} onChange={(e) => setBudget(e.target.value)}/></label><label>{t.date}<input type="date" value={date} onChange={(e) => setDate(e.target.value)}/></label></div><label>{t.people}<textarea required rows="5" value={participantNames} onChange={(e) => setParticipantNames(e.target.value)} placeholder={`${t.peopleHint}\nAna\nLuis\nMarta`} /></label><p className="helper">{t.constraints}</p><button className="button primary full" disabled={busy}>{busy ? '…' : t.create}<ArrowRight size={17}/></button></form></section>
        <section className="games-section"><div className="section-heading"><h2>{t.home}</h2><span className="count-pill">{games.length}</span></div>{games.length === 0 ? <div className="empty-card"><Users size={26}/><p>{t.empty}</p></div> : games.map((game) => <article className="game-card" key={game.id}><div className="game-top"><div><h3>{game.name}</h3><span className="game-meta">{game.participants?.length || 0} {t.people.toLowerCase()} · €{game.budget}</span></div><span className={`status ${game.status}`}>{game.status === 'drawn' ? '✓ ' + t.reveal : '● ' + (language === 'es' ? 'Pendiente' : language === 'ca' ? 'Pendent' : 'Pending')}</span></div>{game.status !== 'drawn' && <button className="button secondary full draw-button" disabled={busy} onClick={() => makeDraw(game.id)}><RefreshCw size={16}/>{busy ? t.drawing : t.draw}</button>}{game.participants?.length > 0 && <div className="participant-list">{game.participants.map((p) => <div key={p.id}><span>{p.name}</span>{p.wishlist && <span className="wish-preview">♥ {p.wishlist}</span>}</div>)}</div>}</article>)}</section></div>
        {links.length > 0 && <section className="panel links-panel"><div className="panel-heading"><div className="panel-icon"><Mail size={18}/></div><div><h2>{t.links}</h2><p>{t.inviteHelp}</p></div></div><div className="link-list">{links.map((link) => <div className="link-row" key={link.id}><div><b>{link.name}</b><span>{link.url}</span></div><button className="copy-button" onClick={() => copyLink(link)}>{copied === link.id ? <Check size={16}/> : <Mail size={16}/>} {copied === link.id ? t.copied : t.copy}</button></div>)}</div></section>}
      </>}
    </main>}
    <footer><span>© 2026 Amigo Invisible 080</span><span><ShieldCheck size={14}/> {language === 'es' ? 'Tus asignaciones son privadas' : language === 'ca' ? 'Les assignacions són privades' : 'Your assignments are private'}</span></footer>
  </div>;
}

function LanguageSelect({ language, setLanguage, t }) {
  return <label className="language-select" aria-label={t.language}><Globe2 size={16}/><select value={language} onChange={(e) => setLanguage(e.target.value)}><option value="es">ES</option><option value="ca">CA</option><option value="en">EN</option></select><ChevronDown size={13}/></label>;
}
function CodeHint() { return <code>VITE_SUPABASE_URL<br/>VITE_SUPABASE_ANON_KEY</code>; }
