import { useEffect, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { AutofocusCursor } from './AutofocusCursor';
import { Footer } from './Footer';
import { Header } from './Header';

export function Layout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  return (
    <>
      <AutofocusCursor />
      <Header />
      <main>{children}</main>
      <Footer />
    </>
  );
}