import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { CartProvider } from './contexts/CartContext';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AboutPage } from './pages/shop/AboutPage';
import { BagPage } from './pages/shop/BagPage';
import { CatalogPage } from './pages/shop/CatalogPage';
import { ContactPage } from './pages/shop/ContactPage';
import { ProductDetailPage } from './pages/shop/ProductDetailPage';
import { ServicesPage } from './pages/shop/ServicesPage';
import { ShopPage } from './pages/shop/ShopPage';

export function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<ShopPage />} />
            <Route path="/catalog" element={<CatalogPage />} />
            <Route path="/product/:productId" element={<ProductDetailPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/bag" element={<BagPage />} />
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
