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
  doc,
  setDoc,
  query,
  orderBy,
  limit,
  serverTimestamp,
  getDoc,
} from 'firebase/firestore';
import { safeOnSnapshot } from '@/lib/realtime/safe-on-snapshot';
import { PresupuestoMensual, SettingsGlobal } from '@/lib/schemas';
import { format, parse } from 'date-fns';
import { es } from 'date-fns/locale';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Terminal } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

export default function VentasPage() {
  const [currentMonth, setCurrentMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [ventasAmount, setVentasAmount] = useState('');
  const [monthlyBudgets, setMonthlyBudgets] = useState<PresupuestoMensual[]>([]);
  const [settings, setSettings] = useState<SettingsGlobal | null>(null);
  const [loading, setLoading] = useState(true);
  const [settingsFound, setSettingsFound] = useState(true);

  // Fetch settings
  useEffect(() => {
    if (!db) return;
    const settingsRef = doc(db, 'settings', 'global');
    const unsubscribe = safeOnSnapshot(settingsRef, (docSnap: any) => {
      if (docSnap.exists()) {
        setSettings(docSnap.data() as SettingsGlobal);
        setSettingsFound(true);
      } else {
        setSettings(null);
        setSettingsFound(false);
      }
    }, (error: Error) => {
      console.error("Error fetching settings, using defaults.", error);
      setSettings(null);
      setSettingsFound(false);
    });
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // Fetch last 12 monthly budgets
  useEffect(() => {
    if (!db) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const budgetsQuery = query(
      collection(db, 'presupuestoMensual'),
      orderBy('yearMonth', 'desc'),
      limit(12)
    );

    const unsubscribe = safeOnSnapshot(budgetsQuery, (snapshot: any) => {
      const budgets: PresupuestoMensual[] = [];
      snapshot.forEach((doc: any) => {
        budgets.push({ yearMonth: doc.id, ...doc.data() } as PresupuestoMensual);
      });
      setMonthlyBudgets(budgets);
      setLoading(false);
    }, (error: Error) => {
        console.error("Error fetching monthly budgets: ", error);
        setLoading(false);
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // Effect to update form when a month is selected from the table
  useEffect(() => {
    const selectedBudget = monthlyBudgets.find(b => b.yearMonth === currentMonth);
    if (selectedBudget) {
      setVentasAmount(selectedBudget.ventas.toString());
    } else {
      setVentasAmount('');
    }
  }, [currentMonth, monthlyBudgets]);

  const handleSave = async () => {
    if (!db) return;
    const effectiveSettings = settings || { porcentajeComprasSobreVentas: 0.8 };

    if (!currentMonth || !ventasAmount) {
      toast({
        variant: 'destructive',
        title: 'Error de validación',
        description: 'Por favor, complete el mes y el monto de ventas.',
      });
      return;
    }

    const ventas = parseFloat(ventasAmount);
    if (isNaN(ventas) || ventas < 0) {
      toast({
        variant: 'destructive',
        title: 'Monto inválido',
        description: 'El monto de ventas debe ser un número positivo.',
      });
      return;
    }

    try {
      const budgetRef = doc(db, 'presupuestoMensual', currentMonth);
      const existingDoc = await getDoc(budgetRef);
      const existingData = existingDoc.exists() ? existingDoc.data() : {};

      const presupuestoCompras = ventas * effectiveSettings.porcentajeComprasSobreVentas;
      const usadoCompromisos = existingData.usadoCompromisos || 0;
      const usadoProyeccionCompras = existingData.usadoProyeccionCompras || 0;
      const disponibleCompras = presupuestoCompras - (usadoCompromisos + usadoProyeccionCompras);

      const dataToSave: Partial<PresupuestoMensual> = {
        yearMonth: currentMonth,
        ventas,
        presupuestoCompras,
        disponibleCompras,
        usadoCompromisos,
        usadoProyeccionCompras,
        actualizadoAt: serverTimestamp() as any,
      };

      await setDoc(budgetRef, dataToSave, { merge: true });

      toast({
        title: 'Ventas guardadas',
        description: `Las ventas para ${currentMonth} se guardaron correctamente.`,
      });
    } catch (error) {
      console.error("Error saving monthly budget: ", error);
      toast({
        variant: 'destructive',
        title: 'Error al guardar',
        description: 'Hubo un problema al guardar los datos.',
      });
    }
  };

  const formatCurrency = (value: number) => {
    return `$${(value || 0).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };
  
  const formatMonth = (yearMonth: string) => {
    try {
      const date = parse(yearMonth, 'yyyy-MM', new Date());
      return format(date, 'MMMM yyyy', { locale: es });
    } catch (e) {
      return yearMonth;
    }
  };
  
  const handleSeed = async () => {
    try {
      const response = await fetch('/api/seed-settings', { method: 'POST' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Failed to seed');
      toast({
        title: "Configuración Creada",
        description: "La configuración global ha sido inicializada.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error al Inicializar",
        description: error.message,
      });
    }
  };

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
            {!settingsFound && (
               <Alert variant="destructive">
                  <Terminal className="h-4 w-4" />
                  <AlertTitle>Falta configuración global</AlertTitle>
                  <AlertDescription>
                    No se encontraron las configuraciones. 
                    <Button variant="link" className="p-0 h-auto ml-1" onClick={handleSeed}>
                      Inicializar ahora
                    </Button> para continuar.
                  </AlertDescription>
              </Alert>
            )}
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
                value={ventasAmount}
                onChange={(e) => setVentasAmount(e.target.value)}
              />
            </div>
          </CardContent>
          <CardFooter>
            <Button onClick={handleSave} className="w-full" disabled={!ventasAmount}>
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
                {loading ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={index}>
                      <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-32 float-right" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-32 float-right" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-32 float-right" /></TableCell>
                    </TableRow>
                  ))
                ) : monthlyBudgets.length > 0 ? (
                  monthlyBudgets.map((budget) => (
                    <TableRow key={budget.yearMonth} onClick={() => setCurrentMonth(budget.yearMonth)} className="cursor-pointer hover:bg-muted/50">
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
