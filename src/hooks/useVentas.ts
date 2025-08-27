
// src/hooks/useVentas.ts
'use client';
import { useState, useEffect, useCallback } from 'react';
import useSWR from 'swr';
import { db, getDbOrNull } from '@/lib/firebase-client';
import { doc } from 'firebase/firestore';
import { safeOnSnapshot } from '@/lib/realtime/safe-on-snapshot';
import { useConnectivityStore } from '@/lib/realtime/health';
import { PresupuestoMensual } from '@/lib/schemas';
import { useToast } from './use-toast';
import { outbox } from '@/lib/offline/outbox';
import { ymToId } from '@/lib/utils/ids';

const fetcher = (url: string) => fetch(url).then(res => {
    if (!res.ok) {
        throw new Error('Network response was not ok');
    }
    return res.json();
});

export function useVentas(yearMonth: string) {
  const { toast } = useToast();
  const { isOffline } = useConnectivityStore();
  const firestoreDb = getDbOrNull();
  const ymId = ymToId(yearMonth);
  
  // SWR for API fallback. It will only run if isOffline or firestoreDb is not available.
  const { data: proxyData, error: proxyError, isLoading: proxyLoading } = useSWR<PresupuestoMensual | null>(
    (isOffline || !firestoreDb) ? `/api/ventas?ym=${ymId}` : null,
    fetcher
  );

  const [clientData, setClientData] = useState<PresupuestoMensual | null>(null);
  const [clientLoading, setClientLoading] = useState(true);

  // Realtime listener for client-side (online)
  useEffect(() => {
    if (isOffline || !firestoreDb) {
        setClientLoading(false);
        return;
    };
    if (process.env.NODE_ENV !== 'production' && ymId.includes('/')) {
        console.error("ymId inválido: contiene '/'. Use ymToId()");
        return;
    }

    setClientLoading(true);
    const docRef = doc(firestoreDb, 'presupuestoMensual', ymId);
    const unsubscribe = safeOnSnapshot(docRef, (snapshot) => {
        if (snapshot.exists()) {
            setClientData({ yearMonth: ymId, ...snapshot.data() } as PresupuestoMensual);
        } else {
            setClientData(null);
        }
        setClientLoading(false);
    }, (error) => {
        console.error("Error fetching ventas from Firestore:", error);
        setClientLoading(false);
    });

    return () => unsubscribe && unsubscribe();
  }, [ymId, isOffline, firestoreDb]);

  const saveVentas = useCallback(async (ventas: number) => {
    if (isNaN(ventas) || ventas < 0) {
        toast({
            variant: 'destructive',
            title: 'Monto inválido',
            description: 'El monto de ventas debe ser un número positivo.',
        });
        return;
    }
    // Optimistic UI update
    setClientData(prev => ({
        ...(prev || { yearMonth: ymId }),
        ventas,
    } as PresupuestoMensual));

    const payload = { ym: ymId, ventas };
    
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
        outbox.remove(item => item.type === 'ventas' && item.ym === ymId);
        return;

    } catch (error) {
        console.warn("API save failed, falling back to offline queue.", error);
        
        outbox.enqueue({ type: 'ventas', ...payload });
        toast({
            title: "Guardado en cola",
            description: "No se pudo conectar. Tus cambios se sincronizarán al recuperar la conexión.",
        });
    }

  }, [ymId, toast]);

  const data = isOffline || !firestoreDb ? proxyData : clientData;
  const loading = isOffline || !firestoreDb ? proxyLoading : clientLoading;
  const error = isOffline || !firestoreDb ? proxyError : null; // Can be expanded to include client errors

  return { presupuesto: data, loading, error, saveVentas };
}
