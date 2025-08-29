import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

export const runtime = 'nodejs';
export const revalidate = 0;

// Mock data, in a real app this would come from `settings/global`
const settings = {
  opcionesCondicionPago: [
    '0 DIAS', '7 DIAS', '15 DIAS', '15/30 DIAS', '30 DIAS', '45 DIAS',
    '30/45 DIAS', '30/60 DIAS', '30/45/60 DIAS', '30/60/90 DIAS',
    '30/60/90/120 DIAS', '30/60/90/120/150/180 DIAS', '60 DIAS',
    '60/90 DIAS', '60/90/120 DIAS', '90 DIAS', '45/60/90 DIAS',
  ],
  opcionesEstado: ['COTIZANDO', 'PENDIENTE DE FACTURAR', 'FACTURADO'],
  opcionesPrioridad: ['URGENTE', 'NORMAL'],
  opcionesAutorizacion: ['AUTORIZADO', 'NEGOCIAR PLAZOS', 'NO AUTORIZADO'],
  porcentajeComprasSobreVentas: 0.7,
  semanaInicio: 'saturday',
  etiquetaSemana: 'rango',
  timezone: 'America/Argentina/Tucuman',
};


export default function ConfiguracionPage() {
  return (
    <div className="flex justify-center">
      <Card className="w-full max-w-4xl">
        <CardHeader>
          <CardTitle>Configuración Global</CardTitle>
          <CardDescription>
            Ajusta los parámetros y listas maestras de la aplicación.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6 md:grid-cols-2">
          {/* General Parameters */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg">Parámetros Generales</h3>
            <div className="flex flex-col space-y-1.5">
              <Label htmlFor="porcentaje">Porcentaje Compras sobre Ventas</Label>
              <Input id="porcentaje" type="number" defaultValue={settings.porcentajeComprasSobreVentas * 100} />
               <p className="text-xs text-muted-foreground">Define el presupuesto de compras como un % de las ventas.</p>
            </div>
            <div className="flex flex-col space-y-1.5">
              <Label htmlFor="semanaInicio">Inicio de Semana</Label>
              <Select defaultValue={settings.semanaInicio}>
                <SelectTrigger id="semanaInicio">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="saturday">Sábado</SelectItem>
                  <SelectItem value="sunday">Domingo</SelectItem>
                  <SelectItem value="monday">Lunes</SelectItem>
                </SelectContent>
              </Select>
            </div>
             <div className="flex flex-col space-y-1.5">
              <Label htmlFor="etiquetaSemana">Etiqueta de Semana</Label>
              <Select defaultValue={settings.etiquetaSemana}>
                <SelectTrigger id="etiquetaSemana">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="rango">Rango (ej. 15/08 - 21/08)</SelectItem>
                  <SelectItem value="ordinal">Ordinal (ej. Semana 33)</SelectItem>
                </SelectContent>
              </Select>
            </div>
             <div className="flex flex-col space-y-1.5">
              <Label htmlFor="timezone">Zona Horaria</Label>
              <Select defaultValue={settings.timezone}>
                <SelectTrigger id="timezone">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="America/Argentina/Tucuman">Tucumán (GMT-3)</SelectItem>
                   <SelectItem value="America/Argentina/Buenos_Aires">Buenos Aires (GMT-3)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Editable Lists */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg">Listas Editables</h3>
             <div className="flex flex-col space-y-1.5">
              <Label htmlFor="condiciones">Condiciones de Pago</Label>
              <Textarea id="condiciones" defaultValue={settings.opcionesCondicionPago.join('\n')} rows={8} />
              <p className="text-xs text-muted-foreground">Una opción por línea.</p>
            </div>
             <div className="flex flex-col space-y-1.5">
              <Label htmlFor="estados">Estados de Compra</Label>
              <Textarea id="estados" defaultValue={settings.opcionesEstado.join('\n')} rows={3} />
            </div>
            <div className="flex flex-col space-y-1.5">
              <Label htmlFor="prioridades">Prioridades</Label>
              <Textarea id="prioridades" defaultValue={settings.opcionesPrioridad.join('\n')} rows={2} />
            </div>
             <div className="flex flex-col space-y-1.5">
              <Label htmlFor="autorizaciones">Estados de Autorización</Label>
              <Textarea id="autorizaciones" defaultValue={settings.opcionesAutorizacion.join('\n')} rows={3} />
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex justify-end">
          <Button>Guardar Cambios</Button>
        </CardFooter>
      </Card>
    </div>
  );
}
