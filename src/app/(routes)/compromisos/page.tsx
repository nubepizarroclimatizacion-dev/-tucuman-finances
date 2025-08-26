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

const compromisos = [
  { id: '1', proveedor: 'AFIP', tipoPago: 'impuesto', importe: 210000, fechaVencTS: new Date('2025-08-20T12:00:00'), estado: 'pagado' },
  { id: '2', proveedor: 'EDET S.A.', tipoPago: 'servicio', importe: 45000, fechaVencTS: new Date('2025-08-25T12:00:00'), estado: 'pendiente' },
  { id: '3', proveedor: 'Proveedor A', tipoPago: 'cheque', nroCheque: '50123456', importe: 120000, fechaVencTS: new Date('2025-09-05T12:00:00'), estado: 'pendiente' },
  { id: '4', proveedor: 'Alquiler Oficina', tipoPago: 'transferencia', importe: 350000, fechaVencTS: new Date('2025-09-10T12:00:00'), estado: 'pendiente' },
];

export default function CompromisosPage() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
            <div>
                <CardTitle>Compromisos de Pago</CardTitle>
                <CardDescription>
                Cheques, servicios, impuestos y otros pagos asumidos.
                </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline">
                <FileUp className="mr-2 h-4 w-4" />
                Importar CSV
              </Button>
              <Button>
                <PlusCircle className="mr-2 h-4 w-4" />
                Nuevo Compromiso
              </Button>
            </div>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Proveedor / Concepto</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Vencimiento</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Importe</TableHead>
              <TableHead>
                <span className="sr-only">Acciones</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {compromisos.map((c) => (
              <TableRow key={c.id}>
                <TableCell className="font-medium">
                  {c.proveedor}
                  {c.tipoPago === 'cheque' && <span className="text-muted-foreground text-xs block">Cheque #{c.nroCheque}</span>}
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{c.tipoPago}</Badge>
                </TableCell>
                <TableCell>{formatAR(c.fechaVencTS, 'dd/MM/yyyy')}</TableCell>
                <TableCell>
                  <Badge variant={c.estado === 'pagado' ? 'default' : 'destructive'}>
                    {c.estado}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  ${c.importe.toLocaleString('es-AR')}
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
                      <DropdownMenuItem>Marcar como Pagado</DropdownMenuItem>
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
