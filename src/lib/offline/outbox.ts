
"use client";

export type OutboxOp = {
  id?: string;
  type: "ventas";      // extender si agregamos otros tipos
  ym: string;          // YYYY-MM
  ventas: number;
  ts?: number;         // timestamp ms
  payload?: any;       // for backwards compatibility
};

type Subscriber = (queue: OutboxOp[]) => void;

const STORAGE_KEY = "__outbox__v1";

class Outbox {
  private static _instance: Outbox | null = null;
  private queue: OutboxOp[] = [];
  private subscribers: Subscriber[] = [];
  private isFlushing = false;

  static get(): Outbox {
    if (!Outbox._instance) Outbox._instance = new Outbox();
    return Outbox._instance;
  }

  private constructor() {
    if (typeof window !== "undefined") {
      this.loadFromStorage();

      // Sincroniza entre pestañas
      window.addEventListener("storage", (e) => {
        if (e.key === STORAGE_KEY) {
          this.loadFromStorage();
          this.emit();
        }
      });

      // Intenta flush al volver online
      window.addEventListener("online", () => {
        this.flush().catch(() => void 0);
      });
    }
  }

  // ---- Persistencia ----
  private loadFromStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        this.queue = [];
        return;
      }
      const parsed: unknown = JSON.parse(raw);

      // Migraciones: soporta [], {queue:[]}, {items:[]}
      let arr: unknown = parsed;
      if (!Array.isArray(parsed) && parsed && typeof parsed === "object") {
        const maybeQueue = (parsed as any).queue ?? (parsed as any).items;
        arr = maybeQueue;
      }

      this.queue = Array.isArray(arr) ? (arr as OutboxOp[]).map(op => {
          // Backwards compatibility for old format { type: 'ventas', payload: { ym, ventas } }
          if (op.payload && op.payload.ym && typeof op.payload.ventas !== 'undefined') {
              return { type: 'ventas', ym: op.payload.ym, ventas: op.payload.ventas, id: op.id, ts: op.ts };
          }
          return op;
      }) : [];
    } catch {
      this.queue = [];
    }
  }

  private persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.queue));
    } catch {
      // sin crash si storage está lleno o bloqueado
    }
  }

  // ---- Observadores ----
  private emit() {
    const snapshot = this.queue.slice();
    for (const cb of this.subscribers) {
      try {
        cb(snapshot);
      } catch {
        // no propagar errores de UI
      }
    }
  }

  subscribe(callback: Subscriber): () => void {
    this.subscribers.push(callback);
    // Notifica inmediatamente el estado actual con snapshot
    callback(this.queue.slice());
    return () => {
      this.subscribers = this.subscribers.filter((cb) => cb !== callback);
    };
  }

  // ---- API pública ----
  getQueue(): OutboxOp[] {
    return this.queue.slice();
  }

  hasPending(): boolean {
    return this.queue.length > 0;
  }

  enqueue(op: Omit<OutboxOp, 'id' | 'ts'>) {
    const item: OutboxOp = {
      ...op,
      id: (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`),
      ts: Date.now(),
    };
     // If an operation of the same type and for the same entity exists, replace it
    const existingIndex = this.queue.findIndex(o => 
        o.type === item.type && o.ym === item.ym
    );
    
    if (existingIndex > -1) {
        this.queue[existingIndex] = item;
    } else {
        this.queue.push(item);
    }
    this.persist();
    this.emit();
  }
  
  remove(predicate: (item: OutboxOp) => boolean) {
    const initialLength = this.queue.length;
    this.queue = this.queue.filter(item => !predicate(item));
    if (this.queue.length < initialLength) {
        this.persist();
        this.emit();
    }
  }

  async flush(): Promise<void> {
    if (this.isFlushing || this.queue.length === 0 || (typeof navigator !== 'undefined' && !navigator.onLine)) {
        return;
    }
    this.isFlushing = true;
    console.log(`Flushing outbox with ${this.queue.length} items...`);

    try {
      const pending = this.queue.slice();
      const remaining: OutboxOp[] = [];

      for (const op of pending) {
        try {
          if (op.type === "ventas") {
            const res = await fetch("/api/ventas", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ym: op.ym, ventas: op.ventas }),
            });
            if (!res.ok) throw new Error(`POST /api/ventas ${res.status}`);
          } else {
            // futuros tipos: ignorar o manejar aquí
            remaining.push(op);
          }
        } catch(e) {
          console.warn("Failed to flush operation, will retry later.", op, e);
          // Si falla, conservar en cola
          remaining.push(op);
        }
      }

      this.queue = remaining;
      this.persist();
      this.emit();
      
      if (this.queue.length > 0) {
            console.log(`${this.queue.length} operations remain in outbox after flush attempt.`);
      } else {
            console.log("Outbox flushed successfully.");
      }
    } finally {
      this.isFlushing = false;
    }
  }
}

export const outbox = Outbox.get();
