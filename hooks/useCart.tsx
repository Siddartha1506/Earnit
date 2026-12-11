"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { PLATFORM_FEE_RATE } from "@/lib/constants";
import { calcDaysBetween, getTodayISO, getTomorrowISO } from "@/lib/format";
import type { BookingOption, CartItem } from "@/types/database";

interface OwnerGroup {
  owner_id: string;
  owner_name: string;
  owner_verified: boolean;
  items: CartItem[];
}

interface CartContextValue {
  items: CartItem[];
  startDate: string;
  endDate: string;
  days: number;
  setStartDate: (date: string) => void;
  setEndDate: (date: string) => void;
  addItem: (item: CartItem) => void;
  removeItem: (listingId: string) => void;
  updateOption: (listingId: string, option: BookingOption) => void;
  clearCart: () => void;
  groupedByOwner: OwnerGroup[];
  rentalTotal: number;
  depositTotal: number;
  platformFee: number;
  grandTotal: number;
}

const CART_STORAGE_KEY = "earnit_cart_v1";

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [startDate, setStartDateState] = useState<string>(getTodayISO);
  const [endDate, setEndDateState] = useState<string>(getTomorrowISO);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const raw = localStorage.getItem(CART_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed.items)) setItems(parsed.items);
          if (typeof parsed.startDate === "string")
            setStartDateState(parsed.startDate);
          if (typeof parsed.endDate === "string")
            setEndDateState(parsed.endDate);
        }
      } catch {
        // Ignore invalid localStorage state
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const persist = useCallback(
    (nextItems: CartItem[], nextStart: string, nextEnd: string) => {
      try {
        localStorage.setItem(
          CART_STORAGE_KEY,
          JSON.stringify({
            items: nextItems,
            startDate: nextStart,
            endDate: nextEnd,
          })
        );
      } catch {
        // Ignore storage errors
      }
    },
    []
  );

  const setStartDate = useCallback(
    (date: string) => {
      const adjustedEnd = date > endDate ? date : endDate;
      setStartDateState(date);
      setEndDateState(adjustedEnd);
      persist(items, date, adjustedEnd);
    },
    [endDate, items, persist]
  );

  const setEndDate = useCallback(
    (date: string) => {
      const safeEnd = date < startDate ? startDate : date;
      setEndDateState(safeEnd);
      persist(items, startDate, safeEnd);
    },
    [items, persist, startDate]
  );

  const addItem = useCallback(
    (newItem: CartItem) => {
      setItems((prev) => {
        const exists = prev.find((i) => i.listing_id === newItem.listing_id);
        const next = exists
          ? prev.map((i) =>
              i.listing_id === newItem.listing_id ? newItem : i
            )
          : [...prev, newItem];
        persist(next, startDate, endDate);
        return next;
      });
    },
    [endDate, persist, startDate]
  );

  const removeItem = useCallback(
    (listingId: string) => {
      setItems((prev) => {
        const next = prev.filter((i) => i.listing_id !== listingId);
        persist(next, startDate, endDate);
        return next;
      });
    },
    [endDate, persist, startDate]
  );

  const updateOption = useCallback(
    (listingId: string, option: BookingOption) => {
      setItems((prev) => {
        const next = prev.map((item) =>
          item.listing_id === listingId ? { ...item, option } : item
        );
        persist(next, startDate, endDate);
        return next;
      });
    },
    [endDate, persist, startDate]
  );

  const clearCart = useCallback(() => {
    setItems([]);
    persist([], startDate, endDate);
  }, [endDate, persist, startDate]);

  const days = useMemo(
    () => calcDaysBetween(startDate, endDate),
    [startDate, endDate]
  );

  const groupedByOwner = useMemo<OwnerGroup[]>(() => {
    const map = new Map<string, OwnerGroup>();
    for (const item of items) {
      const existing = map.get(item.owner_id);
      if (existing) {
        existing.items.push(item);
      } else {
        map.set(item.owner_id, {
          owner_id: item.owner_id,
          owner_name: item.owner_name,
          owner_verified: item.owner_verified,
          items: [item],
        });
      }
    }
    return Array.from(map.values());
  }, [items]);

  const { rentalTotal, depositTotal, platformFee, grandTotal } = useMemo(() => {
    const rental = items.reduce((sum, item) => {
      const unitPrice =
        item.option === "item_with_owner" && item.price_with_owner !== null
          ? Number(item.price_with_owner)
          : Number(item.price_per_day);
      return sum + unitPrice * days;
    }, 0);

    const deposit = items.reduce(
      (sum, item) => sum + Number(item.deposit || 0),
      0
    );
    const fee = Math.round(rental * PLATFORM_FEE_RATE);
    return {
      rentalTotal: rental,
      depositTotal: deposit,
      platformFee: fee,
      grandTotal: rental + deposit + fee,
    };
  }, [days, items]);

  return (
    <CartContext.Provider
      value={{
        items,
        startDate,
        endDate,
        days,
        setStartDate,
        setEndDate,
        addItem,
        removeItem,
        updateOption,
        clearCart,
        groupedByOwner,
        rentalTotal,
        depositTotal,
        platformFee,
        grandTotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}
