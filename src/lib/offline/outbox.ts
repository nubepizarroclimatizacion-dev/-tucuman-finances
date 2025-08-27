// src/lib/offline/outbox.ts
'use client';

type OutboxOperation = {
    type: 'ventas'; // Can be expanded for other types
    payload: {
        ym: string;
        ventas: number;
    };
    timestamp: number;
    // Add retries, etc. if needed
};

const OUTBOX_KEY = '__finance_outbox_queue';
const MAX_QUEUE_SIZE = 100;

type Subscriber = (queue: OutboxOperation[]) => void;

class Outbox {
    private queue: OutboxOperation[] = [];
    private subscribers: Subscriber[] = [];
    private isFlushing = false;

    constructor() {
        if (typeof window !== 'undefined') {
            this.load();
            window.addEventListener('online', this.flush);
        }
    }

    private load() {
        try {
            const stored = localStorage.getItem(OUTBOX_KEY);
            if (stored) {
                this.queue = JSON.parse(stored);
            }
        } catch (error) {
            console.error("Failed to load outbox from localStorage", error);
            this.queue = [];
        }
    }

    private save() {
        try {
            localStorage.setItem(OUTBOX_KEY, JSON.stringify(this.queue));
        } catch (error) {
            console.error("Failed to save outbox to localStorage", error);
        }
    }

    private notify() {
        this.subscribers.forEach(cb => cb([...this.queue]));
    }

    subscribe = (callback: Subscriber): (() => void) => {
        this.subscribers.push(callback);
        callback([...this.queue]); // Immediately notify with current state
        return () => {
            this.subscribers = this.subscribers.filter(cb => cb !== callback);
        };
    }

    queue = (operation: Omit<OutboxOperation, 'timestamp'>) => {
        if (this.queue.length >= MAX_QUEUE_SIZE) {
            console.warn("Outbox is full, discarding oldest operation.");
            this.queue.shift();
        }

        const newOp: OutboxOperation = {
            ...operation,
            timestamp: Date.now(),
        };

        // If an operation of the same type and for the same entity exists, replace it
        const existingIndex = this.queue.findIndex(op => 
            op.type === newOp.type && op.payload.ym === newOp.payload.ym
        );
        
        if (existingIndex > -1) {
            this.queue[existingIndex] = newOp;
        } else {
            this.queue.push(newOp);
        }

        this.save();
        this.notify();
    }
    
    remove = (predicate: (item: OutboxOperation) => boolean) => {
        const initialLength = this.queue.length;
        this.queue = this.queue.filter(item => !predicate(item));
        if (this.queue.length < initialLength) {
            this.save();
            this.notify();
        }
    }

    flush = async () => {
        if (this.isFlushing || this.queue.length === 0 || (typeof navigator !== 'undefined' && !navigator.onLine)) {
            return;
        }

        this.isFlushing = true;
        console.log(`Flushing outbox with ${this.queue.length} items...`);

        const remainingOps: OutboxOperation[] = [];

        for (const op of this.queue) {
            let success = false;
            try {
                if (op.type === 'ventas') {
                    const res = await fetch('/api/ventas', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(op.payload),
                    });
                    if (res.ok) {
                        success = true;
                    }
                }
            } catch (error) {
                console.warn("Failed to flush operation, will retry later.", op, error);
            }

            if (!success) {
                remainingOps.push(op);
            }
        }
        
        this.queue = remainingOps;
        this.save();
        this.notify();
        this.isFlushing = false;
        
        if (this.queue.length > 0) {
            console.log(`${this.queue.length} operations remain in outbox after flush attempt.`);
        } else {
            console.log("Outbox flushed successfully.");
        }
    }
    
    hasPending = (): boolean => {
        return this.queue.length > 0;
    }
}

// Singleton instance
export const outbox = new Outbox();
