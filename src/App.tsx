import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { DataProvider, useData } from './data';
import { OrderListProvider } from './orderList';
import { Layout } from './components/Layout';
import { PageState } from './components/PageState';
import { HomePage } from './pages/HomePage';

const CategoryPage = lazy(() => import('./pages/CategoryPage').then((m) => ({ default: m.CategoryPage })));
const ProductPage = lazy(() => import('./pages/ProductPage').then((m) => ({ default: m.ProductPage })));
const BrandsPage = lazy(() => import('./pages/BrandsPage').then((m) => ({ default: m.BrandsPage })));
const SearchPage = lazy(() => import('./pages/SearchPage').then((m) => ({ default: m.SearchPage })));
const CorporatePage = lazy(() => import('./pages/CorporatePage').then((m) => ({ default: m.CorporatePage })));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));

function AppContent() {
  const { home, catalog, error, retry } = useData();
  if (error) return <PageState title="Veriler alınamadı" message={error} error onRetry={retry} />;
  if (!home || !catalog) return <PageState title="Orfo Teknik" message="Veriler yükleniyor" />;
  return (
    <Layout>
      <Suspense fallback={<PageState title="Orfo Teknik" message="Sayfa yükleniyor" />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/kategori/:slug" element={<CategoryPage />} />
          <Route path="/urun/:slug" element={<ProductPage />} />
          <Route path="/markalar" element={<BrandsPage />} />
          <Route path="/arama" element={<SearchPage />} />
          <Route path="/hakkimizda" element={<CorporatePage fixedSlug="hakkimizda" />} />
          <Route path="/kurumsal-satis" element={<CorporatePage fixedSlug="kurumsal-satis" />} />
          <Route path="/iletisim" element={<CorporatePage fixedSlug="iletisim" />} />
          <Route path="/sayfa/:slug" element={<CorporatePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <DataProvider>
        <OrderListProvider>
          <AppContent />
        </OrderListProvider>
      </DataProvider>
    </BrowserRouter>
  );
}