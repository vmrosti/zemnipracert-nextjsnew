'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowUpRight, Menu, Phone, X } from 'lucide-react';
import { nav, site, telHref } from '@/content/site';
import { FacebookIcon, InstagramIcon, LogoMark } from './Icons';

export default function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(pathname);

  // Zavření menu po navigaci (bez efektu – stav se srovná při renderu).
  if (open && openedAt !== pathname) {
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    document.documentElement.classList.add('menu-open');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.documentElement.classList.remove('menu-open');
    };
  }, [open]);

  // kompaktnější lišta po odscrollování
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="site-header nb" data-scrolled={scrolled || undefined} data-open={open || undefined}>
      <div className="nb__bar">
        <Link href="/" className="nb__brand" aria-label={`${site.name} – úvodní stránka`}>
          <LogoMark size={52} className="nb__logo" />
          <span className="nb__brand-text">
            <span className="nb__name">
              Zemní práce <b>RT</b>
            </span>
            <span className="nb__sub">Velké Meziříčí · Vysočina</span>
          </span>
        </Link>

        <nav className="nb__nav" aria-label="Hlavní navigace">
          <ul>
            {nav.map((item, i) => (
              <li key={item.href}>
                <Link href={item.href} aria-current={isActive(item.href) ? 'page' : undefined}>
                  <span className="nb__idx" aria-hidden="true">
                    0{i + 1}
                  </span>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="nb__actions">
          <a className="nb__phone" href={telHref} aria-label={`Zavolat ${site.phoneDisplay}`}>
            <span className="nb__phone-ico">
              <Phone size={17} aria-hidden="true" />
            </span>
            <span className="nb__phone-text">
              <small>Zavolejte</small>
              {site.phoneDisplay}
            </span>
          </a>
          <Link className="nb__cta" href="/kontakt#poptavka">
            Poptávka
            <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
          <button
            type="button"
            className="nb__toggle"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => {
              setOpenedAt(pathname);
              setOpen((v) => !v);
            }}
          >
            {open ? <X size={24} aria-hidden="true" /> : <Menu size={24} aria-hidden="true" />}
            <span className="sr-only">{open ? 'Zavřít menu' : 'Otevřít menu'}</span>
          </button>
        </div>
      </div>

      <div id="mobile-menu" className="mobile-menu" data-open={open} inert={!open}>
        <nav aria-label="Mobilní navigace">
          <ul>
            {nav.map((item, i) => (
              <li key={item.href}>
                <Link href={item.href} aria-current={isActive(item.href) ? 'page' : undefined}>
                  <span className="mobile-menu__n">0{i + 1}</span> {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mobile-menu__foot">
          <a className="btn btn--primary" href={telHref}>
            <Phone size={18} aria-hidden="true" /> Zavolat {site.phoneDisplay}
          </a>
          <div className="social-row">
            <a href={site.social.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook Zemní práce RT">
              <FacebookIcon />
            </a>
            <a href={site.social.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram Zemní práce RT">
              <InstagramIcon />
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}
