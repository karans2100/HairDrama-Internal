import * as React from "react";
import { Check, ChevronsUpDown, Plus, X } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ProductTagsService } from "@/middleware";

type Option = {
  label: string;
  value: string;
};

interface MultiSelectTagProps {
  selected: Option[];
  onChange: (values: Option[]) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

export const MultiSelectTag: React.FC<MultiSelectTagProps> = ({
  selected,
  onChange,
  placeholder = "Select options...",
  className,
  disabled = false,
}) => {
  const [loading, setLoading] = React.useState(false);
  const [options, setOptions] = React.useState<Option[]>([]);
  const [open, setOpen] = React.useState(false);
  const [triggerWidth, setTriggerWidth] = React.useState<number>();
  const [searchTerm, setSearchTerm] = React.useState("");
  const [isCreating, setIsCreating] = React.useState(false);

  const triggerRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    if (open && triggerRef.current) {
      setTriggerWidth(triggerRef.current.getBoundingClientRect().width);
    }
  }, [open]);

  React.useEffect(() => {
    const fetchTags = async () => {
      setLoading(true);
      try {
        const res = await ProductTagsService.getProductTags();

        const products = Array.isArray(res) ? res : [];

        const mappedOptions = products.map((tag) => ({
          label: tag.name,
          value: tag.id.toString(),
        }));

        setOptions(mappedOptions);
      } catch (error) {
        console.error("Error fetching product tags:", error);
        setOptions([]);
      } finally {
        setLoading(false);
      }
    };

    fetchTags();
  }, []);

  const handleSelect = (option: Option) => {
    if (selected.some((item) => item.value === option.value)) {
      onChange(selected.filter((item) => item.value !== option.value));
    } else {
      onChange([...selected, option]);
    }
  };

  const removeItem = (item: Option) => {
    onChange(selected.filter((i) => i.value !== item.value));
  };

  const filteredOptions = options.filter((option) =>
    option.label.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const handleCreate = async () => {
    if (!searchTerm.trim()) return;
    try {
      setIsCreating(true);
      const response = await ProductTagsService.postProductTagCreate({
        name: searchTerm.trim(),
      });
      const newOption: Option = {
        label: searchTerm.trim(),
        value: response.id.toString(), // Assuming API returns { id }
      };
      setOptions((prev) => [...prev, newOption]);
      onChange([...selected, newOption]);
      setSearchTerm("");
      setOpen(false);
    } catch (error) {
      console.error("Error creating tag:", error);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          ref={triggerRef}
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className={cn(
            "w-full justify-between h-10 px-3 py-2 text-sm",
            selected.length > 0 ? "h-auto min-h-10" : "h-10",
            className,
          )}
        >
          <div className="flex flex-wrap gap-1 mr-2">
            {selected.length === 0 ? (
              <span className="text-muted-foreground">{placeholder}</span>
            ) : (
              selected.map((item) => (
                <Badge
                  key={item.value}
                  variant="secondary"
                  className="flex items-center gap-1 px-1.5 py-0.5 text-xs"
                >
                  {item.label}
                  <span
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      removeItem(item);
                    }}
                    className="cursor-pointer inline-flex items-center justify-center hover:text-destructive"
                  >
                    <X className="h-3 w-3" />
                  </span>
                </Badge>
              ))
            )}
          </div>
          <ChevronsUpDown className="h-4 w-4 opacity-50 shrink-0 ml-auto" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="p-0 max-h-72 overflow-auto"
        style={{ width: triggerRef.current?.offsetWidth }}
        align="start"
        sideOffset={4}
      >
        <Command>
          <CommandInput
            placeholder="Search options..."
            className="h-9"
            onValueChange={setSearchTerm}
            value={searchTerm}
          />
          {loading ? (
            <div className="p-2">
              {Array.from({ length: 4 }).map((_, idx) => (
                <Skeleton key={idx} className="h-8 w-full mb-2 last:mb-0" />
              ))}
            </div>
          ) : filteredOptions.length === 0 && searchTerm.trim() ? (
            <CommandEmpty>
              <div className="p-2 flex flex-col gap-2">
                <p className="text-sm text-muted-foreground">
                  No results found for "{searchTerm}".
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleCreate}
                  disabled={isCreating}
                  className="flex items-center gap-2 self-start"
                >
                  <Plus className="h-4 w-4" />
                  Create "{searchTerm}"
                </Button>
              </div>
            </CommandEmpty>
          ) : (
            <CommandGroup>
              {filteredOptions.map((option) => {
                const isSelected = selected.some(
                  (item) => item.value === option.value,
                );
                return (
                  <CommandItem
                    key={option.value}
                    value={option.label.toLowerCase()}
                    onSelect={() => handleSelect(option)}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        isSelected ? "opacity-100" : "opacity-0",
                      )}
                    />
                    {option.label}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          )}
        </Command>
      </PopoverContent>
    </Popover>
  );
};
