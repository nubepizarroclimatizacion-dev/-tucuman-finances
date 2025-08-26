'use client';
import { useState, useEffect, useMemo, useCallback } from 'react';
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
  getDay,
  startOfWeek,
  endOfWeek,
} from 'date-fns';
import { es } from 'date-fns/locale';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { db } from '@/lib/firebase-client';
import { collection, doc, writeBatch, onSnapshot, query, where } from 'firebase/firestore';
import { toast } from '@/hooks/use-toast';

// Simplified schema for local state
type DailyCommitment = {
  id: string; // YYYY-MM-DD
  plan: number;
  pagado: number;
};

const formatCurrency = (value: number | string | undefined) => {
  const num = Number(value || 0);
  return num.toLocaleString('es-AR');
};

const parseCurrency = (value: string) => {
  return value.replace(/\./g, '').replace(/,/g, '.');
};

export default function CompromisosPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [commitments, setCommitments] = useState<Record<string, DailyCommitment>>({});
  const [editedCommitments, setEditedCommitments] = useState<Record<string, DailyCommitment>>({});
  const [loading, setLoading] = useState(true);

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);

  useEffect(() => {
    setLoading(true);
    const yyyyMM = format(currentDate, 'yyyy-MM');
    const commitmentsQuery = query(
        collection(db, 'compromisosDiarios'),
        where('dateLocal', '>=', `${yyyyMM}-01`),
        where('dateLocal', '<=', `${yyyyMM}-31`)
    );
    
    const unsubscribe = onSnapshot(commitmentsQuery, (snapshot) => {
        const fetchedData: Record<string, DailyCommitment> = {};
        snapshot.forEach((doc) => {
            fetchedData[doc.id] = { id: doc.id, ...doc.data() } as DailyCommitment;
        });
        setCommitments(fetchedData);
        setEditedCommitments({}); // Clear edits on new data fetch
        setLoading(false);
    }, (error) => {
        console.error("Error fetching commitments: ", error);
        toast({ title: "Error al cargar datos", description: "No se pudieron obtener los compromisos.", variant: "destructive" });
        setLoading(false);
    });

    return () => unsubscribe();
  }, [currentDate]);

  const weeksInMonth = useMemo(() => {
    // Weeks start on Saturday (6)
    const weekOptions = { weekStartsOn: 6 as const };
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
    if (Object.keys(editedCommitments).length === 0) {
      toast({ title: "No hay cambios", description: "No hay nada que guardar." });
      return;
    }

    const batch = writeBatch(db);
    Object.values(editedCommitments).forEach(commit => {
        // TODO: Add full data model fields like dateTS, weekStartLocal, etc.
        const ref = doc(db, 'compromisosDiarios', commit.id);
        batch.set(ref, { 
            dateLocal: commit.id,
            plan: commit.plan,
            pagado: commit.pagado,
            // Should be filled with proper server-side logic in a function
            // to add other fields like dateTS, weekStartLocal, timestamps etc.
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
      if (format(day, 'yyyy-MM') !== format(currentDate, 'yyyy-MM')) return totals;
      const dateKey = format(day, 'yyyy-MM-dd');
      const data = editedCommitments[dateKey] ?? commitments[dateKey] ?? { plan: 0, pagado: 0 };
      totals.plan += data.plan;
      totals.pagado += data.pagado;
      return totals;
    }, { plan: 0, pagado: 0 });
  }

  const monthTotals = getMonthTotals();

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Compromisos de Pago Diarios</CardTitle>
            <CardDescription>
              Ingrese el total planificado y pagado por día.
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
            <Button onClick={handleSaveChanges} disabled={Object.keys(editedCommitments).length === 0}>
                Guardar Cambios
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
             <div className="text-center p-8">Cargando...</div>
        ) : (
            <div className="space-y-6">
                 {/* Weekday Headers */}
                <div className="grid grid-cols-7 gap-2 text-center font-semibold text-muted-foreground">
                    {['Sáb', 'Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie'].map(d => <div key={d}>{d}</div>)}
                </div>

                {/* Weeks Grid */}
                <div className="space-y-4">
                {weeksInMonth.map((week, weekIndex) => {
                    const weekTotals = getWeekTotals(week);
                    const weekGap = weekTotals.plan - weekTotals.pagado;
                    return (
                        <div key={weekIndex} className="grid grid-cols-8 gap-2 items-start">
                            {week.map((day, dayIndex) => {
                                const dateKey = format(day, 'yyyy-MM-dd');
                                const isCurrentMonth = format(day, 'M') === format(currentDate, 'M');
                                const data = editedCommitments[dateKey] ?? commitments[dateKey];
                                return (
                                    <div
                                        key={dateKey}
                                        className={cn(
                                            'p-2 rounded-lg border space-y-2',
                                            isCurrentMonth ? 'bg-card' : 'bg-muted/50',
                                            editedCommitments[dateKey] ? 'border-primary' : 'border-border'
                                        )}
                                    >
                                        <div className={cn("font-bold", isCurrentMonth ? "text-foreground" : "text-muted-foreground")}>
                                            {format(day, 'd')}
                                        </div>
                                        <div className="space-y-1">
                                            <Input
                                                type="text"
                                                placeholder="Plan"
                                                className="h-8 text-xs"
                                                value={data?.plan > 0 ? formatCurrency(data.plan) : ''}
                                                onChange={(e) => handleInputChange(day, 'plan', e.target.value)}
                                                disabled={!isCurrentMonth}
                                            />
                                            <Input
                                                type="text"
                                                placeholder="Pagado"
                                                className="h-8 text-xs"
                                                value={data?.pagado > 0 ? formatCurrency(data.pagado) : ''}
                                                onChange={(e) => handleInputChange(day, 'pagado', e.target.value)}
                                                disabled={!isCurrentMonth}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                             {/* Week Totals */}
                            <div className="p-2 rounded-lg bg-secondary text-secondary-foreground space-y-2 text-sm">
                                <div className="font-bold text-center">Total Semana</div>
                                <div>
                                    <div className="font-medium">Plan:</div>
                                    <div className="font-mono text-right">{formatCurrency(weekTotals.plan)}</div>
                                </div>
                                <div>
                                    <div className="font-medium">Pagado:</div>
                                    <div className="font-mono text-right">{formatCurrency(weekTotals.pagado)}</div>
                                </div>
                                <div>
                                    <div className="font-medium">Gap:</div>
                                    <div className={cn("font-mono text-right font-bold", weekGap > 0 ? 'text-destructive-foreground' : '')}>
                                        {formatCurrency(weekGap)}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )
                })}
                </div>
                {/* Monthly Totals */}
                <div className="mt-6 border-t pt-4 flex justify-end">
                    <div className="flex gap-8 font-bold text-lg">
                        <div>
                            <span>Plan del Mes: </span>
                            <span className="font-mono">{formatCurrency(monthTotals.plan)}</span>
                        </div>
                         <div>
                            <span>Pagado del Mes: </span>
                            <span className="font-mono">{formatCurrency(monthTotals.pagado)}</span>
                        </div>
                         <div>
                            <span>Gap del Mes: </span>
                            <span className={cn("font-mono", (monthTotals.plan - monthTotals.pagado) > 0 ? 'text-destructive' : 'text-primary')}>
                                {formatCurrency(monthTotals.plan - monthTotals.pagado)}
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
