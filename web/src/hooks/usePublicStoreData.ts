import { useEffect, useState } from 'react';
import {
  subscribePublicBanners,
  subscribePublicBrands,
  subscribePublicCategories,
  subscribePublicProducts,
  subscribePublicShopConfig
} from '../services/crsService';
import {
  DEFAULT_BANNERS,
  DEFAULT_BRANDS,
  DEFAULT_CATEGORIES,
  DEFAULT_SHOP_CONFIG,
  type BannerItem,
  type BrandItem,
  type CategoryItem,
  type ProductItem,
  type PublicShopConfig
} from '../types/crs';

export function usePublicStoreData() {
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>(DEFAULT_CATEGORIES);
  const [brands, setBrands] = useState<BrandItem[]>(DEFAULT_BRANDS);
  const [banners, setBanners] = useState<BannerItem[]>(DEFAULT_BANNERS);
  const [shopConfig, setShopConfig] = useState<PublicShopConfig>(DEFAULT_SHOP_CONFIG);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubProducts = subscribePublicProducts((items) => {
      setProducts(items);
      setLoading(false);
    });
    const unsubCategories = subscribePublicCategories(setCategories);
    const unsubBrands = subscribePublicBrands(setBrands);
    const unsubBanners = subscribePublicBanners(setBanners);
    const unsubConfig = subscribePublicShopConfig(setShopConfig);

    return () => {
      unsubProducts();
      unsubCategories();
      unsubBrands();
      unsubBanners();
      unsubConfig();
    };
  }, []);

  return { products, categories, brands, banners, shopConfig, loading };
}
