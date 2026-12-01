import { create } from 'zustand';

const MAX_RECENT = 8;

const getStored = () => {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(localStorage.getItem('recentlyViewed') || '[]');
  } catch {
    return [];
  }
};

const save = (items) => {
  try {
    localStorage.setItem('recentlyViewed', JSON.stringify(items));
  } catch {
    // Ignore quota errors
  }
};

export const useRecentlyViewedStore = create((set) => ({
  items: getStored(),

  add: (product) => {
    set((state) => {
      const existing = state.items.findIndex((i) => i._id === product._id);
      let updated;
      if (existing >= 0) {
        updated = [state.items[existing], ...state.items.filter((_, i) => i !== existing)];
      } else {
        updated = [product, ...state.items];
      }
      updated = updated.slice(0, MAX_RECENT);
      save(updated);
      return { items: updated };
    });
  },

  clear: () => {
    save([]);
    set({ items: [] });
  },
}));
