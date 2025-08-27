// src/lib/realtime/health.ts
import { create } from 'zustand';

interface ConnectivityState {
  isOffline: boolean;
  lastUnavailableAt?: number;
  markUnavailable: () => void;
  markOnline: () => void;
}

export const useConnectivityStore = create<ConnectivityState>((set) => ({
  isOffline: false,
  lastUnavailableAt: undefined,
  markUnavailable: () => set({ isOffline: true, lastUnavailableAt: Date.now() }),
  markOnline: () => set({ isOffline: false }),
}));

    