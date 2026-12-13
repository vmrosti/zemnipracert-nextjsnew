'use client';

import Link from 'next/link';
import { useActionState, useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, LoaderCircle, Send, X } from 'lucide-react';
import { sendInquiry, type Field, type InquiryState } from '@/app/actions';
import { services } from '@/content/services';
import { site, telHref } from '@/content/site';

const initial: InquiryState = { status: 'idle' };

export default function ContactForm({ defaultService = '' }: { defaultService?: string }) {
  const [state, action, pending] = useActionState(sendInquiry, initial);
  const [startedAt, setStartedAt] = useState('');
  const statusRef = useRef<HTMLDivElement>(null);

  useEffect(() => setStartedAt(String(Date.now())), []);
  useEffect(() => {
    if (state.status !== 'idle') statusRef.current?.focus();
  }, [state]);

  if (state.status === 'success') {
    return (
      <div className="form-done" ref={statusRef} tabIndex={-1} role="status">
        <CheckCircle2 size={36} aria-hidden="true" />
        <h3 className="h3">Poptávku jsme přijali</h3>
        <p>
          Ozveme se vám co nejdřív, obvykle během pracovního dne. Pokud to spěchá, zavolejte na{' '}
          <a href={telHref}>{site.phoneDisplay}</a>.
        </p>
      </div>
    );
  }

  const err = (f: Field) => state.errors?.[f];
  const val = (f: Field, fallback = '') => state.values?.[f] ?? fallback;
  const fieldProps = (f: Field) => ({
    id: `f-${f}`,
    name: f,
    'aria-invalid': err(f) ? true : undefined,
    'aria-describedby': err(f) ? `e-${f}` : undefined,
  });

  return (
    <form className="inquiry" action={action}>
      {state.status === 'error' && state.message && (
        <div className="form-alert" role="alert" ref={statusRef} tabIndex={-1}>
          {state.message}
        </div>
      )}

      <div className="field-row">
        <div className="field">
          <label htmlFor="f-name">Jméno a příjmení</label>
          <input {...fieldProps('name')} autoComplete="name" required minLength={2} maxLength={80} defaultValue={val('name')} />
          <FieldError f="name" msg={err('name')} />
        </div>
        <div className="field">
          <label htmlFor="f-phone">Telefon</label>
          <input {...fieldProps('phone')} type="tel" inputMode="tel" autoComplete="tel" maxLength={30} placeholder="Číslo, na kterém vás zastihneme" defaultValue={val('phone')} />
          <FieldError f="phone" msg={err('phone')} />
        </div>
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="f-email">
            E-mail <span className="field__opt">(nebo telefon)</span>
          </label>
          <input {...fieldProps('email')} type="email" autoComplete="email" maxLength={120} placeholder="jmeno@email.cz" defaultValue={val('email')} />
          <FieldError f="email" msg={err('email')} />
        </div>
        <div className="field">
          <label htmlFor="f-service">Co potřebujete</label>
          <select {...fieldProps('service')} defaultValue={val('service', defaultService)}>
            <option value="">Vyberte službu</option>
            {services.map((s) => (
              <option key={s.slug} value={s.title}>
                {s.title}
              </option>
            ))}
            <option value="Jiné">Něco jiného</option>
          </select>
        </div>
      </div>

      <div className="field">
        <label htmlFor="f-place">Místo stavby</label>
        <input {...fieldProps('place')} autoComplete="address-level2" maxLength={120} placeholder="Obec, případně ulice" defaultValue={val('place')} />
      </div>

      <div className="field">
        <label htmlFor="f-message">Popis práce</label>
        <textarea
          {...fieldProps('message')}
          rows={5}
          required
          minLength={10}
          maxLength={3000}
          placeholder="Co se má kopat nebo upravit, přibližné rozměry, přístup na pozemek a termín."
          defaultValue={val('message')}
        />
        <FieldError f="message" msg={err('message')} />
      </div>

      <PhotoPicker error={err('photos')} resetKey={state} />

      {/* Antispam: pole pro roboty (skryté) + čas otevření formuláře. */}
      <div className="hp" aria-hidden="true">
        <label htmlFor="f-website">Nevyplňujte</label>
        <input id="f-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <input type="hidden" name="t" value={startedAt} />

      <div className="field field--check">
        <input {...fieldProps('consent')} type="checkbox" required defaultChecked={val('consent') === 'on'} />
        <label htmlFor="f-consent">
          Souhlasím se zpracováním údajů za účelem vyřízení poptávky (
          <Link href="/ochrana-osobnich-udaju">podrobnosti</Link>).
        </label>
        <FieldError f="consent" msg={err('consent')} />
      </div>

      <button className="btn btn--primary btn--block" type="submit" disabled={pending}>
        {pending ? (
          <>
            <LoaderCircle className="spin" size={19} aria-hidden="true" /> Odesílám…
          </>
        ) : (
          <>
            <Send size={18} aria-hidden="true" /> Odeslat poptávku
          </>
        )}
      </button>
    </form>
  );
}

