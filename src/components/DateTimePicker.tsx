import { useState } from "react";
import { format } from "date-fns";
import { useTranslation } from "react-i18next";
import { CalendarIcon, Clock3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  type DateInputMode,
  parseLocalInput,
  toLocalDate,
  toLocalDateTime,
  withTime,
} from "@/lib/date-input";
import { dateFnsLocale, dateTimeFormatPattern } from "@/lib/format";
import { isChinese } from "@/i18n";
import { cn } from "@/lib/utils";

const DEFAULT_TIME = "18:00";

interface DateTimePickerProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  mode?: DateInputMode;
  placeholder?: string;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
}

export function DateTimePicker({
  id,
  value,
  onChange,
  mode = "datetime",
  placeholder,
  disabled,
  ariaLabel,
  className,
}: DateTimePickerProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const selected = parseLocalInput(value, mode);

  function changeDay(day: Date | undefined) {
    if (!day) return;
    if (mode === "date") {
      onChange(toLocalDate(day));
      setOpen(false);
      return;
    }
    const time = selected ? format(selected, "HH:mm") : DEFAULT_TIME;
    onChange(toLocalDateTime(withTime(day, time)));
  }

  function changeTime(nextTime: string) {
    if (!nextTime) return;
    const base = selected ?? new Date();
    onChange(toLocalDateTime(withTime(base, nextTime)));
  }

  const display = selected
    ? format(
        selected,
        mode === "date"
          ? isChinese()
            ? "yyyy年M月d日 EEE"
            : "EEE d MMM yyyy"
          : dateTimeFormatPattern(),
        { locale: dateFnsLocale() },
      )
    : null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          aria-label={ariaLabel}
          className={cn(
            "h-11 w-full justify-start rounded-xl border-white/10 bg-white/[0.04] px-3 text-left text-base font-normal shadow-sm hover:bg-white/[0.06] sm:text-sm",
            !display && "text-muted-foreground",
            className,
          )}
        >
          <CalendarIcon className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" />
          <span className="truncate">
            {display ?? placeholder ?? t(mode === "date" ? "common.pickDate" : "common.pickDateTime")}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto rounded-xl border-white/10 p-0">
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected}
          onSelect={changeDay}
          autoFocus
        />
        {mode === "datetime" && (
          <div className="flex items-center justify-between gap-3 border-t border-white/10 p-3">
            <div className="flex items-center gap-2">
              <Clock3 className="h-4 w-4 text-muted-foreground" />
              <Input
                type="time"
                aria-label={ariaLabel ?? t("common.time")}
                step={60}
                value={selected ? format(selected, "HH:mm") : ""}
                onChange={(event) => changeTime(event.target.value)}
                className="h-9 w-[7.75rem]"
              />
            </div>
            <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>
              {t("common.done")}
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
