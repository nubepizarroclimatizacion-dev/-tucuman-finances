
'use server';
import { DollarSign, ShoppingCart, TrendingUp, Landmark, CalendarClock, AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import PaymentsBar from '@/components/charts/PaymentsBar.client';


const chartData = [
    { label: "Enero", total: 450000 },
    { label: "Febrero", total: 620000 },
    { label: "Marzo", total: 580000 },
    { label: "Abril", total: 710000 },
    { label: "Mayo", total: 650000 },
    { label: "Junio", total: 820000 },
];

export default async function DashboardPage() {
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
            <div className="text-2xl font-bold">$620,150.20</div>
            <p className="text-xs text-muted-foreground">Cheques, servicios, impuestos</p>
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
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">$45,000.00</div>
            <p className="text-xs text-muted-foreground">2 compromisos vencen hoy</p>
          </CardContent>
        </Card>
         <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pagos Próx. 7 Días</CardTitle>
            <CalendarClock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">$180,500.00</div>
            <p className="text-xs text-muted-foreground">5 compromisos</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pagos Próx. 30 Días</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">$730,800.00</div>
            <p className="text-xs text-muted-foreground">12 compromisos + cuotas</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pagos del Mes</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">$410,200.00</div>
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

    