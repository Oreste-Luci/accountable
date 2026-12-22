import { X } from 'lucide-react';
import { Toast } from 'radix-ui';
import { useSyncExternalStore } from 'react';
import { IconButton } from './Button';
import styles from './Toaster.module.css';

interface Problem {
  id: number;
  message: string;
}

let problems: Problem[] = [];
let nextId = 1;
const listeners = new Set<() => void>();

function update(next: Problem[]) {
  problems = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Tells the user about a save that failed outside a form. Repeats are shown once. */
export function showProblem(message: string): void {
  update([...problems.filter((problem) => problem.message !== message), { id: nextId++, message }]);
}

export function Toaster() {
  const shown = useSyncExternalStore(subscribe, () => problems);
  return (
    <Toast.Provider duration={8000} label="Message">
      {shown.map(({ id, message }) => (
        <Toast.Root
          key={id}
          className={styles.toast}
          onOpenChange={(open) => !open && update(problems.filter((problem) => problem.id !== id))}
        >
          <Toast.Description>{message}</Toast.Description>
          <Toast.Close asChild>
            <IconButton label="Close message" className={styles.close}>
              <X size={16} />
            </IconButton>
          </Toast.Close>
        </Toast.Root>
      ))}
      <Toast.Viewport className={styles.viewport} />
    </Toast.Provider>
  );
}
