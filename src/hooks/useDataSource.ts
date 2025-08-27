// src/hooks/useDataSource.ts
'use client';
import { useState, useEffect } from 'react';
import useSWR from 'swr';
import { db, getDbOrNull } from '@/lib/firebase-client';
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
import { ymToId } from '@/lib/utils/ids';


const fetcher = (url: string) => fetch(url).then((res) => res.json());


export function usePresupuestoData(yearMonth: string, includeOnlyAuthorized: boolean) {
    const { isOffline } = useConnectivityStore();
    const ymId = ymToId(yearMonth);
    const proxyUrl = `/api/firestore-proxy/presupuesto?ym=${ymId}&soloAut=${includeOnlyAuthorized}`;
    const firestoreDb = getDbOrNull();
    
    // Use SWR for the proxy fallback
    const { data: proxyData, isLoading: proxyLoading, error: proxyError } = useSWR(isOffline || !firestoreDb ? proxyUrl : null, fetcher);

    const [clientData, setClientData] = useState({
        settings: null as SettingsGlobal | null,
        presupuestoMensual: null as PresupuestoMensual | null,
        compromisosMes: 0,
        comprasMes: 0,
    });
    const [loading, setLoading] = useState(true);

    // Client-side realtime listeners
    useEffect(() => {
        if (isOffline || !firestoreDb) {
            setLoading(proxyLoading);
            return;
        }

        setLoading(true);
        const monthStart = startOfMonth(new Date(`${ymId}-02`));
        const monthEnd = endOfMonth(new Date(`${ymId}-02`));
        
        const unsubs: (()=>void)[] = [];

        // Settings
        unsubs.push(safeOnSnapshot(doc(firestoreDb, 'settings', 'global'), (snap: any) => {
            setClientData(prev => ({...prev, settings: snap.exists() ? snap.data() as SettingsGlobal : null}));
        }, () => setLoading(false)));
        
        // Presupuesto (Ventas)
        unsubs.push(safeOnSnapshot(doc(firestoreDb, 'presupuestoMensual', ymId), (snap: any) => {
            setClientData(prev => ({...prev, presupuestoMensual: snap.exists() ? snap.data() as PresupuestoMensual : null}));
        }, () => setLoading(false)));

        // Compromisos
        const qCompromisos = query(collection(firestoreDb, 'compromisosDiarios'), where('dateTS', '>=', Timestamp.fromDate(monthStart)), where('dateTS', '<=', Timestamp.fromDate(monthEnd)));
        unsubs.push(safeOnSnapshot(qCompromisos, (snap: any) => {
            const total = snap.docs.reduce((sum: number, doc: any) => sum + (doc.data() as CompromisoDiario).plan, 0);
            setClientData(prev => ({...prev, compromisosMes: total}));
        }, () => setLoading(false)));

        // Compras
        let qCompras;
        const baseQuery = query(collection(firestoreDb, 'presupuestos'), where('fechaPedidoTS', '>=', Timestamp.fromDate(monthStart)), where('fechaPedidoTS', '<=', Timestamp.fromDate(monthEnd)));
        if (includeOnlyAuthorized) {
            qCompras = query(baseQuery, where('autorizacion', 'in', ['AUTORIZADO', 'FACTURADO']));
        } else {
            qCompras = baseQuery;
        }
        unsubs.push(safeOnSnapshot(qCompras, (snap: any) => {
            const total = snap.docs.reduce((sum: number, doc: any) => sum + (doc.data() as Presupuesto).importeTotal, 0);
            setClientData(prev => ({...prev, comprasMes: total}));
        }, () => setLoading(false)));

        // Combine loading states
        const timer = setTimeout(() => setLoading(false), 1500); // Failsafe loader
        
        return () => {
            unsubs.forEach(unsub => unsub && unsub());
            clearTimeout(timer);
        };

    }, [isOffline, ymId, includeOnlyAuthorized, proxyLoading, firestoreDb]);

    if (isOffline || !firestoreDb) {
        if(proxyError) console.error("Proxy fetch error for presupuesto", proxyError);
        const data = proxyData ? {
            settings: null, // Settings not proxied yet
            presupuestoMensual: {
                yearMonth: ymId,
                ventas: proxyData.ventasMes,
                presupuestoCompras: proxyData.presupuestoBruto,
                usadoCompromisos: proxyData.compromisosMes,
                usadoProyeccionCompras: proxyData.comprasMes,
                disponibleCompras: proxyData.disponible,
                actualizadoAt: new Date(), // Fake timestamp
            } as any,
            compromisosMes: proxyData.compromisosMes,
            comprasMes: proxyData.comprasMes,
        } : clientData;
        return { data, loading: proxyLoading };
    }

    return { data: clientData, loading };
}
