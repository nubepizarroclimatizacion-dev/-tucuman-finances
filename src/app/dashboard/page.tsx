
'use server';
import { DollarSign, ShoppingCart, TrendingUp, Landmark, CalendarClock, AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import PaymentsBar from '@/components/charts/PaymentsBar.client';
import { cn } from '@/lib/utils';


const chartData = [
    { label: "Enero", total: 450000 },
    { label: "Febrero", total: 620000 },
    { label: "Marzo", total: 580000 },
    { label: "Abril", total: 710000 },
    { label: "Mayo", total: 650000 },
    { label: "Junio", total: 820000 },
];

// This should come from a server-side fetch to compromisosDiarios
const kpiData = {
  pagosHoy: { plan: 45000, pagado: 0 },
  pagos7dias: { plan: 180500, pagado: 25000 },
  pagos30dias: { plan: 730800, pagado: 210200 },
  pagosMesRealizados: 410200,
  compromisosMes: { plan: 620150.20, pagado: 410200 },
}


export default async function DashboardPage() {
  const gapHoy = kpiData.pagosHoy.plan - kpiData.pagosHoy.pagado;
  
  return (
    <div className="flex flex-col gap-6">
      {/* KPIs */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ventas del Mes</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">$1,250,430.00</div>
            <p className="text-xs text-muted-foreground">+15.2% vs mes anterior</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Presupuesto Compras</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">$875,301.00</div>
            <p className="text-xs text-muted-foreground">70% de las ventas</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Compromisos del Mes</CardTitle>
            <Landmark className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${kpiData.compromisosMes.plan.toLocaleString('es-AR')}</div>
            <p className="text-xs text-muted-foreground">Total Planificado</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Disponible Compras</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">$255,150.80</div>
            <p className="text-xs text-muted-foreground">Presupuesto - Compromisos</p>
          </CardContent>
        </Card>
      </div>

      {/* Payment Projections */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
         <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pagos Hoy</CardTitle>
            <AlertTriangle className={cn("h-4 w-4", gapHoy > 0 ? "text-red-500" : "text-muted-foreground")} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${kpiData.pagosHoy.plan.toLocaleString('es-AR')}</div>
            <p className="text-xs text-muted-foreground">
              {gapHoy > 0 
                ? `Quedan $${gapHoy.toLocaleString('es-AR')} por pagar`
                : 'Día cumplido'
              }
            </p>
          </CardContent>
        </Card>
         <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pagos Próx. 7 Días</CardTitle>
            <CalendarClock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${kpiData.pagos7dias.plan.toLocaleString('es-AR')}</div>
            <p className="text-xs text-muted-foreground">Planificado</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pagos Próx. 30 Días</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${kpiData.pagos30dias.plan.toLocaleString('es-AR')}</div>
            <p className="text-xs text-muted-foreground">Planificado</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pagos del Mes (Cumplido)</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${kpiData.compromisosMes.pagado.toLocaleString('es-AR')}</div>
            <p className="text-xs text-muted-foreground">Pagos ya realizados</p>
          </CardContent>
        </Card>
      </div>

      {/* Monthly Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Proyección de Pagos Mensual</CardTitle>
        </CardHeader>
        <CardContent className="pl-2">
           <PaymentsBar data={chartData} />
        </CardContent>
      </Card>
    </div>
  );
}
