import { X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { useRef, type FormEventHandler, type ReactNode } from 'react';
import { Button, IconButton } from './Button';
import styles from './FormPanel.module.css';
import { useReturnFocus } from './useReturnFocus';

interface Props {
  title: string;
  /** Shown above the buttons when a save fails. */
  error?: string;
  isSaving: boolean;
  saveLabel?: string;
  onSubmit: FormEventHandler<HTMLFormElement>;
  onClose: () => void;
  children: ReactNode;
}

/** A form in a panel that slides in from the right. Render it only while it's open. */
export function FormPanel({
  title,
  error,
  isSaving,
  saveLabel = 'Save',
  onSubmit,
  onClose,
  children,
}: Props) {
  const returnFocus = useReturnFocus();
  const fieldsRef = useRef<HTMLDivElement>(null);
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content
          className={styles.panel}
          onCloseAutoFocus={returnFocus}
          // Starts in the first field, ready to type. It would otherwise be the Close button.
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            fieldsRef.current?.querySelector<HTMLElement>('input, textarea, button')?.focus();
          }}
          aria-describedby={undefined}
          // A stray click outside shouldn't throw away what's been typed.
          onInteractOutside={(event) => event.preventDefault()}
        >
          <div className={styles.head}>
            <Dialog.Title className={styles.title}>{title}</Dialog.Title>
            <Dialog.Close asChild>
              <IconButton label="Close">
                <X size={18} />
              </IconButton>
            </Dialog.Close>
          </div>
          <form
            noValidate
            className={styles.form}
            onSubmit={(event) => {
              // A form opened from inside another one shouldn't submit that one too.
              event.stopPropagation();
              onSubmit(event);
            }}
          >
            <div ref={fieldsRef} className={styles.fields}>{children}</div>
            <div className={styles.foot}>
              {error && (
                <p role="alert" className={styles.error}>
                  {error}
                </p>
              )}
              <Button onClick={onClose}>Cancel</Button>
              <Button look="primary" type="submit" disabled={isSaving}>
                {saveLabel}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
