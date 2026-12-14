"use client";

import { create } from "zustand";
import type { CartItem, User, UserRole } from "@nanasprite/shared";
import { mockRepository } from "@/core/api/mock-rest.repository";

export type ThemeMode = "light" | "dark";

export interface ToastMessage {
  id: string;
  tone: "info" | "success" | "error";
  title: string;
  detail?: string;
}

const ROLE_TO_DEMO_USER_ID: Record<Exclude<UserRole, "Guest">, string> = {
  Buyer: "usr_buyer_demo",
  Artist: "usr_artist_demo",
  Admin: "usr_admin_demo",
  SuperAdmin: "usr_superadmin_demo",
};

const THEME_STORAGE_KEY = "nanasprite_theme_v1";
const ROLE_STORAGE_KEY = "nanasprite_demo_role_v1";

interface AppStoreState {
  hydrated: boolean;
  theme: ThemeMode;
  role: UserRole;
  currentUser: User | null;
  cartItems: CartItem[];
  wishlistAssetIds: string[];
  libraryAssetIds: string[];
  cartDrawerOpen: boolean;
  toasts: ToastMessage[];
  revision: number;

  hydrate: () => Promise<void>;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  switchDemoRole: (role: UserRole) => Promise<void>;
  setCartDrawerOpen: (open: boolean) => void;
  addToCart: (assetId: string) => Promise<void>;
  removeFromCart: (assetId: string) => Promise<void>;
  toggleCartSelection: (assetId: string) => void;
  clearCart: () => void;
  toggleWishlist: (assetId: string) => Promise<void>;
  refreshUserData: () => Promise<void>;
  bumpRevision: () => void;
  pushToast: (toast: Omit<ToastMessage, "id">) => void;
  dismissToast: (id: string) => void;
  resetDemo: () => Promise<void>;
}

