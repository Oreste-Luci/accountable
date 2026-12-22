import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useCombobox, type UseComboboxState, type UseComboboxStateChangeOptions } from 'downshift';
import { ChevronDown } from 'lucide-react';
import { Popover } from 'radix-ui';
import { useEffect, useState } from 'react';
import type { ControlProps } from './Field';
import fieldStyles from './Field.module.css';
import styles from './Picker.module.css';

export interface PickerItem {
  id: number;
  name: string;
}

interface Props<Item extends PickerItem> extends Partial<ControlProps> {
  value: Item | null;
  onChange: (item: Item | null) => void;
  /** Finds the first few matches for what's been typed. */
  find: (text: string) => Promise<Item[]>;
  /** Tells this picker's matches apart from any other's. */
  findKey: readonly unknown[];
  /** A second line for each match. */
  detail?: (item: Item) => string;
  placeholder?: string;
  disabled?: boolean;
}

const TYPING_DELAY_MS = 150;

/** A select box you can search, which asks the backend for matches as you type. */
export function Picker<Item extends PickerItem>({
  value,
  onChange,
  find,
  findKey,
  detail,
  placeholder,
  disabled,
  ...control
}: Props<Item>) {
  const [text, setText] = useState(value?.name ?? '');
  const [shownValue, setShownValue] = useState(value);

  // The choice was changed from outside, such as a contact cleared with its organization.
  if (value?.id !== shownValue?.id) {
    setShownValue(value);
    setText(value?.name ?? '');
  }

  // Opening the list on a choice already made shows every option, not only that one.
  const wanted = useSettled(text === value?.name ? '' : text.trim());
  const [isOpen, setIsOpen] = useState(false);
  const matches = useQuery({
    queryKey: [...findKey, wanted],
    queryFn: () => find(wanted),
    enabled: isOpen,
    placeholderData: keepPreviousData,
  });
  const items = matches.data ?? [];

  const box = useCombobox<Item>({
    items,
    itemToString: (item) => item?.name ?? '',
    itemToKey: (item) => item?.id,
    selectedItem: value,
    inputValue: text,
    isOpen,
    stateReducer: keepChoice,
    onIsOpenChange: (change) => setIsOpen(change.isOpen),
    onInputValueChange: (change) => setText(change.inputValue),
    onSelectedItemChange: (change) => onChange(change.selectedItem),
    inputId: control.id,
  });

  return (
    <Popover.Root open={isOpen}>
      <Popover.Anchor asChild>
        <div className={styles.box}>
          <input
            {...box.getInputProps({
              ...control,
              placeholder,
              disabled,
              autoComplete: 'off',
              className: fieldStyles.input,
              // Downshift's own handler would lose the cursor's place in the middle of a word.
              onChange: (event) => setText((event.target as HTMLInputElement).value),
            })}
          />
          <ChevronDown size={16} className={styles.arrow} aria-hidden="true" />
        </div>
      </Popover.Anchor>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={4}
          className={fieldStyles.popup}
          style={{ width: 'var(--radix-popover-trigger-width)', minWidth: 220 }}
          onOpenAutoFocus={(event) => event.preventDefault()}
          onCloseAutoFocus={(event) => event.preventDefault()}
        >
          <ul {...box.getMenuProps({}, { suppressRefError: true })}>
            {items.map((item, index) => (
              <li
                key={item.id}
                {...box.getItemProps({ item, index })}
                data-highlighted={box.highlightedIndex === index ? '' : undefined}
                className={fieldStyles.option}
              >
                <span>
                  {item.name}
                  {detail && <span className={styles.detail}>{detail(item)}</span>}
                </span>
              </li>
            ))}
          </ul>
          {items.length === 0 && (
            <p className={styles.empty}>{matches.isFetching ? 'Searching…' : 'No matches'}</p>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

/** Leaving the box puts the chosen name back, and emptying it clears the choice. */
function keepChoice<Item extends PickerItem>(
  state: UseComboboxState<Item>,
  { type, changes }: UseComboboxStateChangeOptions<Item>,
): Partial<UseComboboxState<Item>> {
  const types = useCombobox.stateChangeTypes;
  if (type === types.InputBlur) {
    if (changes.selectedItem !== state.selectedItem) return changes;
    if (state.inputValue.trim() === '') return { ...changes, selectedItem: null, inputValue: '' };
    return { ...changes, inputValue: state.selectedItem?.name ?? '' };
  }
  if (type === types.InputKeyDownEscape) {
    return { ...state, isOpen: false, inputValue: state.selectedItem?.name ?? state.inputValue };
  }
  return changes;
}

/** The text, once it has stopped changing for a moment. */
function useSettled(text: string): string {
  const [settled, setSettled] = useState(text);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(text), TYPING_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text]);
  return settled;
}
