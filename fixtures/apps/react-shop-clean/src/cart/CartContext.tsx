import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

export type CartItem = { id: string; name: string; priceCents: number; quantity: number };

type CartState = {
  items: CartItem[];
  totalCents: number;
  add: (item: Omit<CartItem, "quantity">) => void;
  remove: (id: string) => void;
};

const CartContext = createContext<CartState | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  const value = useMemo<CartState>(() => {
    const totalCents = items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);
    return {
      items,
      totalCents,
      add: (item) =>
        setItems((current) => {
          const existing = current.find((entry) => entry.id === item.id);
          if (existing) {
            return current.map((entry) =>
              entry.id === item.id ? { ...entry, quantity: entry.quantity + 1 } : entry,
            );
          }
          return [...current, { ...item, quantity: 1 }];
        }),
      remove: (id) => setItems((current) => current.filter((entry) => entry.id !== id)),
    };
  }, [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartState {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart must be used inside CartProvider");
  return value;
}
