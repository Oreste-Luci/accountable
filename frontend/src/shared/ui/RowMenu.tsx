import { Ellipsis } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
import { useRef } from 'react';
import { IconButton } from './Button';
import styles from './Field.module.css';

interface Props {
  /** The record's name, so each row's menu has a label of its own. */
  name: string;
  onEdit: () => void;
  onDelete: () => void;
}

export function RowMenu({ name, onEdit, onDelete }: Props) {
  const trigger = useRef<HTMLButtonElement>(null);
  const chosen = useRef<(() => void) | null>(null);

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <IconButton ref={trigger} label={`Actions for ${name}`}>
          <Ellipsis size={18} />
        </IconButton>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={4}
          className={styles.popup}
          style={{ minWidth: 130 }}
          // The action waits until the focus is back on the button, so that closing the
          // panel or dialog it opens returns the focus there.
          onCloseAutoFocus={(event) => {
            const action = chosen.current;
            if (!action) return;
            event.preventDefault();
            chosen.current = null;
            trigger.current?.focus();
            action();
          }}
        >
          <DropdownMenu.Item className={styles.option} onSelect={() => (chosen.current = onEdit)}>
            Edit
          </DropdownMenu.Item>
          <DropdownMenu.Item className={styles.option} onSelect={() => (chosen.current = onDelete)}>
            Delete
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
