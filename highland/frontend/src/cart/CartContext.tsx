import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api, ApiError } from '../api/client';
import type { Cart, FulfillmentType, Store } from '../api/types';
import { requestLocation, useUserLocation } from '../userLocation';

const CART_KEY = 'hl_cart_id';
const STORE_KEY = 'hl_store_id';
const DEFAULT_STORE = 'hl-nguyen-hue';

interface CartContextValue {
  cart: Cart | null;
  stores: Store[];
  storeId: string;
  loading: boolean;
  error: string | null;
  setStore: (storeId: string) => Promise<void>;
  setFulfillment: (type: FulfillmentType) => Promise<void>;
  /** Chạy một thao tác trả về giỏ mới; tự tạo giỏ nếu chưa có. Ném ApiError để UI hiển thị. */
  mutate: (fn: (cartId: string) => Promise<Cart>) => Promise<Cart>;
  /** Gọi sau khi đặt đơn thành công: bỏ giỏ cũ, tạo giỏ mới cho lần sau. */
  startNewCart: () => Promise<void>;
  refresh: () => Promise<void>;
  /** Dùng một giỏ do backend vừa tạo (VD từ "Đặt lại") làm giỏ hiện tại. */
  adoptCart: (next: Cart) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Cart | null>(null);
  const [stores, setStores] = useState<Store[]>([]);
  const [storeId, setStoreId] = useState<string>(() => localStorage.getItem(STORE_KEY) ?? DEFAULT_STORE);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const createCart = useCallback(async (sid: string, type?: FulfillmentType | null) => {
    const created = await api.createCart({ store_id: sid, fulfillment_type: type ?? 'PICKUP' });
    localStorage.setItem(CART_KEY, created.id);
    setCart(created);
    return created;
  }, []);

  const loadCart = useCallback(async () => {
    const existingId = localStorage.getItem(CART_KEY);
    if (existingId) {
      try {
        const existing = await api.getCart(existingId);
        if (existing.status === 'ACTIVE') {
          setCart(existing);
          if (existing.store) setStoreId(existing.store.id);
          return existing;
        }
      } catch (e) {
        if (!(e instanceof ApiError) || e.status !== 404) throw e;
      }
    }
    return createCart(localStorage.getItem(STORE_KEY) ?? DEFAULT_STORE);
  }, [createCart]);

  const initialized = useRef(false);
  useEffect(() => {
    // StrictMode chạy effect 2 lần ở dev; chặn để không tạo 2 giỏ.
    if (initialized.current) return;
    initialized.current = true;
    // Nạp cửa hàng và giỏ độc lập: lỗi tạo giỏ không được làm trống danh sách cửa hàng.
    const fail = (e: unknown) => setError(e instanceof Error ? e.message : String(e));
    loadCart()
      .catch(fail)
      .finally(() => setLoading(false));
  }, [loadCart]);

  // Xin vị trí một lần (không chặn UI); có vị trí thì nạp lại danh sách cửa hàng kèm khoảng cách đường đi thật.
  const { pos } = useUserLocation();
  useEffect(() => requestLocation(), []);
  const lat = pos?.lat;
  const lng = pos?.lng;
  useEffect(() => {
    let live = true;
    api
      .stores(lat, lng)
      .then((list) => {
        if (!live) return;
        // Có vị trí: gần nhất lên đầu (cửa hàng không có khoảng cách xuống cuối).
        setStores(lat == null ? list : [...list].sort((a, b) => (a.distance_km ?? 1e9) - (b.distance_km ?? 1e9)));
      })
      .catch((e) => live && setError(e instanceof Error ? e.message : String(e)));
    return () => {
      live = false;
    };
  }, [lat, lng]);

  const mutate = useCallback(
    async (fn: (cartId: string) => Promise<Cart>) => {
      let current = cart ?? (await loadCart());
      try {
        const next = await fn(current.id);
        setCart(next);
        return next;
      } catch (e) {
        // Giỏ đã thành đơn ở tab/thiết bị khác: tạo giỏ mới rồi thử lại một lần.
        if (e instanceof ApiError && e.code === 'CART_NOT_ACTIVE') {
          current = await createCart(storeId, current.fulfillment_type);
          const next = await fn(current.id);
          setCart(next);
          return next;
        }
        throw e;
      }
    },
    [cart, loadCart, createCart, storeId],
  );

  const setStore = useCallback(
    async (sid: string) => {
      localStorage.setItem(STORE_KEY, sid);
      setStoreId(sid);
      await mutate((id) => api.updateCart(id, { store_id: sid }));
    },
    [mutate],
  );

  const setFulfillment = useCallback(
    async (type: FulfillmentType) => {
      await mutate((id) => api.updateCart(id, { fulfillment_type: type }));
    },
    [mutate],
  );

  const startNewCart = useCallback(async () => {
    localStorage.removeItem(CART_KEY);
    await createCart(storeId, cart?.fulfillment_type);
  }, [createCart, storeId, cart]);

  const refresh = useCallback(async () => {
    if (cart) setCart(await api.getCart(cart.id));
  }, [cart]);

  const adoptCart = useCallback((next: Cart) => {
    localStorage.setItem(CART_KEY, next.id);
    if (next.store) {
      localStorage.setItem(STORE_KEY, next.store.id);
      setStoreId(next.store.id);
    }
    setCart(next);
  }, []);

  const value = useMemo(
    () => ({ cart, stores, storeId, loading, error, setStore, setFulfillment, mutate, startNewCart, refresh, adoptCart }),
    [cart, stores, storeId, loading, error, setStore, setFulfillment, mutate, startNewCart, refresh, adoptCart],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
