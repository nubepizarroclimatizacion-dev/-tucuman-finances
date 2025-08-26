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

export const runtime = 'nodejs';
export const revalidate = 0;

export default function ConfiguracionPage() {
  return (
    <div className="flex justify-center">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle>Configuración</CardTitle>
          <CardDescription>
            Ajusta las preferencias de tu aplicación.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form>
            <div className="grid w-full items-center gap-4">
              <div className="flex flex-col space-y-1.5">
                <Label htmlFor="timezone">Zona Horaria</Label>
                <Select defaultValue="America/Argentina/Tucuman">
                  <SelectTrigger id="timezone">
                    <SelectValue placeholder="Selecciona tu zona horaria" />
                  </SelectTrigger>
                  <SelectContent position="popper">
                    <SelectItem value="America/Argentina/Buenos_Aires">
                      Buenos Aires (GMT-3)
                    </SelectItem>
                    <SelectItem value="America/Argentina/Tucuman">
                      Tucumán (GMT-3)
                    </SelectItem>
                    <SelectItem value="America/New_York">
                      New York (EST)
                    </SelectItem>
                    <SelectItem value="Europe/London">London (GMT)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </form>
        </CardContent>
        <CardFooter className="flex justify-end">
          <Button>Guardar Cambios</Button>
        </CardFooter>
      </Card>
    </div>
  );
}