function FieldError({ f, msg }: { f: Field; msg?: string }) {
  return msg ? (
    <span className="field__error" id={`e-${f}`}>
      {msg}
    </span>
  ) : null;
}

/* ---------- Fotky místa ---------- */
const MAX_PHOTOS = 3;
const MAX_SIDE = 1600;
const MAX_RAW = 3 * 1024 * 1024;

/** Zmenší fotku na JPEG (max. 1600 px). Když ji prohlížeč neumí načíst (např. HEIC), vrátí originál. */
async function shrink(file: File, i: number): Promise<File> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    const cv = document.createElement('canvas');
    cv.width = Math.round(bmp.width * k);
    cv.height = Math.round(bmp.height * k);
    cv.getContext('2d')!.drawImage(bmp, 0, 0, cv.width, cv.height);
    bmp.close();
    const blob = await new Promise<Blob | null>((res) => cv.toBlob(res, 'image/jpeg', 0.8));
    if (blob && blob.size < file.size) return new File([blob], `misto-${i + 1}.jpg`, { type: 'image/jpeg' });
  } catch {
    /* necháme originál */
  }
  return file;
}

function PhotoPicker({ error, resetKey }: { error?: string; resetKey: unknown }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<{ file: File; url: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  // Po odeslání React formulář vyprázdní – srovnáme náhledy.
  useEffect(() => {
    setItems((prev) => {
      prev.forEach((p) => URL.revokeObjectURL(p.url));
      return [];
    });
  }, [resetKey]);

  const sync = (next: { file: File; url: string }[]) => {
    const dt = new DataTransfer();
    next.forEach((p) => dt.items.add(p.file));
    if (inputRef.current) inputRef.current.files = dt.files;
    setItems(next);
  };

  const onPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []).filter((f) => f.type.startsWith('image/') || /\.hei[cf]$/i.test(f.name));
    setMsg('');
    const room = MAX_PHOTOS - items.length;
    if (picked.length > room) setMsg(`Přiložit jde nejvýš ${MAX_PHOTOS} fotky.`);
    setBusy(true);
    const added: { file: File; url: string }[] = [];
    for (const [i, f] of picked.slice(0, Math.max(room, 0)).entries()) {
      const small = await shrink(f, items.length + i);
      if (small.size > MAX_RAW) {
        setMsg('Některá fotka je moc velká – zkuste ji vyfotit znovu nebo poslat menší.');
        continue;
      }
      added.push({ file: small, url: URL.createObjectURL(small) });
    }
    setBusy(false);
    sync([...items, ...added]);
  };

  const remove = (i: number) => {
    URL.revokeObjectURL(items[i].url);
    sync(items.filter((_, j) => j !== i));
  };

  return (
    <div className="field photos">
      <span className="photos__label" id="f-photos-l">
        Fotky místa <span className="field__opt">(nepovinné, max. 3)</span>
      </span>
      <div className="photos__row">
        {items.map((p, i) => (
          <figure key={p.url} className="photos__thumb">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt={`Fotka místa ${i + 1}`} />
            <button type="button" onClick={() => remove(i)} aria-label={`Odebrat fotku ${i + 1}`}>
              <X size={14} aria-hidden="true" />
            </button>
          </figure>
        ))}
        {/* vstup zůstává vždy v DOM – drží vybrané soubory pro odeslání */}
        <label className="photos__add" data-busy={busy || undefined} hidden={items.length >= MAX_PHOTOS}>
            <input
              ref={inputRef}
              id="f-photos"
              name="photos"
              type="file"
              accept="image/*,.heic,.heif"
              multiple
              onChange={onPick}
              aria-labelledby="f-photos-l"
              aria-describedby="f-photos-h"
              aria-invalid={error ? true : undefined}
            />
            {busy ? <LoaderCircle className="spin" size={20} aria-hidden="true" /> : <Camera size={20} aria-hidden="true" />}
            <span>{busy ? 'Zpracovávám…' : items.length ? 'Přidat další' : 'Přidat fotky'}</span>
        </label>
      </div>
      <span className="photos__hint" id="f-photos-h">
        Vjezd, terén nebo místo výkopu – podle fotky lépe odhadneme cenu i bez výjezdu.
      </span>
      {(msg || error) && <span className="field__error">{msg || error}</span>}
    </div>
  );
}
