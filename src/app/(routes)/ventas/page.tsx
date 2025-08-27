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
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useVentas } from '@/hooks/useVentas';
import { format, parse } from 'date-fns';
import { es } from 'date-fns/locale';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { PresupuestoMensual } from '@/lib/schemas';
import { formatMoneyEs, parseMoneyLoose } from '@/utils/money';


export default function VentasPage() {
  const [currentMonth, setCurrentMonth] = useState(format(new Date(), 'yyyy-MM'));
  // Use a string state to hold the raw input value
  const [ventasInput, setVentasInput] = useState('');
  
  const {
    last12Budgets,
    isLoading,
    isSaving,
    error,
    saveVentas,
    retry,
  } = useVentas();
  
  // Effect to update input when data loads or month changes
  useEffect(() => {
    // Find the budget for the current selected month from the loaded list
    const currentBudget = last12Budgets.find(b => b.yearMonth === currentMonth);
    if (currentBudget?.ventas) {
      // Format the number for display, but keep the underlying state as a string
      setVentasInput(formatMoneyEs(currentBudget.ventas));
    } else {
      setVentasInput('');
    }
  }, [currentMonth, last12Budgets]);

  const handleSave = async () => {
    const amount = parseMoneyLoose(ventasInput);
    if (amount <= 0) return;
    await saveVentas(currentMonth, amount);
  };
  
  const formatMonth = (yearMonth: string) => {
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

  // Client-side validation for the save button
  const isValidForSave = parseMoneyLoose(ventasInput) > 0 && !!currentMonth;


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
                onBlur={(e) => setVentasInput(formatMoneyEs(parseMoneyLoose(e.target.value)))}
                onFocus={(e) => setVentasInput(parseMoneyLoose(e.target.value).toString())}
                disabled={isSaving}
                aria-invalid={!isValidForSave}
              />
               {!isValidForSave && (
                <p className="text-xs text-muted-foreground">
                  Ingrese un número entero (sin $).
                </p>
              )}
            </div>
          </CardContent>
          <CardFooter>
            <Button onClick={handleSave} className="w-full" disabled={!isValidForSave || isSaving}>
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
                        No se pudo cargar el resumen de ventas.
                        <Button variant="link" className="p-0 h-auto ml-2" onClick={() => retry()}>Reintentar</Button>
                    </AlertDescription>
                </Alert>
            )}
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mes</TableHead>
                  <TableHead className="text-right">Ventas</TableHead>
                  <TableHead className="text-right">Presup. Compras</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={index}>
                      <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-32 float-right" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-32 float-right" /></TableCell>
                    </TableRow>
                  ))
                ) : last12Budgets.length > 0 ? (
                  last12Budgets.map((budget) => (
                    <TableRow key={budget.yearMonth} onClick={() => handleRowClick(budget)} className="cursor-pointer hover:bg-muted/50">
                      <TableCell className="font-medium capitalize">{formatMonth(budget.yearMonth)}</TableCell>
                      <TableCell className="text-right">{formatMoneyEs(budget.ventas)}</TableCell>
                      <TableCell className="text-right font-bold text-primary">{formatMoneyEs(budget.presupuestoCompras)}</TableCell>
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
