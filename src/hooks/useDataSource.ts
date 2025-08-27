// src/hooks/useDataSource.ts
'use client';
import { useState, useEffect, useCallback } from 'react';
import useSWR from 'swr';
import { db } from '@/lib/firebase-client';
import {
  collection,
  query,
  where,
  doc,
  Timestamp,
} from 'firebase/firestore';
import { safeOnSnapshot } from '@/lib/realtime/safe-on-snapshot';
import { useConnectivityStore } from '@/lib/realtime/health';
import {
  SettingsGlobal,
  PresupuestoMensual,
  CompromisoDiario,
  Presupuesto,
} from '@/lib/schemas';
import { startOfMonth, endOfMonth } from 'date-fns';


const fetcher = (url: string) => fetch(url).then((res) => res.json());

// A generic hook to manage data fetching from either Firestore directly or the API proxy
function useGenericData<T>(
  clientQuery: any, 
  proxyUrl: string,
  initialState: T
): { data: T, loading: boolean } {
  const [data, setData] = useState<T>(initialState);
  const [loading, setLoading] = useState(true);
  const { isOffline } = useConnectivityStore();

  // SWR for API fallback
  const { data: proxyData, error: proxyError } = useSWR(isOffline ? proxyUrl : null, fetcher, {
    revalidateOnFocus: false,
    revalidateOnReconnect: true,
  });

  // Realtime listener for client-side
  useEffect(() => {
    if (isOffline) {
        setLoading(true); // Show loader while fetching from proxy
        return;
    }
    if (!db) {
        setLoading(false);
        return;
    }

    const unsubscribe = safeOnSnapshot(clientQuery, (snapshot: any) => {
        // This needs to be adapted based on whether it's a doc or collection
        if (snapshot.docs) { // Collection
            const results = snapshot.docs.map((doc: any) => ({ id: doc.id, ...doc.data() }));
            setData(results as unknown as T);
        } else if (snapshot.exists()) { // Document
            setData({ id: snapshot.id, ...snapshot.data() } as unknown as T);
        } else {
            setData(initialState);
        }
        setLoading(false);
    }, () => {
        setLoading(false);
    });

    return () => {
        if (unsubscribe) unsubscribe();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOffline, proxyUrl, initialState]); // Note: clientQuery is not stable, so we don't include it. This might need refinement.


  // Update data from proxy if we are in offline mode
  useEffect(() => {
    if (isOffline && proxyData) {
      setData(proxyData);
      setLoading(false);
    }
     if (isOffline && proxyError) {
      console.error("Proxy fetch error:", proxyError);
      setLoading(false);
    }
  }, [isOffline, proxyData, proxyError]);

  return { data, loading };
}


// Example usage for a specific data type
export function useVentasMes(yearMonth: string) {
    const clientQuery = db ? doc(db, 'presupuestoMensual', yearMonth) : null;
    const proxyUrl = `/api/firestore-proxy/ventas?ym=${yearMonth}`;
    const { data, loading } = useGenericData<{ventas: number}>(clientQuery, proxyUrl, { ventas: 0 });

    const ventas = (data as any)?.ventas || 0; // Handle different shapes
    return { ventas, loading };
}


export function usePresupuestoData(yearMonth: string, includeOnlyAuthorized: boolean) {
    const { isOffline } = useConnectivityStore();
    const proxyUrl = `/api/firestore-proxy/presupuesto?ym=${yearMonth}&soloAut=${includeOnlyAuthorized}`;
    
    // Use SWR for the proxy fallback
    const { data: proxyData, isLoading: proxyLoading, error: proxyError } = useSWR(isOffline ? proxyUrl : null, fetcher);

    const [clientData, setClientData] = useState({
        settings: null as SettingsGlobal | null,
        presupuestoMensual: null as PresupuestoMensual | null,
        compromisosMes: 0,
        comprasMes: 0,
    });
    const [loading, setLoading] = useState(true);

    // Client-side realtime listeners
    useEffect(() => {
        if (isOffline) {
            setLoading(proxyLoading);
            return;
        }

        if (!db) {
            setLoading(false);
            return;
        }

        setLoading(true);
        const monthStart = startOfMonth(new Date(`${yearMonth}-02`));
        const monthEnd = endOfMonth(new Date(`${yearMonth}-02`));
        
        const unsubs: (()=>void)[] = [];

        // Settings
        unsubs.push(safeOnSnapshot(doc(db, 'settings', 'global'), (snap: any) => {
            setClientData(prev => ({...prev, settings: snap.exists() ? snap.data() as SettingsGlobal : null}));
        }));
        
        // Presupuesto (Ventas)
        unsubs.push(safeOnSnapshot(doc(db, 'presupuestoMensual', yearMonth), (snap: any) => {
            setClientData(prev => ({...prev, presupuestoMensual: snap.exists() ? snap.data() as PresupuestoMensual : null}));
        }));

        // Compromisos
        const qCompromisos = query(collection(db, 'compromisosDiarios'), where('dateTS', '>=', Timestamp.fromDate(monthStart)), where('dateTS', '<=', Timestamp.fromDate(monthEnd)));
        unsubs.push(safeOnSnapshot(qCompromisos, (snap: any) => {
            const total = snap.docs.reduce((sum: number, doc: any) => sum + (doc.data() as CompromisoDiario).plan, 0);
            setClientData(prev => ({...prev, compromisosMes: total}));
        }));

        // Compras
        let qCompras;
        const baseQuery = query(collection(db, 'presupuestos'), where('fechaPedidoTS', '>=', Timestamp.fromDate(monthStart)), where('fechaPedidoTS', '<=', Timestamp.fromDate(monthEnd)));
        if (includeOnlyAuthorized) {
            qCompras = query(baseQuery, where('autorizacion', 'in', ['AUTORIZADO', 'FACTURADO']));
        } else {
            qCompras = baseQuery;
        }
        unsubs.push(safeOnSnapshot(qCompras, (snap: any) => {
            const total = snap.docs.reduce((sum: number, doc: any) => sum + (doc.data() as Presupuesto).importeTotal, 0);
            setClientData(prev => ({...prev, comprasMes: total}));
        }));

        // Combine loading states
        const timer = setTimeout(() => setLoading(false), 1500); // Simulate loading done
        
        return () => {
            unsubs.forEach(unsub => unsub());
            clearTimeout(timer);
        };

    }, [isOffline, yearMonth, includeOnlyAuthorized, proxyLoading]);

    if (isOffline) {
        if(proxyError) console.error("Proxy fetch error for presupuesto", proxyError);
        return { data: proxyData, loading: proxyLoading };
    }

    return { data: clientData, loading };
}
