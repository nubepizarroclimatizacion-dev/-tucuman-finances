'use client';
import { useEffect, useState } from 'react';
import { WifiOff, Wifi, UploadCloud } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { forceReconnect } from '@/lib/firebase-client';
import { useConnectivityStore } from '@/lib/realtime/health';
import { outbox } from '@/lib/offline/outbox';

export default function ConnectionBanner() {
  const { toast } = useToast();
  const [isClientOnline, setIsClientOnline] = useState(true);
  const isFirestoreOnline = useConnectivityStore((state) => !state.isOffline);
  const [pendingWrites, setPendingWrites] = useState(0);

  useEffect(() => {
    const handleOnlineStatus = () => {
      const online = navigator.onLine;
      setIsClientOnline(online);
      if (online) {
        toast({
          title: 'Conexión a Internet Restablecida',
          description: 'Sincronizando datos con el servidor.',
        });
        forceReconnect();
        outbox.flush(); // Also flush the outbox
      }
    };
    
    window.addEventListener('online', handleOnlineStatus);
    window.addEventListener('offline', handleOnlineStatus);
    
    // Set initial state
    setIsClientOnline(navigator.onLine);
    
    // Subscribe to outbox changes
    const unsubscribeOutbox = outbox.subscribe((queue) => {
      setPendingWrites(queue.length);
    });

    return () => {
      window.removeEventListener('online', handleOnlineStatus);
      window.removeEventListener('offline', handleOnlineStatus);
      unsubscribeOutbox();
    };
  }, [toast]);

  const handleRetry = async () => {
    toast({ title: 'Reconectando...', description: 'Forzando la conexión y sincronizando datos pendientes.' });
    await forceReconnect();
    await outbox.flush();
  };

  // The banner is shown if the browser is offline OR Firestore has reported an issue.
  const isOffline = !isClientOnline || !isFirestoreOnline;

  if (!isOffline && pendingWrites === 0) return null;

  const getBannerMessage = () => {
    if (isOffline) {
        return 'Trabajando sin conexión. Tus cambios se guardarán localmente.';
    }
    if (pendingWrites > 0) {
        return `Sincronizando ${pendingWrites} cambio${pendingWrites > 1 ? 's' : ''}...`;
    }
    return 'Error de conexión con el servidor. Algunas funciones pueden estar limitadas.';
  }

  return (
    <div
      role="alert"
      className={cn(
        'w-full p-2 text-center text-sm flex items-center justify-center gap-4',
        'sticky top-0 z-50',
        isOffline ? 'bg-amber-600 text-white' : 'bg-destructive text-destructive-foreground'
      )}
    >
      {isOffline ? <WifiOff className="h-5 w-5" /> : <UploadCloud className="h-5 w-5" />}
      <span>{getBannerMessage()}</span>
      <Button
        variant="secondary"
        size="sm"
        className="h-7"
        onClick={handleRetry}
      >
        {pendingWrites > 0 ? 'Sincronizar Ahora' : 'Reintentar'}
      </Button>
    </div>
  );
}
