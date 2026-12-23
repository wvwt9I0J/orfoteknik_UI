import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { OrderListItem } from './types';
import { parseTryPrice } from './utils';

const STORAGE_KEY = 'orfo-order-list-v1';

type OrderListValue = {
  items: OrderListItem[];
  count: number;
  subtotal: number;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  addItem: (item: Omit<OrderListItem, 'quantity'>) => void;
  updateQuantity: (slug: string, delta: number) => void;
  removeItem: (slug: string) => void;
  clearList: () => void;
};

const OrderListContext = createContext<OrderListValue | null>(null);

const readStored = (): OrderListItem[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export function OrderListProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<OrderListItem[]>(readStored);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  const addItem = useCallback((item: Omit<OrderListItem, 'quantity'>) => {
    setItems((current) => {
      const existing = current.find((entry) => entry.slug === item.slug);
      if (existing) {
        return current.map((entry) =>
          entry.slug === item.slug ? { ...entry, quantity: entry.quantity + 1 } : entry,
        );
      }
      return [...current, { ...item, quantity: 1 }];
    });
    setDrawerOpen(true);
  }, []);

  const updateQuantity = useCallback((slug: string, delta: number) => {
    setItems((current) =>
      current
        .map((entry) => (entry.slug === slug ? { ...entry, quantity: entry.quantity + delta } : entry))
        .filter((entry) => entry.quantity > 0),
    );
  }, []);

  const removeItem = useCallback((slug: string) => {
    setItems((current) => current.filter((entry) => entry.slug !== slug));
  }, []);

  const clearList = useCallback(() => setItems([]), []);

  const count = useMemo(() => items.reduce((sum, item) => sum + item.quantity, 0), [items]);
  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + parseTryPrice(item.price) * item.quantity, 0),
    [items],
  );

  const value = useMemo<OrderListValue>(
    () => ({ items, count, subtotal, drawerOpen, setDrawerOpen, addItem, updateQuantity, removeItem, clearList }),
    [items, count, subtotal, drawerOpen, addItem, updateQuantity, removeItem, clearList],
  );

  return <OrderListContext.Provider value={value}>{children}</OrderListContext.Provider>;
}

export const useOrderList = () => {
  const value = useContext(OrderListContext);
  if (!value) throw new Error('useOrderList must be used inside OrderListProvider');
  return value;
};