'use client';
import { useState, useEffect, useMemo } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  startOfMonth,
  endOfMonth,
  format,
  addMonths,
  subMonths,
} from 'date-fns';
import { es } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, HelpCircle } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { db } from '@/lib/firebase-client';
import {
  collection,
  query,
  where,
  Timestamp,
  doc,
} from 'firebase/firestore';
import { safeOnSnapshot } from '@/lib/realtime/safe-on-snapshot';
import {
  SettingsGlobal,
  PresupuestoMensual,
  CompromisoDiario,
  Presupuesto,
} from '@/lib/schemas';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';

const formatCurrency = (value: number) => {
  return `$${value.toLocaleString('es-AR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
};

export default function PresupuestoPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [settings, setSettings] = useState<SettingsGlobal | null>(null);
  const [presupuestoMensual, setPresupuestoMensual] =
    useState<PresupuestoMensual | null>(null);
  const [compromisosMes, setCompromisosMes] = useState(0);
  const [comprasMes, setComprasMes] = useState(0);
  const [includeOnlyAuthorized, setIncludeOnlyAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);

  const yearMonth = format(currentDate, 'yyyy-MM');
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);

  // Fetch settings
  useEffect(() => {
    if (!db) {
      return;
    }
    const settingsRef = doc(db, 'settings', 'global');
    const unsubscribe = safeOnSnapshot(settingsRef, (docSnap: any) => {
      if (docSnap.exists()) {
        setSettings(docSnap.data() as SettingsGlobal);
      } else {
        setSettings(null); // Explicitly set to null if not found
      }
    });
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // Fetch data for the selected month
  useEffect(() => {
    if (!db) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsubscribes: (() => void)[] = [];

    // Presupuesto Mensual (Ventas)
    const budgetRef = doc(db, 'presupuestoMensual', yearMonth);
    unsubscribes.push(
      safeOnSnapshot(budgetRef, (docSnap: any) => {
        if (docSnap.exists()) {
          setPresupuestoMensual(docSnap.data() as PresupuestoMensual);
        } else {
          setPresupuestoMensual(null);
        }
      })
    );

    // Compromisos del Mes
    const compromisosQuery = query(
      collection(db, 'compromisosDiarios'),
      where('dateTS', '>=', Timestamp.fromDate(monthStart)),
      where('dateTS', '<=', Timestamp.fromDate(monthEnd))
    );
    unsubscribes.push(
      safeOnSnapshot(compromisosQuery, (snapshot: any) => {
        const totalPlan = snapshot.docs.reduce(
          (sum: number, doc: any) => sum + (doc.data() as CompromisoDiario).plan,
          0
        );
        setCompromisosMes(totalPlan);
      })
    );

    // Compras del Mes
    let comprasQuery;
    if (includeOnlyAuthorized) {
      comprasQuery = query(
        collection(db, 'presupuestos'),
        where('fechaPedidoTS', '>=', Timestamp.fromDate(monthStart)),
        where('fechaPedidoTS', '<=', Timestamp.fromDate(monthEnd)),
        where('autorizacion', 'in', ['AUTORIZADO', 'FACTURADO'])
      );
    } else {
      comprasQuery = query(
        collection(db, 'presupuestos'),
        where('fechaPedidoTS', '>=', Timestamp.fromDate(monthStart)),
        where('fechaPedidoTS', '<=', Timestamp.fromDate(monthEnd))
      );
    }
    unsubscribes.push(
      safeOnSnapshot(comprasQuery, (snapshot: any) => {
        const totalCompras = snapshot.docs.reduce(
          (sum: number, doc: any) => sum + (doc.data() as Presupuesto).importeTotal,
          0
        );
        setComprasMes(totalCompras);
      })
    );

    Promise.all([new Promise(resolve => setTimeout(resolve, 1000))])
           .then(() => setLoading(false));

    return () => unsubscribes.forEach((unsub) => unsub && unsub());
  }, [yearMonth, includeOnlyAuthorized, monthStart, monthEnd]);

  const calculations = useMemo(() => {
    const ventasMes = presupuestoMensual?.ventas || 0;
    const porcentaje = settings?.porcentajeComprasSobreVentas || 0.8;
    const presupuestoBruto = ventasMes * porcentaje;
    const disponible = presupuestoBruto - compromisosMes;
    const saldoFinal = disponible - comprasMes;
    const porcentajeUsado =
      presupuestoBruto > 0
        ? ((presupuestoBruto - saldoFinal) / presupuestoBruto) * 100
        : 0;

    return {
      ventasMes,
      porcentaje,
      presupuestoBruto,
      disponible,
      saldoFinal,
      porcentajeUsado,
    };
  }, [presupuestoMensual, settings, compromisosMes, comprasMes]);

  const {
    ventasMes,
    porcentaje,
    presupuestoBruto,
    disponible,
    saldoFinal,
    porcentajeUsado,
  } = calculations;

  const renderCalculationRow = (
    label: string,
    value: string,
    tooltip: string,
    isBold = false,
    isPrimary = false
  ) => (
    <div className="flex items-center justify-between py-3 border-b border-dashed">
      <div className="flex items-center gap-2">
        <span
          className={cn(
            'text-muted-foreground',
            isBold && 'font-semibold text-foreground',
            isPrimary && 'text-primary'
          )}
        >
          {label}
        </span>
        <Tooltip>
          <TooltipTrigger asChild>
            <HelpCircle className="h-4 w-4 text-muted-foreground/60 cursor-help" />
          </TooltipTrigger>
          <TooltipContent>
            <p>{tooltip}</p>
          </TooltipContent>
        </Tooltip>
      </div>
      <span
        className={cn(
          'font-mono text-lg',
          isBold && 'font-bold',
          isPrimary && 'text-primary text-xl'
        )}
      >
        {value}
      </span>
    </div>
  );

  return (
    <TooltipProvider>
      <div className="flex justify-center">
        <Card className="w-full max-w-4xl">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Presupuesto Mensual</CardTitle>
                <CardDescription>
                  Cálculo automático basado en ventas, compromisos y compras.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setCurrentDate(subMonths(currentDate, 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-lg font-medium w-48 text-center capitalize">
                  {format(currentDate, 'MMMM yyyy', { locale: es })}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setCurrentDate(addMonths(currentDate, 1))}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {loading ? (
              <div className="space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-20 w-full" />
              </div>
            ) : (
            <>
              <div className="border-t pt-2 space-y-2">
                {renderCalculationRow(
                  'Ventas del Mes',
                  formatCurrency(ventasMes),
                  'Total de ventas cargadas para el mes seleccionado.'
                )}
                {renderCalculationRow(
                  `% para Compras (${(porcentaje * 100).toFixed(0)}%)`,
                  formatCurrency(presupuestoBruto),
                  'Presupuesto bruto = Ventas × Porcentaje definido en Configuración.',
                  true
                )}
                {renderCalculationRow(
                  '(−) Compromisos del Mes',
                  formatCurrency(compromisosMes),
                  'Suma del "Plan" de todos los compromisos diarios del mes.'
                )}
                 <div className="flex items-center justify-between py-3 border-b">
                     {renderCalculationRow(
                        '= Disponible para Compras',
                        formatCurrency(disponible),
                        'Lo que queda del presupuesto después de cubrir los compromisos fijos.',
                        true,
                        true
                    )}
                 </div>
                <div className="flex items-center justify-between py-3 border-b">
                   <div className="flex items-center gap-2">
                     <span className="text-muted-foreground">(−) Compras del Mes</span>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <HelpCircle className="h-4 w-4 text-muted-foreground/60 cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Suma de todas las órdenes de compra del mes. Filtre para ver solo las autorizadas o facturadas.</p>
                        </TooltipContent>
                      </Tooltip>
                   </div>
                   <div className="flex items-center gap-4">
                     <div className="flex items-center space-x-2">
                        <Switch id="filter-compras" checked={includeOnlyAuthorized} onCheckedChange={setIncludeOnlyAuthorized} />
                        <Label htmlFor="filter-compras" className="text-xs">Solo Autorizadas/Facturadas</Label>
                      </div>
                      <span className="font-mono text-lg">{formatCurrency(comprasMes)}</span>
                   </div>
                </div>

                {renderCalculationRow(
                  '= Saldo Final del Mes',
                  formatCurrency(saldoFinal),
                  'Disponible para Compras - Compras del Mes. Indica si estás dentro o fuera del presupuesto.',
                  true,
                  true
                )}
              </div>

              <div className="space-y-3 pt-4">
                <Progress
                    value={porcentajeUsado}
                    className={cn(
                        porcentajeUsado > 100 && 'bg-red-200 [&>*]:bg-red-600',
                        porcentajeUsado >= 80 && porcentajeUsado <= 100 && 'bg-amber-200 [&>*]:bg-amber-500'
                    )}
                />
                <div className="flex justify-between text-sm font-medium">
                  <span
                     className={cn(
                      'font-bold',
                      saldoFinal > 0 ? 'text-emerald-600' : 'text-red-600'
                    )}
                  >
                    {saldoFinal > 0
                      ? `SOBRANTE: ${formatCurrency(saldoFinal)}`
                      : `EXCEDIDO: ${formatCurrency(Math.abs(saldoFinal))}`}
                  </span>
                   <span className="text-muted-foreground">
                    Utilizado {porcentajeUsado.toFixed(1)}% del Presupuesto Bruto
                  </span>
                </div>
              </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </TooltipProvider>
  );
}
