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
import { Button } from '@/components/ui/button';
import { FileUp, MoreHorizontal, PlusCircle } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { formatAR } from '@/utils/dates';

export const runtime = 'nodejs';
export const revalidate = 0;

const ventas = [
  { id: '1', fechaTS: new Date('2025-08-25T12:00:00'), amount: 50000, cliente: 'Cliente A', notas: 'Venta de mostrador' },
  { id: '2', fechaTS: new Date('2025-08-25T12:00:00'), amount: 120000, cliente: 'Cliente B', notas: 'Pedido online' },
  { id: '3', fechaTS: new Date('2025-08-24T12:00:00'), amount: 75000, cliente: 'Cliente C', notas: '' },
  { id: '4', fechaTS: new Date('2025-08-23T12:00:00'), amount: 25000, cliente: 'Consumidor Final', notas: '' },
];

export default function VentasPage() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
            <div>
                <CardTitle>Registro de Ventas</CardTitle>
                <CardDescription>
                Añade, edita o importa tus ventas diarias o mensuales.
                </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline">
                <FileUp className="mr-2 h-4 w-4" />
                Importar CSV
              </Button>
              <Button>
                <PlusCircle className="mr-2 h-4 w-4" />
                Nueva Venta
              </Button>
            </div>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Fecha</TableHead>
              <TableHead>Cliente</TableHead>
              <TableHead>Notas</TableHead>
              <TableHead className="text-right">Importe</TableHead>
              <TableHead>
                <span className="sr-only">Acciones</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ventas.map((v) => (
              <TableRow key={v.id}>
                <TableCell>{formatAR(v.fechaTS, 'dd/MM/yyyy')}</TableCell>
                <TableCell className="font-medium">{v.cliente || '-'}</TableCell>
                <TableCell className="text-muted-foreground">{v.notas || '-'}</TableCell>
                <TableCell className="text-right">
                  ${v.amount.toLocaleString('es-AR')}
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button aria-haspopup="true" size="icon" variant="ghost">
                        <MoreHorizontal className="h-4 w-4" />
                        <span className="sr-only">Toggle menu</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                      <DropdownMenuItem>Editar</DropdownMenuItem>
                      <DropdownMenuItem>Eliminar</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
