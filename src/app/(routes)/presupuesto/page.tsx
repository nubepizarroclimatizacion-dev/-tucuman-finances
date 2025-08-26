import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

export const runtime = 'nodejs';
export const revalidate = 0;

// Mock data
const monthlyBudget = {
  yearMonth: '2025-08',
  ventas: 1250430,
  presupuestoCompras: 875301, // 70% of sales
  usadoCompromisos: 620150,
  usadoProyeccionCompras: 150000,
  disponibleCompras: 105151, // presupuesto - (compromisos + proyeccion)
};

const percentage = (monthlyBudget.usadoCompromisos + monthlyBudget.usadoProyeccionCompras) / monthlyBudget.presupuestoCompras * 100;

export default function PresupuestoPage() {
  return (
    <div className="flex justify-center">
      <Card className="w-full max-w-4xl">
        <CardHeader>
          <CardTitle>Presupuesto Mensual - Agosto 2025</CardTitle>
          <CardDescription>
            Calcula y controla tu presupuesto de compras basado en ventas y compromisos.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Sales Input */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="ventas">Ventas del Mes (Manual)</Label>
              <Input id="ventas" type="number" defaultValue={monthlyBudget.ventas.toLocaleString('es-AR')} />
            </div>
            <div className="space-y-2">
               <Label htmlFor="porcentaje">Porcentaje para Compras (%)</Label>
               <Input id="porcentaje" type="number" defaultValue="70" />
            </div>
          </div>
          
          <div className="border-t pt-6 space-y-4">
              {/* Calculated Budget */}
              <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Presupuesto de Compras (70% de Ventas)</span>
                  <span className="font-bold text-lg">${monthlyBudget.presupuestoCompras.toLocaleString('es-AR')}</span>
              </div>
              
               {/* Usage Breakdown */}
              <div className="pl-4 border-l-2 space-y-2">
                  <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">(-) Compromisos del Mes</span>
                      <span className="font-medium">${monthlyBudget.usadoCompromisos.toLocaleString('es-AR')}</span>
                  </div>
                   <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">(-) Proyección de Compras</span>
                        <Switch id="incluir-proyeccion" defaultChecked />
                      </div>
                      <span className="font-medium">${monthlyBudget.usadoProyeccionCompras.toLocaleString('es-AR')}</span>
                  </div>
              </div>

              {/* Available Budget */}
               <div className="flex justify-between items-center border-t pt-4">
                  <span className="text-lg font-bold text-primary">Disponible para Compras</span>
                  <span className="font-bold text-2xl text-primary">${monthlyBudget.disponibleCompras.toLocaleString('es-AR')}</span>
              </div>

              {/* Progress Bar */}
              <div className="space-y-2">
                <Progress value={percentage} />
                <p className="text-sm text-center text-muted-foreground">
                    Utilizado el {percentage.toFixed(2)}% del presupuesto de compras.
                </p>
              </div>
          </div>

        </CardContent>
      </Card>
    </div>
  );
}
