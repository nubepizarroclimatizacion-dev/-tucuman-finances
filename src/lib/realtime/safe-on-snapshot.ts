// src/lib/realtime/safe-on-snapshot.ts
import { onSnapshot, DocumentData, Query, DocumentReference } from 'firebase/firestore';
import { useConnectivityStore } from './health';

type Unsubscribe = () => void;
type NextCallback<T> = (snapshot: T) => void;
type ErrorCallback = (error: Error) => void;

/**
 * A wrapper around Firestore's onSnapshot that handles 'unavailable' errors gracefully,
 * marks connectivity status in a global store, and implements an exponential backoff retry mechanism.
 *
 * @param ref A Firestore Query or DocumentReference to listen to.
 * @param onNext Callback function for successful data snapshots.
 * @param onError Callback function for handling errors.
 * @returns An unsubscribe function, or undefined if setup fails.
 */
export function safeOnSnapshot<T extends DocumentData>(
  ref: Query<T> | DocumentReference<T> | null,
  onNext: NextCallback<any>,
  onError?: ErrorCallback
): Unsubscribe | undefined {
  if (!ref) {
    console.warn("safeOnSnapshot called with a null reference. Aborting.");
    if (onError) onError(new Error("Query or document reference is null."));
    return;
  }

  const { markUnavailable, markOnline } = useConnectivityStore.getState();
  let retries = 0;
  let unsubscribe: Unsubscribe | null = null;
  
  const setupSubscription = () => {
    try {
      unsubscribe = onSnapshot(
        ref as any, // Cast to any to satisfy overload variants
        (snapshot: T) => {
          // Connection is successful, reset state and send data
          retries = 0;
          markOnline();
          onNext(snapshot);
        },
        (error: any) => {
          console.error("onSnapshot error:", error.code, error.message);

          if (error.code === 'unavailable') {
            markUnavailable();
            // Stop current listener if it's still active
            if (unsubscribe) {
              unsubscribe();
              unsubscribe = null;
            }
            
            // Exponential backoff
            const delay = Math.min(1000 * 2 ** retries, 30000); // Max 30s
            retries++;
            
            console.log(`Connection unavailable. Retrying in ${delay / 1000}s... (Attempt ${retries})`);
            
            setTimeout(() => {
                console.log("Attempting to re-establish snapshot listener...");
                setupSubscription();
            }, delay);
          } else {
             if (onError) {
                onError(error);
             }
          }
        }
      );
    } catch (e) {
      console.error("Failed to set up onSnapshot listener:", e);
      if (onError) {
        onError(e as Error);
      }
    }
  };

  setupSubscription();

  // Return a function that can be called to cleanly unsubscribe
  return () => {
    if (unsubscribe) {
      unsubscribe();
    }
  };
}
