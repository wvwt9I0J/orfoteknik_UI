import { Instagram, Mail, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useData } from '../data';
import { SmartLink } from './SmartLink';

export function Footer() {
  const { home } = useData();
  if (!home) return null;
  const visibleMenus = home.footerMenus.filter((menu) => menu.title && menu.links.length > 0);

  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <Link to="/" className="footer-name">{home.name}</Link>
          <p className="footer-tagline">{home.tagline}</p>
          <p className="footer-company">
            Orfo Teknik Bilişim Sanayi ve Ticaret Limited Şirketi · 2004’ten beri Ankara merkez ve Adana şube ile yetkili fotoğraf ekipmanları.
          </p>
          <div className="footer-contact">
            {home.contact.address && (
              <span>
                <MapPin size={16} strokeWidth={1.5} />
                <span>{home.contact.address.replace(/^Adres:\s*/i, '')}</span>
              </span>
            )}
            <a href={home.contact.phoneHref}>
              <Phone size={16} strokeWidth={1.5} />
              <span>{home.contact.phoneDisplay}</span>
            </a>
            {home.contact.email && (
              <a href={`mailto:${home.contact.email}`}>
                <Mail size={16} strokeWidth={1.5} />
                <span>{home.contact.email}</span>
              </a>
            )}
            <a href={home.contact.instagram} target="_blank" rel="noreferrer">
              <Instagram size={16} strokeWidth={1.5} />
              <span>@orfoteknik</span>
            </a>
          </div>
        </div>

        <div className="footer-menus">
          {visibleMenus.map((menu) => (
            <div key={menu.title} className="footer-menu">
              <h3>{menu.title.charAt(0) + menu.title.slice(1).toLocaleLowerCase('tr')}</h3>
              {menu.links.map((link) => (
                <SmartLink key={`${link.title}-${link.href}`} href={link.href}>
                  {link.title}
                </SmartLink>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="footer-bottom">
        <span>Orfo Teknik Bilişim San. ve Tic. Ltd. Şti. · Mersis: 0645025655800017</span>
        <div className="footer-bottom-links">
          <Link to="/markalar">Markalar</Link>
          <Link to="/iletisim">İletişim</Link>
          <a href={home.sourceUrl} target="_blank" rel="noreferrer">Orijinal site (orfoteknik.com)</a>
        </div>
      </div>
    </footer>
  );
}