function applyThemeToDom(theme: ThemeMode) {
  if (typeof document === "undefined") return;
  if (theme === "dark") {
    document.documentElement.setAttribute("data-theme", "dark");
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
}

export const useAppStore = create<AppStoreState>((set, get) => ({
  hydrated: false,
  theme: "light",
  role: "Buyer",
  currentUser: null,
  cartItems: [],
  wishlistAssetIds: [],
  libraryAssetIds: [],
  cartDrawerOpen: false,
  toasts: [],
  revision: 0,

  hydrate: async () => {
    if (get().hydrated) return;
    let initialTheme: ThemeMode = "light";
    let initialRole: UserRole = "Buyer";

    if (typeof window !== "undefined") {
      const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === "dark" || savedTheme === "light") {
        initialTheme = savedTheme;
      }
      const savedRole = window.localStorage.getItem(ROLE_STORAGE_KEY) as UserRole | null;
      if (
        savedRole &&
        ["Guest", "Buyer", "Artist", "Admin", "SuperAdmin"].includes(savedRole)
      ) {
        initialRole = savedRole;
      }
    }

    applyThemeToDom(initialTheme);
    set({ theme: initialTheme, role: initialRole, hydrated: true });
    await get().switchDemoRole(initialRole);
  },

  setTheme: (theme) => {
    applyThemeToDom(theme);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    }
    set({ theme });
  },

  toggleTheme: () => {
    const next = get().theme === "light" ? "dark" : "light";
    get().setTheme(next);
  },

  switchDemoRole: async (role) => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(ROLE_STORAGE_KEY, role);
    }
    if (role === "Guest") {
      set({
        role: "Guest",
        currentUser: null,
        cartItems: [],
        wishlistAssetIds: [],
        libraryAssetIds: [],
      });
      return;
    }

    const users = await mockRepository.getUsers();
    const targetId = ROLE_TO_DEMO_USER_ID[role];
    const user = users.find((u) => u.userId === targetId) ?? null;
    set({ role, currentUser: user });
    await get().refreshUserData();
  },

  refreshUserData: async () => {
    const user = get().currentUser;
    if (!user) {
      set({ cartItems: [], wishlistAssetIds: [], libraryAssetIds: [] });
      return;
    }
    const [cartItems, wishlist, library, users] = await Promise.all([
      mockRepository.getCart(user.userId),
      mockRepository.getWishlist(user.userId),
      mockRepository.getLibrary(user.userId),
      mockRepository.getUsers(),
    ]);
    const freshUser = users.find((u) => u.userId === user.userId) ?? user;
    set((s) => ({
      currentUser: freshUser,
      role: freshUser.role,
      cartItems,
      wishlistAssetIds: wishlist.map((w) => w.assetId),
      libraryAssetIds: library.map((l) => l.assetId),
      revision: s.revision + 1,
    }));
  },

  bumpRevision: () => set((s) => ({ revision: s.revision + 1 })),

  setCartDrawerOpen: (open) => set({ cartDrawerOpen: open }),

  addToCart: async (assetId) => {
    const { currentUser, libraryAssetIds, pushToast } = get();
    if (!currentUser) {
      pushToast({
        tone: "info",
        title: "Sign in to add items to your cart",
        detail: "Switch to Buyer or sign in at /auth.",
      });
      return;
    }
    if (libraryAssetIds.includes(assetId)) {
      pushToast({
        tone: "info",
        title: "Already in your library",
        detail: "You already own this asset in your library.",
      });
      return;
    }
    const snap = mockRepository.getSnapshot();
    const asset = snap.assets.find((a) => a.assetId === assetId);
    if (asset && asset.artistId === currentUser.userId) {
      pushToast({
        tone: "error",
        title: "You cannot buy your own asset",
        detail: "Artists cannot purchase their own listed assets.",
      });
      return;
    }
    const cartItems = await mockRepository.addToCart(currentUser.userId, assetId);
    set({ cartItems, cartDrawerOpen: true });
    pushToast({
      tone: "success",
      title: "Added to cart",
      detail: asset?.title,
    });
  },

  removeFromCart: async (assetId) => {
    const user = get().currentUser;
    if (!user) return;
    const cartItems = await mockRepository.removeFromCart(user.userId, assetId);
    set({ cartItems });
  },

  toggleCartSelection: (assetId) => {
    const snap = mockRepository.getSnapshot();
    const user = get().currentUser;
    if (!user) return;
    const target = snap.cartItems.find(
      (c) => c.userId === user.userId && c.assetId === assetId,
    );
    if (target) {
      target.selectedForBuylist = !target.selectedForBuylist;
      set({
        cartItems: snap.cartItems
          .filter((c) => c.userId === user.userId)
          .map((c) => ({ ...c })),
      });
    }
  },

  clearCart: () => {
    const snap = mockRepository.getSnapshot();
    const user = get().currentUser;
    if (!user) return;
    snap.cartItems = snap.cartItems.filter((c) => c.userId !== user.userId);
    set({ cartItems: [] });
  },

  toggleWishlist: async (assetId) => {
    const { currentUser, pushToast } = get();
    if (!currentUser) {
      pushToast({
        tone: "info",
        title: "Sign in to save to Wishlist",
        detail: "Please sign in to save assets to your wishlist.",
      });
      return;
    }
    const added = await mockRepository.toggleWishlist(currentUser.userId, assetId);
    const wishlist = await mockRepository.getWishlist(currentUser.userId);
    set({ wishlistAssetIds: wishlist.map((w) => w.assetId) });
    pushToast({
      tone: "info",
      title: added ? "Saved to Wishlist" : "Removed from Wishlist",
    });
  },

  pushToast: (toast) => {
    const id = `t_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    set((s) => ({ toasts: [...s.toasts.slice(-2), { ...toast, id }] }));
    if (typeof window !== "undefined") {
      window.setTimeout(() => {
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
      }, 3600);
    }
  },

  dismissToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  resetDemo: async () => {
    mockRepository.resetDemoData();
    await get().switchDemoRole("Buyer");
    get().pushToast({
      tone: "success",
      title: "Workspace data reset",
      detail: "Cart, orders, reviews, and moderation state have been reset.",
    });
  },
}));
