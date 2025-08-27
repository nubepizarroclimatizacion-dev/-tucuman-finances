'use client';
import { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';
import { db } from '@/lib/firebase-client';
import {
  collection,
  query,
  orderBy,
  limit,
} from 'firebase/firestore';
import { safeOnSnapshot } from '@/lib/realtime/safe-on-snapshot';
import { PresupuestoMensual } from '@/lib/schemas';
import { format, parse } from 'date-fns';
import { es } from 'date-fns/locale';
import { Skeleton } from '@/components/ui/skeleton';
import { useVentas } from '@/hooks/useVentas';

export default function VentasPage() {
  const [currentMonth, setCurrentMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [ventasInput, setVentasInput] = useState('');
  
  const {
    presupuesto,
    loading: loadingPresupuesto,
    error: errorPresupuesto,
    saveVentas,
  } = useVentas(currentMonth);

  const [last12Budgets, setLast12Budgets] = useState<PresupuestoMensual[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  // Effect for fetching historical data
  useEffect(() => {
    if (!db) {
      setLoadingHistory(false);
      return;
    }
    const q = query(
      collection(db, 'presupuestoMensual'),
      orderBy('yearMonth', 'desc'),
      limit(12)
    );
    const unsubscribe = safeOnSnapshot(q, (snapshot) => {
      const budgets = snapshot.docs.map((doc: any) => ({
        yearMonth: doc.id,
        ...doc.data(),
      }));
      setLast12Budgets(budgets);
      setLoadingHistory(false);
    }, () => {
      setLoadingHistory(false);
    });

    return () => unsubscribe && unsubscribe();
  }, []);
  
  // Effect to update input when data loads or month changes
  useEffect(() => {
    if (presupuesto) {
      setVentasInput(presupuesto.ventas?.toString() || '');
    } else {
       setVentasInput('');
    }
  }, [presupuesto, currentMonth]);

  const handleSave = async () => {
    const amount = parseFloat(ventasInput);
    if (isNaN(amount) || amount < 0) {
      toast({
        variant: 'destructive',
        title: 'Monto inválido',
        description: 'El monto de ventas debe ser un número positivo.',
      });
      return;
    }
    await saveVentas(amount);
  };
  
  const formatCurrency = (value: number | undefined) => {
    if (typeof value !== 'number') return '$0.00';
    return `$${value.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const formatMonth = (yearMonth: string) => {
    try {
      const date = parse(yearMonth, 'yyyy-MM', new Date());
      return format(date, 'MMMM yyyy', { locale: es });
    } catch (e) {
      return yearMonth;
    }
  };
  
  const handleRowClick = (yearMonth: string) => {
    setCurrentMonth(yearMonth);
    const selected = last12Budgets.find(b => b.yearMonth === yearMonth);
    setVentasInput(selected?.ventas?.toString() || '');
  }

  return (
    <div className="grid gap-6 md:grid-cols-3">
      <div className="md:col-span-1">
        <Card>
          <CardHeader>
            <CardTitle>Cargar Ventas del Mes</CardTitle>
            <CardDescription>
              Ingrese el monto total de ventas para un mes específico.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="month">Mes</Label>
              <Input
                id="month"
                type="month"
                value={currentMonth}
                onChange={(e) => setCurrentMonth(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="amount">Ventas del Mes</Label>
              <Input
                id="amount"
                type="number"
                placeholder="1500000"
                value={ventasInput}
                onChange={(e) => setVentasInput(e.target.value)}
                disabled={loadingPresupuesto}
              />
            </div>
          </CardContent>
          <CardFooter>
            <Button onClick={handleSave} className="w-full" disabled={!ventasInput || loadingPresupuesto}>
              Guardar Ventas
            </Button>
          </CardFooter>
        </Card>
      </div>

      <div className="md:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle>Resumen de Ventas Mensuales</CardTitle>
            <CardDescription>
              Últimos 12 meses registrados. Haga clic en una fila para editar.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mes</TableHead>
                  <TableHead className="text-right">Ventas</TableHead>
                  <TableHead className="text-right">Presup. Compras</TableHead>
                  <TableHead className="text-right">Disponible</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loadingHistory ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={index}>
                      <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-32 float-right" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-32 float-right" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-32 float-right" /></TableCell>
                    </TableRow>
                  ))
                ) : last12Budgets.length > 0 ? (
                  last12Budgets.map((budget) => (
                    <TableRow key={budget.yearMonth} onClick={() => handleRowClick(budget.yearMonth)} className="cursor-pointer hover:bg-muted/50">
                      <TableCell className="font-medium capitalize">{formatMonth(budget.yearMonth)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(budget.ventas)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(budget.presupuestoCompras)}</TableCell>
                      <TableCell className="text-right font-bold text-primary">{formatCurrency(budget.disponibleCompras)}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center h-24 text-muted-foreground">
                      No hay datos de ventas mensuales.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
