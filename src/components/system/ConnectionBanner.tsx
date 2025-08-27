
'use client';
import { useEffect, useState } from 'react';
import { outbox } from '@/lib/offline/outbox';
import { forceReconnect } from '@/lib/firebase-client';
import { WifiOff, UploadCloud } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function ConnectionBanner() {
  const [pending, setPending] = useState<number>(0);
  const [isOffline, setIsOffline] = useState<boolean>(typeof navigator !== "undefined" ? !navigator.onLine : false);
  const { toast } = useToast();

  useEffect(() => {
    const unsub = outbox.subscribe((queue) => setPending(queue.length));
    
    const onOnline = async () => {
      setIsOffline(false);
      toast({ title: 'Conexión restablecida', description: 'Sincronizando datos pendientes...' });
      await outbox.flush();
      await forceReconnect();
    };

    const onOffline = () => setIsOffline(true);
    
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    
    return () => {
      unsub();
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [toast]);
  
  const handleRetry = async () => {
    toast({ title: 'Sincronizando...', description: 'Forzando la sincronización de datos pendientes.' });
    try {
      await outbox.flush();
    } catch {}
    try {
      await forceReconnect?.();
    } catch {}
  };


  const visible = isOffline || pending > 0;

  if (!visible) return null;

  return (
    <div className={cn(
        "w-full p-2 text-center text-sm flex items-center justify-center gap-4 sticky top-0 z-50",
        isOffline ? "bg-amber-600 text-white" : "bg-blue-600 text-white"
    )}>
       {isOffline ? <WifiOff className="h-5 w-5" /> : <UploadCloud className="h-5 w-5" />}
       <span>
        {isOffline ? "Trabajando sin conexión. Tus cambios se guardarán localmente." : "Sincronizando operaciones pendientes."}
        {pending > 0 && <span className="ml-2 font-bold">({pending} pendiente{pending > 1 ? 's' : ''})</span>}
      </span>
      <Button
        variant="secondary"
        size="sm"
        className="h-7"
        onClick={handleRetry}
      >
        Sincronizar Ahora
      </Button>
    </div>
  );
}
