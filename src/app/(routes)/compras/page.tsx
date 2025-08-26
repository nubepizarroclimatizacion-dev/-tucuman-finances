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
import { Badge } from '@/components/ui/badge';
import { PurchaseForm } from '@/components/purchase-form';
import { formatAR } from '@/utils/dates';

export const runtime = 'nodejs';
export const revalidate = 0;

const compras = [
  {
    id: '1',
    descripcion: 'Supermercado Vea',
    monto: 15230.50,
    fecha: new Date(),
    categoria: 'Alimentos',
  },
  {
    id: '2',
    descripcion: 'Netflix Subscription',
    monto: 2500.00,
    fecha: new Date('2024-07-10'),
    categoria: 'Suscripciones',
  },
  {
    id: '3',
    descripcion: 'Shell - Combustible',
    monto: 22000.00,
    fecha: new Date('2024-07-08'),
    categoria: 'Transporte',
  },
];

export default function ComprasPage() {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="lg:col-span-1">
        <Card>
          <CardHeader>
            <CardTitle>Registrar Compra</CardTitle>
            <CardDescription>
              Añade una nueva compra y categorízala para un mejor seguimiento.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <PurchaseForm />
          </CardContent>
        </Card>
      </div>
      <div className="lg:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle>Compras Recientes</CardTitle>
            <CardDescription>
              Un resumen de tus últimas transacciones registradas.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Descripción</TableHead>
                  <TableHead>Categoría</TableHead>
                  <TableHead>Fecha</TableHead>
                  <TableHead className="text-right">Monto</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {compras.map((compra) => (
                  <TableRow key={compra.id}>
                    <TableCell className="font-medium">{compra.descripcion}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{compra.categoria}</Badge>
                    </TableCell>
                    <TableCell>{formatAR(compra.fecha, 'dd/MM/yy')}</TableCell>
                    <TableCell className="text-right">
                      ${compra.monto.toLocaleString('es-AR')}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
