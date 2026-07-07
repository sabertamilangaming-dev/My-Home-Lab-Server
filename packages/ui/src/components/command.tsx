import * as React from 'react';
import { cn } from '../lib/utils.js';
import { Search } from 'lucide-react';

interface CommandContextValue {
  search: string;
  setSearch: (value: string) => void;
  selectedIndex: number;
  setSelectedIndex: (index: number) => void;
  filteredItems: { id: string; label: string }[];
  registerItem: (id: string, label: string) => void;
  unregisterItem: (id: string) => void;
  onSelect?: (id: string) => void;
}

const CommandContext = React.createContext<CommandContextValue | null>(null);

function useCommandContext() {
  const ctx = React.useContext(CommandContext);
  if (!ctx) throw new Error('Command components must be used within a Command');
  return ctx;
}

interface CommandProps {
  children: React.ReactNode;
  onSelect?: (id: string) => void;
  className?: string;
  filter?: (value: string, search: string) => number;
}

function Command({ children, onSelect, className, filter }: CommandProps) {
  const [search, setSearch] = React.useState('');
  const [selectedIndex, setSelectedIndex] = React.useState(0);
  const itemsRef = React.useRef<Map<string, string>>(new Map());

  const registerItem = React.useCallback((id: string, label: string) => {
    itemsRef.current.set(id, label);
  }, []);

  const unregisterItem = React.useCallback((id: string) => {
    itemsRef.current.delete(id);
  }, []);

  const filteredItems = React.useMemo(() => {
    const items = Array.from(itemsRef.current.entries()).map(([id, label]) => ({
      id,
      label,
    }));
    if (!search) return items;
    return items.filter((item) => {
      if (filter) return filter(item.label, search) > 0;
      return item.label.toLowerCase().includes(search.toLowerCase());
    });
  }, [search, filter]);

  const handleKeyDown = React.useCallback(
    (e: React.KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex((prev) =>
            prev < filteredItems.length - 1 ? prev + 1 : 0
          );
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex((prev) =>
            prev > 0 ? prev - 1 : filteredItems.length - 1
          );
          break;
        case 'Enter':
          e.preventDefault();
          if (filteredItems[selectedIndex]) {
            onSelect?.(filteredItems[selectedIndex]!.id);
          }
          break;
      }
    },
    [filteredItems, selectedIndex, onSelect]
  );

  const value = React.useMemo(
    () => ({
      search,
      setSearch,
      selectedIndex,
      setSelectedIndex,
      filteredItems,
      registerItem,
      unregisterItem,
      onSelect,
    }),
    [search, selectedIndex, filteredItems, registerItem, unregisterItem, onSelect]
  );

  return (
    <CommandContext.Provider value={value}>
      <div
        className={cn(
          'flex h-full w-full flex-col overflow-hidden rounded-xl border bg-popover text-popover-foreground glass-dark dark:glass',
          className
        )}
        onKeyDown={handleKeyDown}
      >
        {children}
      </div>
    </CommandContext.Provider>
  );
}

interface CommandInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  placeholder?: string;
}

const CommandInput = React.forwardRef<HTMLInputElement, CommandInputProps>(
  ({ className, placeholder = 'Search...', ...props }, ref) => {
    const { search, setSearch } = useCommandContext();

    return (
      <div className="flex items-center border-b border-border px-3">
        <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
        <input
          ref={ref}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={cn(
            'flex h-11 w-full rounded-lg bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50',
            className
          )}
          placeholder={placeholder}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          {...props}
        />
      </div>
    );
  }
);
CommandInput.displayName = 'CommandInput';

interface CommandListProps {
  children: React.ReactNode;
  className?: string;
}

const CommandList = React.forwardRef<HTMLDivElement, CommandListProps>(
  ({ className, ...props }, ref) => {
    const { filteredItems } = useCommandContext();

    return (
      <div
        ref={ref}
        className={cn(
          'max-h-[300px] overflow-y-auto overflow-x-hidden scrollbar-thin',
          className
        )}
        {...props}
      />
    );
  }
);
CommandList.displayName = 'CommandList';

interface CommandEmptyProps {
  children?: React.ReactNode;
  className?: string;
}

const CommandEmpty = React.forwardRef<HTMLDivElement, CommandEmptyProps>(
  ({ className, children = 'No results found.', ...props }, ref) => {
    const { filteredItems } = useCommandContext();

    if (filteredItems.length > 0) return null;

    return (
      <div
        ref={ref}
        className={cn('py-6 text-center text-sm text-muted-foreground', className)}
        {...props}
      >
        {children}
      </div>
    );
  }
);
CommandEmpty.displayName = 'CommandEmpty';

interface CommandGroupProps {
  children: React.ReactNode;
  heading?: string;
  className?: string;
}

const CommandGroup = React.forwardRef<HTMLDivElement, CommandGroupProps>(
  ({ className, heading, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'overflow-hidden p-1 text-foreground [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground',
          className
        )}
        {...props}
      >
        {heading && (
          <div cmdk-group-heading="">
            {heading}
          </div>
        )}
        {children}
      </div>
    );
  }
);
CommandGroup.displayName = 'CommandGroup';

interface CommandItemProps extends React.HTMLAttributes<HTMLDivElement> {
  value: string;
  onSelect?: (value: string) => void;
  keywords?: string[];
  disabled?: boolean;
}

const CommandItem = React.forwardRef<HTMLDivElement, CommandItemProps>(
  ({ className, value, onSelect, children, ...props }, ref) => {
    const { selectedIndex, filteredItems, registerItem, unregisterItem, onSelect: ctxOnSelect } = useCommandContext();
    const itemRef = React.useRef<HTMLDivElement>(null);
    const label = typeof children === 'string' ? children : value;

    React.useEffect(() => {
      registerItem(value, label);
      return () => unregisterItem(value);
    }, [value, label, registerItem, unregisterItem]);

    const index = filteredItems.findIndex((item) => item.id === value);
    const isSelected = index === selectedIndex;

    React.useEffect(() => {
      if (isSelected && itemRef.current) {
        itemRef.current.scrollIntoView({ block: 'nearest' });
      }
    }, [isSelected]);

    return (
      <div
        ref={itemRef}
        className={cn(
          'relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none aria-selected:bg-accent aria-selected:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 transition-colors',
          isSelected && 'bg-accent text-accent-foreground',
          className
        )}
        role="option"
        aria-selected={isSelected}
        data-disabled={props.disabled}
        onClick={() => {
          onSelect?.(value);
          ctxOnSelect?.(value);
        }}
        {...props}
      >
        {children}
      </div>
    );
  }
);
CommandItem.displayName = 'CommandItem';

interface CommandShortcutProps extends React.HTMLAttributes<HTMLSpanElement> {}

const CommandShortcut = ({ className, ...props }: CommandShortcutProps) => {
  return (
    <span
      className={cn(
        'ml-auto text-xs tracking-widest text-muted-foreground',
        className
      )}
      {...props}
    />
  );
};
CommandShortcut.displayName = 'CommandShortcut';

interface CommandSeparatorProps extends React.HTMLAttributes<HTMLDivElement> {}

const CommandSeparator = ({ className, ...props }: CommandSeparatorProps) => {
  return (
    <div
      className={cn('-mx-1 h-px bg-border', className)}
      {...props}
    />
  );
};
CommandSeparator.displayName = 'CommandSeparator';

export {
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
  CommandSeparator,
};
