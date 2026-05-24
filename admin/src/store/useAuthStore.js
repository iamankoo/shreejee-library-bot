import { create } from 'zustand';

export const useAuthStore = create((set) => ({
  admin: null,
  isAuthenticated: false,
  setAuth: (admin) => set({ admin, isAuthenticated: !!admin }),
  logout: () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('admin');
    set({ admin: null, isAuthenticated: false });
  }
}));
