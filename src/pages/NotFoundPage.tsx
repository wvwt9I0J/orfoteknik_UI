import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="page-state">
      <h1>Sayfa bulunamadı</h1>
      <p>Aradığınız sayfa bu katalogda yok.</p>
      <Link className="button" to="/">Anasayfaya dön</Link>
    </div>
  );
}
