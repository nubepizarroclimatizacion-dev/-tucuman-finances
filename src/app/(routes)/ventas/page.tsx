'use client';
import { useState, useEffect, useCallback } from 'react';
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
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { format, parse } from 'date-fns';
import { es } from 'date-fns/locale';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { PresupuestoMensual } from '@/lib/schemas';
import { formatMoneyEs, parseMoneyLoose } from '@/utils/money';
import { ymToId } from '@/lib/utils/ids';
import { useToast } from '@/hooks/use-toast';

// --- API Client ---
async function apiGetResumen(limit = 12): Promise<PresupuestoMensual[]> {
  const res = await fetch(`/api/ventas?limit=${limit}`, { cache: 'no-store' });
  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new Error(errorBody.error || res.statusText || 'Error al obtener el resumen de ventas');
  }
  const data = await res.json();
  return data.items as PresupuestoMensual[];
}

async function apiSaveVentas(ym: string, ventas: number) {
  const res = await fetch('/api/ventas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ym, ventas }),
    cache: 'no-store',
  });
  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new Error(errorBody.error || res.statusText || 'Error al guardar las ventas');
  }
  return await res.json();
}


export default function VentasPage() {
  const [currentMonth, setCurrentMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [ventasInput, setVentasInput] = useState('');
  
  const [last12Budgets, setLast12Budgets] = useState<PresupuestoMensual[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  const fetchResumen = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await apiGetResumen(12);
      setLast12Budgets(data);
    } catch (e: any) {
      setError(e.message || 'No se pudo cargar el resumen de ventas.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchResumen();
  }, [fetchResumen]);
  
  useEffect(() => {
    const currentBudget = last12Budgets.find(b => b.yearMonth === currentMonth);
    const initialVentas = currentBudget?.ventas || 0;
    setVentasInput(initialVentas > 0 ? formatMoneyEs(initialVentas) : '');
  }, [currentMonth, last12Budgets]);

  const handleSave = async () => {
    const amount = parseMoneyLoose(ventasInput);
    if (amount <= 0 || isSaving) return;
    
    setIsSaving(true);
    try {
      await apiSaveVentas(currentMonth, amount);
      toast({ title: 'Guardado', description: 'Las ventas del mes se han actualizado.' });
      await fetchResumen();
    } catch (e: any) {
      toast({
        variant: 'destructive',
        title: 'Error al Guardar',
        description: e.message || 'No se pudo conectar con el servidor.',
      });
    } finally {
      setIsSaving(false);
    }
  };
  
  const formatMonthForDisplay = (yearMonth: string) => {
    try {
      const date = parse(yearMonth, 'yyyy-MM', new Date());
      return format(date, 'MMMM yyyy', { locale: es });
    } catch (e) {
      return yearMonth;
    }
  };
  
  const handleRowClick = (budget: PresupuestoMensual) => {
    setCurrentMonth(budget.yearMonth);
  }

  const isValidForSave = parseMoneyLoose(ventasInput) > 0 && !!currentMonth && !isSaving;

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
                type="text"
                inputMode="numeric"
                pattern="[0-9.,]*"
                autoComplete="off"
                placeholder="1.500.000"
                value={ventasInput}
                onChange={(e) => setVentasInput(e.target.value)}
                onBlur={(e) => {
                    const parsed = parseMoneyLoose(e.target.value);
                    if (parsed > 0) {
                        setVentasInput(formatMoneyEs(parsed));
                    }
                }}
                onFocus={(e) => {
                    const parsed = parseMoneyLoose(e.target.value);
                    setVentasInput(parsed > 0 ? String(parsed) : '');
                }}
                disabled={isSaving}
                aria-invalid={!isValidForSave && !!ventasInput}
              />
               {parseMoneyLoose(ventasInput) <= 0 && !!ventasInput && (
                <p className="text-xs text-muted-foreground">
                  Ingrese un número entero positivo (sin $).
                </p>
              )}
            </div>
          </CardContent>
          <CardFooter>
            <Button onClick={handleSave} className="w-full" disabled={!isValidForSave}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isSaving ? 'Guardando...' : 'Guardar Ventas'}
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
            {error && (
                <Alert variant="destructive" className="mb-4">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Error de Conexión</AlertTitle>
                    <AlertDescription>
                        {error}
                        <Button variant="link" className="p-0 h-auto ml-2" onClick={fetchResumen}>Reintentar</Button>
                    </AlertDescription>
                </Alert>
            )}
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mes</TableHead>
                  <TableHead className="text-right">Ventas</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={index}>
                      <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-32 float-right" /></TableCell>
                    </TableRow>
                  ))
                ) : last12Budgets.length > 0 ? (
                  last12Budgets.map((budget) => (
                    <TableRow key={budget.yearMonth} onClick={() => handleRowClick(budget)} className="cursor-pointer hover:bg-muted/50">
                      <TableCell className="font-medium capitalize">{formatMonthForDisplay(budget.yearMonth)}</TableCell>
                      <TableCell className="text-right">{formatMoneyEs(budget.ventas)}</TableCell>
                    </TableRow>
                  ))
                ) : (
                   !error && (
                     <TableRow>
                        <TableCell colSpan={3} className="text-center h-24 text-muted-foreground">
                            No hay datos de ventas mensuales.
                        </TableCell>
                    </TableRow>
                   )
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
