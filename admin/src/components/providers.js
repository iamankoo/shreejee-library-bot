'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/useAuthStore';

export default function Providers({ children }) {
  const [queryClient] = useState(() => new QueryClient());
  const setAuth = useAuthStore((state) => state.setAuth);

  useEffect(() => {
    // Hydrate auth state from local storage on mount
    if (typeof window !== 'undefined') {
      const storedAdmin = localStorage.getItem('admin');
      if (storedAdmin) {
        try {
          setAuth(JSON.parse(storedAdmin));
        } catch (e) {
          console.error("Failed to parse admin state");
        }
      }
    }
  }, [setAuth]);

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}
