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
  markUnavailable: () => set((state) => {
    if (state.isOffline) return {}; // Avoid unnecessary re-renders
    console.warn("Connectivity store marked as UNAVAILABLE.");
    return { isOffline: true, lastUnavailableAt: Date.now() };
  }),
  markOnline: () => set((state) => {
    if (!state.isOffline) return {}; // Avoid unnecessary re-renders
    console.log("Connectivity store marked as ONLINE.");
    return { isOffline: false };
  }),
}));
