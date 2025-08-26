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

export const runtime = 'nodejs';
export const revalidate = 0;

const compromisos = [
  { id: '1', descripcion: 'Alquiler Departamento', monto: 180000, vence: '5 de cada mes', estado: 'Pendiente' },
  { id: '2', descripcion: 'Factura de Luz - EDET', monto: 15000, vence: '15 de cada mes', estado: 'Pendiente' },
  { id: '3', descripcion: 'Internet - Fibertel', monto: 12500, vence: '10 de cada mes', estado: 'Pagado' },
  { id: '4', descripcion: 'Gimnasio', monto: 18000, vence: '1 del mes', estado: 'Pagado' },
];

export default function CompromisosPage() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
            <div>
                <CardTitle>Compromisos Financieros</CardTitle>
                <CardDescription>
                Seguimiento de facturas, suscripciones y gastos recurrentes.
                </CardDescription>
            </div>
            <Button>Agregar Compromiso</Button>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Descripción</TableHead>
              <TableHead>Vencimiento</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Monto</TableHead>
              <TableHead>
                <span className="sr-only">Acciones</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {compromisos.map((c) => (
              <TableRow key={c.id}>
                <TableCell className="font-medium">{c.descripcion}</TableCell>
                <TableCell>{c.vence}</TableCell>
                <TableCell>
                  <Badge variant={c.estado === 'Pagado' ? 'default' : 'destructive'}>
                    {c.estado}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  ${c.monto.toLocaleString('es-AR')}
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
