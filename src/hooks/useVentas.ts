// src/hooks/useVentas.ts
'use client';
import { useState, useEffect, useCallback } from 'react';
import useSWR from 'swr';
import { db } from '@/lib/firebase-client';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { safeOnSnapshot } from '@/lib/realtime/safe-on-snapshot';
import { useConnectivityStore } from '@/lib/realtime/health';
import { PresupuestoMensual } from '@/lib/schemas';
import { useToast } from './use-toast';
import { outbox } from '@/lib/offline/outbox';

const fetcher = (url: string) => fetch(url).then(res => {
    if (!res.ok) {
        throw new Error('Network response was not ok');
    }
    return res.json();
});

export function useVentas(yearMonth: string) {
  const { toast } = useToast();
  const { isOffline } = useConnectivityStore();
  
  // SWR for API fallback. It will only run if isOffline is true.
  const { data: proxyData, error: proxyError, isLoading: proxyLoading } = useSWR<PresupuestoMensual | null>(
    isOffline ? `/api/ventas?ym=${yearMonth}` : null,
    fetcher
  );

  const [clientData, setClientData] = useState<PresupuestoMensual | null>(null);
  const [clientLoading, setClientLoading] = useState(true);

  // Realtime listener for client-side (online)
  useEffect(() => {
    if (isOffline || !db) {
        setClientLoading(false);
        return;
    };

    setClientLoading(true);
    const docRef = doc(db, 'presupuestoMensual', yearMonth);
    const unsubscribe = safeOnSnapshot(docRef, (snapshot) => {
        if (snapshot.exists()) {
            setClientData({ yearMonth, ...snapshot.data() } as PresupuestoMensual);
        } else {
            setClientData(null);
        }
        setClientLoading(false);
    }, (error) => {
        console.error("Error fetching ventas from Firestore:", error);
        setClientLoading(false);
    });

    return () => unsubscribe && unsubscribe();
  }, [yearMonth, isOffline]);

  const saveVentas = useCallback(async (ventas: number) => {
    const { isOffline: currentlyOffline } = useConnectivityStore.getState();

    // Optimistic UI update
    setClientData(prev => ({
        ...(prev || { yearMonth }),
        ventas,
    } as PresupuestoMensual));

    const payload = { ym: yearMonth, ventas };
    
    // Always try to hit the API endpoint first for robust saving
    try {
        const res = await fetch('/api/ventas', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });

        if (!res.ok) {
            const errorData = await res.json();
            throw new Error(errorData.error || 'Failed to save via API');
        }
        
        toast({ title: "Ventas guardadas", description: "Los datos se han sincronizado correctamente." });
        
        // If there was a pending write for this, remove it
        outbox.remove(item => item.type === 'ventas' && item.payload.ym === yearMonth);
        
        return;

    } catch (error) {
        console.warn("API save failed, falling back to offline queue.", error);
        
        // If API fails (e.g., no internet), queue it for later
        outbox.queue({ type: 'ventas', payload });
        toast({
            title: "Guardado en cola",
            description: "No se pudo conectar. Tus cambios se sincronizarán al recuperar la conexión.",
        });
    }

  }, [yearMonth, toast]);

  const data = isOffline ? proxyData : clientData;
  const loading = isOffline ? proxyLoading : clientLoading;
  const error = isOffline ? proxyError : null; // Can be expanded to include client errors

  return { presupuesto: data, loading, error, saveVentas };
}
