// src/app/dashboard/page.tsx
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import PaymentsBar from '@/components/charts/PaymentsBar.client';
import { formatAR } from '@/utils/dates';

export const runtime = 'nodejs';
export const revalidate = 0;

// Mock data, in a real app this would come from a data source
const upcomingPayments = [
  {
    id: '1',
    proveedorNombre: 'Proveedor A',
    nroPedido: 'P-00123',
    vencimiento: new Date('2025-08-25T12:00:00'),
    importe: 50000,
  },
  {
    id: '2',
    proveedorNombre: 'Proveedor B',
    nroPedido: 'P-00124',
    vencimiento: new Date('2025-08-28T12:00:00'),
    importe: 75500,
  },
  {
    id: '3',
    proveedorNombre: 'Proveedor C',
    nroPedido: 'P-00125',
    vencimiento: new Date('2025-09-02T12:00:00'),
    importe: 120000,
  },
];

const weeklySpending = [
  { label: 'Semana 1', total: 150000 },
  { label: 'Semana 2', total: 220500 },
  { label: 'Semana 3', total: 89000 },
  { label: 'Semana 4', total: 310200 },
];

export default function DashboardPage() {
  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Gastos de la Semana</CardTitle>
          <CardDescription>
            Total de gastos por semana del mes actual.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <PaymentsBar data={weeklySpending} />
        </CardContent>
      </Card>
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Próximos Vencimientos</CardTitle>
          <CardDescription>
            Pagos programados para los próximos 15 días.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Proveedor</TableHead>
                <TableHead>Vencimiento</TableHead>
                <TableHead className="text-right">Importe</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {upcomingPayments.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">
                    {p.proveedorNombre}
                  </TableCell>
                  <TableCell>{formatAR(p.vencimiento, 'dd/MM/yy')}</TableCell>
                  <TableCell className="text-right">
                    ${p.importe.toLocaleString('es-AR')}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
