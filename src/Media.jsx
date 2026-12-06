import { useEffect, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';

export const mediaCopy = {
  es: { add: 'Añadir foto', wishAdd: 'Añadir foto a tus ideas (máx. 3)', preparing: 'Preparando foto…', badPhoto: 'No se pudo usar esa foto.', discard: 'Quitar foto', confirmRemove: '¿Borrar esta foto?', loading: 'Cargando foto…', alt: 'Foto', close: 'Cerrar' },
  ca: { add: 'Afegeix una foto', wishAdd: 'Afegeix fotos a les teves idees (màx. 3)', preparing: 'Preparant la foto…', badPhoto: 'No s’ha pogut fer servir aquesta foto.', discard: 'Treu la foto', confirmRemove: 'Vols esborrar aquesta foto?', loading: 'Carregant la foto…', alt: 'Foto', close: 'Tanca' },
  en: { add: 'Add photo', wishAdd: 'Add photos to your ideas (max. 3)', preparing: 'Preparing photo…', badPhoto: 'That photo could not be used.', discard: 'Remove photo', confirmRemove: 'Delete this photo?', loading: 'Loading photo…', alt: 'Photo', close: 'Close' },
};

// Only http(s) and www. addresses become links.
export function Linkified({ text }) {
  return String(text || '').split(/((?:https?:\/\/|www\.)[^\s<>"]+)/gi).map((part, i) => {
    if (i % 2 === 0) return part;
    const url = part.replace(/[.,;:!?)\]]+$/, '');
    const href = /^www\./i.test(url) ? `https://${url}` : url;
    return <span key={i}><a className="text-link" href={href} target="_blank" rel="noopener noreferrer nofollow">{url}</a>{part.slice(url.length)}</span>;
  });
}

// Shrinks the picture in the browser. Re-encoding also drops metadata such as GPS location.
export async function compressPhoto(file) {
  const source = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = source;
    await image.decode();
    for (const [side, quality] of [[1200, 0.8], [1100, 0.65], [900, 0.6], [700, 0.55], [500, 0.5]]) {
      const scale = Math.min(1, side / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d');
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const result = canvas.toDataURL('image/jpeg', quality);
      if (result.length <= 390000) return result;
    }
    throw new Error('Photo too large');
  } finally {
    URL.revokeObjectURL(source);
  }
}

export function PhotoPicker({ label, lang, onPick, disabled }) {
  const c = mediaCopy[lang] || mediaCopy.es;
  const [state, setState] = useState('');
  async function change(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setState('busy');
    try {
      await onPick(await compressPhoto(file));
      setState('');
    } catch (err) {
      console.error('Could not prepare photo', err);
      setState('error');
    }
  }
  return <><label className="photo-picker"><ImagePlus size={16} />{state === 'busy' ? c.preparing : label || c.add}<input type="file" accept="image/*" onChange={change} disabled={disabled || state === 'busy'} /></label>{state === 'error' && <span className="photo-error" role="alert">{c.badPhoto}</span>}</>;
}

const cache = new Map();
export function Photo({ supabase, invite, id, lang, onRemove }) {
  const c = mediaCopy[lang] || mediaCopy.es;
  const [src, setSrc] = useState(() => cache.get(id));
  const [big, setBig] = useState(false);
  useEffect(() => {
    if (cache.has(id)) { setSrc(cache.get(id)); return undefined; }
    let active = true;
    supabase.rpc('get_photo', { p_token: invite, p_photo: id }).then(({ data, error }) => {
      if (error || !data) { console.error('Could not load photo', error); return; }
      cache.set(id, data);
      if (active) setSrc(data);
    });
    return () => { active = false; };
  }, [supabase, invite, id]);
  if (!src) return <span className="photo-loading">{c.loading}</span>;
  return <span className="photo">
    <button type="button" className="photo-thumb" onClick={() => setBig(true)}><img src={src} alt={c.alt} /></button>
    {onRemove && <button type="button" className="photo-remove" aria-label={c.discard} onClick={() => window.confirm(c.confirmRemove) && onRemove()}><X size={14} /></button>}
    {big && <button type="button" className="lightbox" aria-label={c.close} onClick={() => setBig(false)}><img src={src} alt={c.alt} /></button>}
  </span>;
}
