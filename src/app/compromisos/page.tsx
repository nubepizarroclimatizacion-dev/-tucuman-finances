'use client';
import { useState, useMemo, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  format,
  addMonths,
  subMonths,
  startOfWeek,
  endOfWeek,
} from 'date-fns';
import { es } from 'date-fns/locale';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { db } from '@/lib/firebase-client';
import { collection, doc, writeBatch, query, where } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { safeOnSnapshot } from '@/lib/realtime/safe-on-snapshot';

type DailyCommitment = {
  id: string; // YYYY-MM-DD
  plan: number;
  pagado: number;
};

const formatCurrency = (value: number | string | undefined) => {
    const num = Number(value || 0);
    if (isNaN(num)) return '';
    return num.toLocaleString('es-AR');
};


const parseCurrency = (value: string) => {
  // Remove all characters except digits and a single comma for decimals
  const sanitized = value.replace(/[^0-9,]/g, '').replace(',', '.');
  return sanitized;
};


export default function CompromisosPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [commitments, setCommitments] = useState<Record<string, DailyCommitment>>({});
  const [editedCommitments, setEditedCommitments] = useState<Record<string, DailyCommitment>>({});
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const monthStart = startOfMonth(currentDate);

  // This will be called by safeOnSnapshot
  const handleSnapshot = (snapshot: any) => {
    const fetchedData: Record<string, DailyCommitment> = {};
    snapshot.forEach((doc: any) => {
        const data = doc.data();
        fetchedData[doc.id] = { 
            id: doc.id, 
            plan: data.plan || 0, 
            pagado: data.pagado || 0 
        };
    });
    setCommitments(fetchedData);
    setEditedCommitments({});
    setLoading(false);
  };
  
  // This will be called by safeOnSnapshot
  const handleError = (error: Error) => {
      console.error("Error fetching commitments: ", error);
      toast({ title: "Error al cargar datos", description: "No se pudieron obtener los compromisos.", variant: "destructive" });
      setLoading(false);
  };

  
  useEffect(() => {
    if (!db) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const yyyyMM = format(currentDate, 'yyyy-MM');
    const firstDayOfMonth = `${yyyyMM}-01`;
    const lastDayOfMonth = format(endOfMonth(currentDate), 'yyyy-MM-dd');

    const commitmentsQuery = query(
        collection(db, 'compromisosDiarios'),
        where('dateLocal', '>=', firstDayOfMonth),
        where('dateLocal', '<=', lastDayOfMonth)
    );
    
    // Use the safeOnSnapshot wrapper
    const unsubscribe = safeOnSnapshot(commitmentsQuery, handleSnapshot, handleError);

    return () => {
      if (unsubscribe) unsubscribe();
    }
  }, [currentDate, toast]);


  const weeksInMonth = useMemo(() => {
    const weekOptions = { weekStartsOn: 6 as const }; // Saturday
    const firstDayOfMonth = startOfMonth(currentDate);
    const lastDayOfMonth = endOfMonth(currentDate);

    const start = startOfWeek(firstDayOfMonth, weekOptions);
    const end = endOfWeek(lastDayOfMonth, weekOptions);

    const days = eachDayOfInterval({ start, end });
    const weeks: Date[][] = [];
    for (let i = 0; i < days.length; i += 7) {
      weeks.push(days.slice(i, i + 7));
    }
    return weeks;
  }, [currentDate]);

  const handleInputChange = (day: Date, field: 'plan' | 'pagado', value: string) => {
    const dateKey = format(day, 'yyyy-MM-dd');
    const numericValue = parseFloat(parseCurrency(value)) || 0;
    
    const originalCommitment = commitments[dateKey] ?? { id: dateKey, plan: 0, pagado: 0 };
    const currentEdited = editedCommitments[dateKey] ?? originalCommitment;

    setEditedCommitments(prev => ({
      ...prev,
      [dateKey]: { ...currentEdited, [field]: numericValue }
    }));
  };
  
  const handleSaveChanges = async () => {
    if (!db) return;
    if (Object.keys(editedCommitments).length === 0) {
      toast({ title: "No hay cambios", description: "No hay nada que guardar." });
      return;
    }

    const batch = writeBatch(db);
    Object.values(editedCommitments).forEach(commit => {
        const ref = doc(db, 'compromisosDiarios', commit.id);
        const { id, ...dataToSave } = commit;
        batch.set(ref, { 
            ...dataToSave,
            dateLocal: commit.id,
            // In a real app, a Cloud Function would enrich this with more data
            // like dateTS, weekStartLocal, etc.
         }, { merge: true });
    });

    try {
        await batch.commit();
        toast({ title: "Guardado exitoso", description: "Los cambios se guardaron correctamente." });
        setEditedCommitments({});
    } catch (error) {
        console.error("Error saving commitments: ", error);
        toast({ title: "Error al guardar", description: "No se pudieron guardar los cambios.", variant: "destructive" });
    }
  };
  
  const getWeekTotals = (week: Date[]) => {
    return week.reduce((totals, day) => {
      if (format(day, 'M') !== format(currentDate, 'M')) return totals;
      const dateKey = format(day, 'yyyy-MM-dd');
      const data = editedCommitments[dateKey] ?? commitments[dateKey] ?? { plan: 0, pagado: 0 };
      totals.plan += data.plan;
      totals.pagado += data.pagado;
      return totals;
    }, { plan: 0, pagado: 0 });
  };
  
  const getMonthTotals = () => {
     const allDays = weeksInMonth.flat();
     return allDays.reduce((totals, day) => {
      if (format(day, 'M') !== format(currentDate, 'M')) return totals;
      const dateKey = format(day, 'yyyy-MM-dd');
      const data = editedCommitments[dateKey] ?? commitments[dateKey] ?? { plan: 0, pagado: 0 };
      totals.plan += data.plan;
      totals.pagado += data.pagado;
      return totals;
    }, { plan: 0, pagado: 0 });
  }

  const monthTotals = getMonthTotals();

  const isChanged = Object.keys(editedCommitments).length > 0;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Compromisos de Pago Diarios</CardTitle>
            <CardDescription>
              Ingrese el total planificado y pagado por día para el mes de {format(currentDate, 'MMMM yyyy', { locale: es })}.
            </CardDescription>
          </div>
          <div className="flex items-center gap-4">
             <div className="flex items-center gap-2">
                <Button variant="outline" size="icon" onClick={() => setCurrentDate(subMonths(currentDate, 1))}>
                    <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-lg font-medium w-40 text-center capitalize">
                    {format(currentDate, 'MMMM yyyy', { locale: es })}
                </span>
                <Button variant="outline" size="icon" onClick={() => setCurrentDate(addMonths(currentDate, 1))}>
                    <ChevronRight className="h-4 w-4" />
                </Button>
            </div>
            <Button onClick={handleSaveChanges} disabled={!isChanged}>
                {isChanged ? 'Guardar Cambios' : 'Guardado'}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
             <div className="text-center p-8">Cargando...</div>
        ) : (
            <div className="space-y-6">
                <div className="grid grid-cols-7 gap-2 text-center font-semibold text-muted-foreground">
                    {['Sábado', 'Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'].map(d => <div key={d}>{d}</div>)}
                </div>

                <div className="space-y-4">
                {weeksInMonth.map((week, weekIndex) => {
                    const weekTotals = getWeekTotals(week);
                    const weekGap = weekTotals.plan - weekTotals.pagado;
                    return (
                        <div key={weekIndex} className="grid grid-cols-[repeat(7,1fr)_minmax(150px,1fr)] gap-2 items-start">
                            {week.map((day) => {
                                const dateKey = format(day, 'yyyy-MM-dd');
                                const isCurrentMonth = format(day, 'M') === format(currentDate, 'M');
                                const data = editedCommitments[dateKey] ?? commitments[dateKey];
                                const plan = data?.plan ?? 0;
                                const pagado = data?.pagado ?? 0;

                                const dayStatusBorder = !isCurrentMonth ? 'border-transparent'
                                    : editedCommitments[dateKey] ? 'border-primary'
                                    : pagado > 0 && pagado >= plan ? 'border-emerald-300'
                                    : pagado > 0 ? 'border-amber-300'
                                    : plan > 0 ? 'border-rose-300'
                                    : 'border-slate-200';

                                return (
                                    <div
                                        key={dateKey}
                                        className={cn(
                                            'p-2 rounded-lg border-2 space-y-2 transition-all',
                                            isCurrentMonth ? 'bg-card' : 'bg-muted/40',
                                            dayStatusBorder
                                        )}
                                    >
                                        <div className={cn("font-bold text-lg", isCurrentMonth ? "text-foreground" : "text-muted-foreground")}>
                                            {format(day, 'd')}
                                        </div>
                                        <div className="space-y-1">
                                            <Input
                                                type="text"
                                                aria-label={`Plan del ${format(day, 'd MMMM')}`}
                                                placeholder="Plan"
                                                className="h-8 text-xs"
                                                value={data?.plan > 0 ? formatCurrency(data.plan) : ''}
                                                onFocus={(e) => e.target.select()}
                                                onChange={(e) => handleInputChange(day, 'plan', e.target.value)}
                                                disabled={!isCurrentMonth}
                                            />
                                            <Input
                                                type="text"
                                                aria-label={`Pagado del ${format(day, 'd MMMM')}`}
                                                placeholder="Pagado"
                                                className="h-8 text-xs"
                                                value={data?.pagado > 0 ? formatCurrency(data.pagado) : ''}
                                                onFocus={(e) => e.target.select()}
                                                onChange={(e) => handleInputChange(day, 'pagado', e.target.value)}
                                                disabled={!isCurrentMonth}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                            <div className="p-2 rounded-lg bg-secondary text-secondary-foreground space-y-2 text-sm sticky top-0">
                                <div className="font-bold text-center">Total Semana</div>
                                <div>
                                    <div className="font-medium">Plan:</div>
                                    <div className="font-mono text-right text-base">${formatCurrency(weekTotals.plan)}</div>
                                </div>
                                <div>
                                    <div className="font-medium">Pagado:</div>
                                    <div className="font-mono text-right text-base">${formatCurrency(weekTotals.pagado)}</div>
                                </div>
                                <div>
                                    <div className="font-medium">Gap:</div>
                                    <div className={cn("font-mono text-right font-bold text-base", weekGap > 0 ? 'text-destructive' : weekGap < 0 ? 'text-blue-500' : '')}>
                                        ${formatCurrency(weekGap)}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )
                })}
                </div>
                <div className="mt-6 border-t pt-4 flex justify-end">
                    <div className="flex gap-8 font-bold text-lg bg-slate-100 p-4 rounded-lg">
                        <div>
                            <span>Plan del Mes: </span>
                            <span className="font-mono">${formatCurrency(monthTotals.plan)}</span>
                        </div>
                         <div>
                            <span>Pagado del Mes: </span>
                            <span className="font-mono">${formatCurrency(monthTotals.pagado)}</span>
                        </div>
                         <div>
                            <span>Gap del Mes: </span>
                            <span className={cn("font-mono", (monthTotals.plan - monthTotals.pagado) > 0 ? 'text-destructive' : 'text-primary')}>
                                ${formatCurrency(monthTotals.plan - monthTotals.pagado)}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        )}
      </CardContent>
    </Card>
  );
}
