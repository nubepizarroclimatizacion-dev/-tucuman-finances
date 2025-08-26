import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';

export const runtime = 'nodejs';
export const revalidate = 0;

const presupuestos = [
  { categoria: 'Alimentos', presupuestado: 80000, gastado: 55000 },
  { categoria: 'Transporte', presupuestado: 30000, gastado: 32000 },
  { categoria: 'Entretenimiento', presupuestado: 25000, gastado: 18000 },
  { categoria: 'Vivienda', presupuestado: 200000, gastado: 195000 },
  { categoria: 'Salud', presupuestado: 15000, gastado: 7500 },
  { categoria: 'Otros', presupuestado: 20000, gastado: 5000 },
];

export default function PresupuestoMensualPage() {
  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
            <div className="flex items-center justify-between">
                <div>
                    <CardTitle>Presupuesto Mensual</CardTitle>
                    <CardDescription>
                        Define y controla tus límites de gasto por categoría.
                    </CardDescription>
                </div>
                <Button>Editar Presupuestos</Button>
            </div>
        </CardHeader>
        <CardContent className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {presupuestos.map((p) => {
                const porcentaje = (p.gastado / p.presupuestado) * 100;
                return (
                    <Card key={p.categoria}>
                        <CardHeader>
                        <CardTitle className='text-lg'>{p.categoria}</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                        <Progress value={porcentaje} />
                        <div className="text-sm text-muted-foreground flex justify-between">
                            <span>Gastado: ${p.gastado.toLocaleString('es-AR')}</span>
                            <span>Total: ${p.presupuestado.toLocaleString('es-AR')}</span>
                        </div>
                        {porcentaje > 100 && (
                            <p className="text-sm font-medium text-destructive">
                                Te excediste por $
                                {(p.gastado - p.presupuestado).toLocaleString('es-AR')}
                            </p>
                        )}
                        </CardContent>
                    </Card>
                );
            })}
        </CardContent>
      </Card>
    </div>
  );
}
