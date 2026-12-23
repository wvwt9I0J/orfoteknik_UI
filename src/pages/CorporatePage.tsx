import { useEffect, useState } from 'react';
import { Building2, ExternalLink, Instagram, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { getStaticPage } from '../api';
import { useData } from '../data';
import type { StaticPageDetail } from '../types';
import { PageState } from '../components/PageState';

const POLICY_LINKS = [
  { slug: 'hakkimizda', to: '/hakkimizda', label: 'Hakkımızda' },
  { slug: 'kurumsal-satis', to: '/kurumsal-satis', label: 'Kurumsal Satış' },
  { slug: 'iletisim', to: '/iletisim', label: 'İletişim' },
  { slug: 'mesafeli-satis-sozlesmesi', to: '/sayfa/mesafeli-satis-sozlesmesi', label: 'Mesafeli Satış Sözleşmesi' },
  { slug: 'gizlilik-ve-guvenlik', to: '/sayfa/gizlilik-ve-guvenlik', label: 'Gizlilik ve Güvenlik' },
  { slug: 'iptal-ve-iade-sartlari', to: '/sayfa/iptal-ve-iade-sartlari', label: 'İptal ve İade Koşulları' },
  { slug: 'kisisel-veriler-politikasi', to: '/sayfa/kisisel-veriler-politikasi', label: 'Kişisel Veriler Politikası' },
];

export function CorporatePage({ fixedSlug }: { fixedSlug?: string }) {
  const params = useParams();
  const slug = fixedSlug || params.slug || 'hakkimizda';
  const { home } = useData();
  const [detail, setDetail] = useState<StaticPageDetail | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setDetail(null);
    setError('');
    getStaticPage(slug)
      .then((value) => { if (active) setDetail(value); })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : 'Sayfa yüklenemedi'); });
    return () => { active = false; };
  }, [slug]);

  if (error) return <PageState title="Sayfa bulunamadı" message={error} error />;
  if (!detail) return <PageState title="Orfo Teknik" message="Sayfa yükleniyor" />;

  const contactPairs: Array<{ label: string; value: string }> = [];
  if (slug === 'iletisim') {
    for (let i = 0; i < detail.blocks.length - 1; i += 2) {
      contactPairs.push({ label: detail.blocks[i].text, value: detail.blocks[i + 1].text });
    }
  }

  return (
    <div className="inner-shell">
      <div className="page-band">
        <div className="page-band-inner">
          <nav className="breadcrumbs-dark" aria-label="Sayfa yolu">
            <Link to="/">Anasayfa</Link>
            <span>/</span>
            <span className="crumb-current">{detail.title}</span>
          </nav>
          <div className="page-band-head">
            <div>
              <h1>{detail.title}</h1>
              <p>Orfo Teknik Bilişim Sanayi ve Ticaret Limited Şirketi · 2004’ten beri Ankara merkez, Adana şube.</p>
            </div>
          </div>
        </div>
      </div>

      <section className="section inner-page corporate-page">
        <div className="corporate-layout">
          <aside className="corporate-sidebar" aria-label="Kurumsal sayfalar">
            <span className="section-kicker">Kurumsal</span>
            <nav className="corporate-nav">
              {POLICY_LINKS.map((item) => (
                <Link key={item.slug} to={item.to} className={item.slug === slug ? 'active' : ''}>
                  {item.label}
                </Link>
              ))}
            </nav>
          </aside>

          <article className="corporate-article">
            {slug === 'iletisim' && home ? (
              <>
                <div className="contact-cards-grid">
                  <a href={home.contact.phoneHref} className="contact-info-card" data-af-target="card">
                    <Phone size={18} strokeWidth={1.6} />
                    <span>Müşteri Hizmetleri</span>
                    <strong>{home.contact.phoneDisplay}</strong>
                  </a>
                  <a href={home.contact.whatsappHref} target="_blank" rel="noreferrer" className="contact-info-card" data-af-target="card">
                    <MessageCircle size={18} strokeWidth={1.6} />
                    <span>WhatsApp Sipariş</span>
                    <strong>{home.contact.whatsappDisplay}</strong>
                  </a>
                  {home.contact.email && (
                    <a href={`mailto:${home.contact.email}`} className="contact-info-card" data-af-target="card">
                      <Mail size={18} strokeWidth={1.6} />
                      <span>E-posta & Resmi Teklif</span>
                      <strong>{home.contact.email}</strong>
                    </a>
                  )}
                  <a href={home.contact.instagram} target="_blank" rel="noreferrer" className="contact-info-card" data-af-target="card">
                    <Instagram size={18} strokeWidth={1.6} />
                    <span>Instagram</span>
                    <strong>@orfoteknik</strong>
                  </a>
                </div>

                <div className="contact-address-band">
                  <MapPin size={18} strokeWidth={1.6} />
                  <div>
                    <strong>Ankara Merkez Mağaza</strong>
                    <p>Özveren Caddesi No:5/B, Çankaya / Ankara · Adana şubemizle İç Anadolu ve Akdeniz bölgelerinde hizmet.</p>
                  </div>
                </div>

                {contactPairs.length > 0 && (
                  <div className="product-specifications">
                    <h2>Resmi şirket bilgileri</h2>
                    <table>
                      <tbody>
                        {contactPairs.map((row) => (
                          <tr key={row.label}>
                            <th>{row.label}</th>
                            <td>{row.value}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            ) : (
              <div className="corporate-prose">
                {detail.blocks.map((block, idx) =>
                  block.tag === 'h2' || block.tag === 'h3' ? (
                    <h2 key={idx}>{block.text}</h2>
                  ) : (
                    <p key={idx}>{block.text}</p>
                  ),
                )}

                {slug === 'kurumsal-satis' && home?.contact.email && (
                  <div className="corporate-cta-box">
                    <Building2 size={20} strokeWidth={1.6} />
                    <div>
                      <strong>Resmi teklif talebi</strong>
                      <p>Kamu kurumları ve kurumsal firmalar için yetkili satıcı fiyat teklifi almak üzere doğrudan e-posta veya WhatsApp üzerinden ulaşabilirsiniz.</p>
                    </div>
                    <a href={`mailto:${home.contact.email}?subject=Kurumsal%20Sat%C4%B1%C5%9F%20Teklif%20Talebi`} className="button button-primary" data-af-target="control">
                      Teklif iste
                    </a>
                  </div>
                )}
              </div>
            )}

            <a className="source-link detail-source-link" href={detail.sourceUrl} target="_blank" rel="noreferrer">
              <span>Orijinal sayfa (orfoteknik.com)</span>
              <ExternalLink size={13} strokeWidth={1.6} />
            </a>
          </article>
        </div>
      </section>
    </div>
  );
}