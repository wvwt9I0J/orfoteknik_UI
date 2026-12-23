import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getCatalog, getHome } from './api';
import type { Catalog, HomeData } from './types';

type DataValue = {
  home: HomeData | null;
  catalog: Catalog | null;
  error: string;
  retry: () => void;
};

type InitialData = { home: HomeData; catalog: Catalog };

const readInitialData = (): InitialData | null => {
  if (typeof window === 'undefined') return null;
  const value = (window as Window & { __ORFO_INITIAL_DATA__?: InitialData }).__ORFO_INITIAL_DATA__;
  return value?.home && value?.catalog ? value : null;
};

const initialData = readInitialData();
const DataContext = createContext<DataValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [home, setHome] = useState<HomeData | null>(initialData?.home || null);
  const [catalog, setCatalog] = useState<Catalog | null>(initialData?.catalog || null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setError('');
    if (initialData) {
      setHome(initialData.home);
      setCatalog(initialData.catalog);
      return () => { active = false; };
    }
    Promise.all([getHome(), getCatalog()])
      .then(([nextHome, nextCatalog]) => {
        if (!active) return;
        setHome(nextHome);
        setCatalog(nextCatalog);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Veriler alınamadı');
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  const value = useMemo<DataValue>(() => ({
    home,
    catalog,
    error,
    retry: () => setAttempt((value) => value + 1),
  }), [home, catalog, error]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export const useData = () => {
  const value = useContext(DataContext);
  if (!value) throw new Error('useData must be used inside DataProvider');
  return value;
};
