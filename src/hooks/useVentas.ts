// src/hooks/useVentas.ts
'use client';
import { useState, useCallback } from 'react';
import useSWR from 'swr';
import { useToast } from './use-toast';
import { PresupuestoMensual } from '@/lib/schemas';
import { ymToId } from '@/lib/ids';

const fetcher = async (url: string) => {
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({ error: 'Failed to fetch' }));
    throw new Error(errorBody.error || 'An error occurred while fetching the data.');
  }
  const data = await res.json();
  return data.items; // API returns { items: [...] }
};

export function useVentas() {
  const { toast } = useToast();
  const { data, error, isLoading, mutate, isValidating } = useSWR<PresupuestoMensual[]>('/api/ventas?limit=12', fetcher);

  const [isSaving, setIsSaving] = useState(false);

  const saveVentas = useCallback(async (ym: string, ventas: number) => {
    setIsSaving(true);
    try {
      const res = await fetch('/api/ventas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ym: ymToId(ym), ventas }),
        cache: 'no-store',
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to save sales data.');
      }
      
      toast({ title: "Guardado", description: "Las ventas del mes se han actualizado." });
      await mutate(); // Revalidate the SWR cache
    
    } catch (e: any) {
      toast({
        variant: 'destructive',
        title: 'Error al Guardar',
        description: e.message || 'No se pudo conectar con el servidor.',
      });
      // Re-throw to allow the component to handle it
      throw e;
    } finally {
      setIsSaving(false);
    }
  }, [mutate, toast]);

  return {
    last12Budgets: data || [],
    isLoading: isLoading || isValidating,
    isSaving,
    error,
    saveVentas,
    retry: mutate,
  };
}
