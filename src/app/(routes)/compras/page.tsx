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
import { Button } from '@/components/ui/button';
import { MoreHorizontal } from 'lucide-react';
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

// Mock data based on the new schema for "presupuestos" (Purchases/Budgets)
const presupuestos = [
  {
    id: '1',
    proveedorNombre: 'Proveedor A',
    nroPedido: 'P-00123',
    fechaPedidoTS: new Date('2025-08-25T12:00:00'),
    importeTotal: 100000,
    condicionPago: '30/60 DIAS',
    estado: 'PENDIENTE DE FACTURAR',
    prioridad: 'NORMAL',
    autorizacion: 'AUTORIZADO',
  },
  {
    id: '2',
    proveedorNombre: 'Proveedor B',
    nroPedido: 'P-00124',
    fechaPedidoTS: new Date('2025-08-20T12:00:00'),
    importeTotal: 75500,
    condicionPago: '30 DIAS',
    estado: 'FACTURADO',
    prioridad: 'URGENTE',
    autorizacion: 'AUTORIZADO',
  },
    {
    id: '3',
    proveedorNombre: 'Proveedor C',
    nroPedido: 'P-00125',
    fechaPedidoTS: new Date('2025-08-18T12:00:00'),
    importeTotal: 250000,
    condicionPago: '30/60/90 DIAS',
    estado: 'COTIZANDO',
    prioridad: 'NORMAL',
    autorizacion: 'NEGOCIAR PLAZOS',
  },
];

export default function ComprasPage() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Gestión de Compras</CardTitle>
            <CardDescription>
              Presupuestos y facturas de proveedores.
            </CardDescription>
          </div>
          <Button>Nuevo Presupuesto</Button>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Proveedor</TableHead>
              <TableHead>Nº Pedido</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead>Cond. Pago</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Autorización</TableHead>
              <TableHead className="text-right">Importe</TableHead>
              <TableHead>
                <span className="sr-only">Acciones</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {presupuestos.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="font-medium">{p.proveedorNombre}</TableCell>
                <TableCell>{p.nroPedido}</TableCell>
                <TableCell>{formatAR(p.fechaPedidoTS, 'dd/MM/yy')}</TableCell>
                <TableCell>{p.condicionPago}</TableCell>
                <TableCell>
                  <Badge variant="secondary">{p.estado}</Badge>
                </TableCell>
                <TableCell>
                   <Badge variant={
                    p.autorizacion === 'AUTORIZADO' ? 'default' : 
                    p.autorizacion === 'NEGOCIAR PLAZOS' ? 'outline' : 'destructive'
                  }>
                    {p.autorizacion}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  ${p.importeTotal.toLocaleString('es-AR')}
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
                      <DropdownMenuItem>Ver Proyección</DropdownMenuItem>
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
