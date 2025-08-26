'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { CalendarIcon, Sparkles, LoaderCircle } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

import { getCategorization } from '@/app/(routes)/compras/actions';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from './ui/textarea';

const formSchema = z.object({
  description: z.string().min(3, {
    message: 'La descripción debe tener al menos 3 caracteres.',
  }),
  amount: z.coerce.number().positive({
    message: 'El monto debe ser un número positivo.',
  }),
  date: z.date({
    required_error: 'Se requiere una fecha.',
  }),
  category: z.string().min(1, { message: 'Por favor, selecciona una categoría.' }),
});

const categories = [
  'Alimentos', 'Transporte', 'Vivienda', 'Suscripciones', 'Entretenimiento', 
  'Salud', 'Educación', 'Ropa y Accesorios', 'Regalos y Donaciones', 'Otros'
];

export function PurchaseForm() {
  const [isCategorizing, setIsCategorizing] = useState(false);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      description: '',
      amount: 0,
      date: new Date(),
      category: '',
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    console.log(values);
    toast({
      title: 'Compra Registrada',
      description: `Se registró "${values.description}" por $${values.amount}.`,
    });
    form.reset();
  }

  const handleAiCategorize = async () => {
    const description = form.getValues('description');
    if (description.length < 3) {
      form.setError('description', { message: 'La descripción es muy corta para ser categorizada.' });
      return;
    }

    setIsCategorizing(true);
    const formData = new FormData();
    formData.append('description', description);

    const result = await getCategorization(formData);

    if (result.error) {
      toast({
        variant: 'destructive',
        title: 'Error de IA',
        description: result.error,
      });
    } else if (result.category) {
      form.setValue('category', result.category, { shouldValidate: true });
      toast({
        title: 'Categoría Sugerida por IA',
        description: `Categoría: ${result.category}. Razón: ${result.reason}`,
      });
    }
    setIsCategorizing(false);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Descripción</FormLabel>
              <FormControl>
                <Textarea placeholder="Ej: Compra en supermercado" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="amount"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Monto</FormLabel>
              <FormControl>
                <Input type="number" placeholder="0.00" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="date"
          render={({ field }) => (
            <FormItem className="flex flex-col">
              <FormLabel>Fecha de la Compra</FormLabel>
              <Popover>
                <PopoverTrigger asChild>
                  <FormControl>
                    <Button
                      variant={'outline'}
                      className={cn(
                        'w-full pl-3 text-left font-normal',
                        !field.value && 'text-muted-foreground'
                      )}
                    >
                      {field.value ? (
                        format(field.value, 'PPP', { locale: es })
                      ) : (
                        <span>Elige una fecha</span>
                      )}
                      <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                    </Button>
                  </FormControl>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={field.value}
                    onSelect={field.onChange}
                    disabled={(date) =>
                      date > new Date() || date < new Date('1900-01-01')
                    }
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="category"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Categoría</FormLabel>
               <div className="flex items-center gap-2">
                 <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona una categoría" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                 <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={handleAiCategorize}
                  disabled={isCategorizing}
                  aria-label="Categorizar con IA"
                >
                  {isCategorizing ? (
                     <LoaderCircle className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                </Button>
               </div>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full">Registrar Compra</Button>
      </form>
    </Form>
  );
}
