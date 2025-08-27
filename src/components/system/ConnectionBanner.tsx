// src/components/system/ConnectionBanner.tsx
'use client';
import { useEffect, useState } from 'react';
import { WifiOff, Wifi } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { forceReconnect, onConnectivityChange } from '@/lib/firebase-client';
import { useConnectivityStore } from '@/lib/realtime/health';

export default function ConnectionBanner() {
  const { toast } = useToast();
  const [isClientOnline, setIsClientOnline] = useState(true);
  const isFirestoreOnline = useConnectivityStore((state) => !state.isOffline);

  useEffect(() => {
    // Listen to browser's native online/offline events
    const unsubscribe = onConnectivityChange((online) => {
      setIsClientOnline(online);
      if (online) {
        toast({
          title: 'Conexión a Internet Restablecida',
          description: 'Sincronizando datos con el servidor.',
        });
        forceReconnect();
      }
    });

    // Set initial state
    if (typeof navigator !== 'undefined') {
        setIsClientOnline(navigator.onLine);
    }

    return () => {
        if(unsubscribe) unsubscribe();
    }
  }, [toast]);

  const handleRetry = async () => {
    toast({ title: 'Reconectando...', description: 'Forzando la conexión con Firestore.' });
    await forceReconnect();
  };

  // The banner is shown if either the browser is offline OR Firestore has reported an issue.
  const isOffline = !isClientOnline || !isFirestoreOnline;

  if (!isOffline) return null;

  return (
    <div
      role="alert"
      className={cn(
        'w-full bg-destructive text-destructive-foreground p-2 text-center text-sm flex items-center justify-center gap-4',
        'sticky top-0 z-50'
      )}
    >
      <WifiOff className="h-5 w-5" />
      <span>
        {isClientOnline 
            ? 'Error de conexión con el servidor. Algunas funciones pueden estar limitadas.' 
            : 'No hay conexión a Internet. Estás en modo sin conexión.'
        }
      </span>
      <Button
        variant="secondary"
        size="sm"
        className="h-7"
        onClick={handleRetry}
      >
        Reintentar ahora
      </Button>
    </div>
  );
}
