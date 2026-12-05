import * as React from "react";
import { format } from "date-fns";
import type { Locale } from "date-fns";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { DayPicker, getDefaultClassNames } from "react-day-picker";
import type { DayButton, WeekNumberProps } from "react-day-picker";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { dateFnsLocale } from "@/lib/format";

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  captionLayout = "label",
  formatters,
  components,
  locale,
  ...props
}: React.ComponentProps<typeof DayPicker>) {
  useTranslation();
  const defaultClassNames = getDefaultClassNames();
  const resolvedLocale = (locale ?? dateFnsLocale()) as Locale;

  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn("group/calendar p-3 [--cell-size:2.25rem]", className)}
      captionLayout={captionLayout}
      locale={resolvedLocale as React.ComponentProps<typeof DayPicker>["locale"]}
      formatters={{
        formatMonthDropdown: (date) => format(date, "MMM", { locale: resolvedLocale }),
        ...formatters,
      }}
      classNames={{
        root: cn("w-fit", defaultClassNames.root),
        months: cn("relative flex flex-col gap-4 md:flex-row", defaultClassNames.months),
        month: cn("flex w-full flex-col gap-4", defaultClassNames.month),
        nav: cn(
          "absolute inset-x-0 top-0 flex w-full items-center justify-between gap-1",
          defaultClassNames.nav,
        ),
        button_previous: cn(
          "inline-flex h-[var(--cell-size)] w-[var(--cell-size)] select-none items-center justify-center rounded-lg p-0 text-muted-foreground opacity-70 transition-opacity hover:bg-muted hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none aria-disabled:opacity-40",
          defaultClassNames.button_previous,
        ),
        button_next: cn(
          "inline-flex h-[var(--cell-size)] w-[var(--cell-size)] select-none items-center justify-center rounded-lg p-0 text-muted-foreground opacity-70 transition-opacity hover:bg-muted hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none aria-disabled:opacity-40",
          defaultClassNames.button_next,
        ),
        month_caption: cn(
          "flex h-[var(--cell-size)] w-full items-center justify-center px-[var(--cell-size)] text-sm font-semibold",
          defaultClassNames.month_caption,
        ),
        dropdowns: cn(
          "flex h-[var(--cell-size)] w-full items-center justify-center gap-1.5 text-sm font-medium",
          defaultClassNames.dropdowns,
        ),
        dropdown_root: cn(
          "relative rounded-lg border border-border",
          defaultClassNames.dropdown_root,
        ),
        dropdown: cn("absolute inset-0 bg-popover opacity-0", defaultClassNames.dropdown),
        caption_label: cn(
          "select-none font-medium",
          captionLayout === "label"
            ? "text-sm"
            : "flex h-8 items-center gap-1 rounded-lg pl-2 pr-1 text-sm [&>svg]:size-3.5 [&>svg]:text-muted-foreground",
          defaultClassNames.caption_label,
        ),
        month_grid: cn("w-full border-collapse", defaultClassNames.month_grid),
        weekdays: cn("flex", defaultClassNames.weekdays),
        weekday: cn(
          "flex-1 select-none rounded-lg text-center text-[0.75rem] font-normal uppercase tracking-wide text-muted-foreground",
          defaultClassNames.weekday,
        ),
        week: cn("mt-1 flex w-full", defaultClassNames.week),
        week_number_header: cn(
          "w-[var(--cell-size)] select-none",
          defaultClassNames.week_number_header,
        ),
        week_number: cn(
          "select-none text-[0.75rem] text-muted-foreground",
          defaultClassNames.week_number,
        ),
        day: cn(
          "group/day relative flex aspect-square h-full w-full select-none items-center justify-center p-0 text-center",
          defaultClassNames.day,
        ),
        range_start: cn("rounded-l-lg bg-accent", defaultClassNames.range_start),
        range_middle: cn("rounded-none", defaultClassNames.range_middle),
        range_end: cn("rounded-r-lg bg-accent", defaultClassNames.range_end),
        today: cn("rounded-lg", defaultClassNames.today),
        outside: cn("text-muted-foreground", defaultClassNames.outside),
        disabled: cn("text-muted-foreground opacity-50", defaultClassNames.disabled),
        hidden: cn("invisible", defaultClassNames.hidden),
        ...classNames,
      }}
      components={{
        Chevron: ({ className, orientation, size, disabled: _disabled, ...chevronProps }) => {
          const iconClassName = cn("h-4 w-4", className);
          if (orientation === "left") {
            return <ChevronLeft size={size} className={iconClassName} {...chevronProps} />;
          }
          if (orientation === "right") {
            return <ChevronRight size={size} className={iconClassName} {...chevronProps} />;
          }
          return <ChevronDown size={size} className={iconClassName} {...chevronProps} />;
        },
        DayButton: CalendarDayButton,
        WeekNumber: ({ children, week: _week, ...weekProps }: WeekNumberProps) => (
          <td {...weekProps}>
            <div className="flex h-[var(--cell-size)] w-[var(--cell-size)] items-center justify-center text-center">
              {children}
            </div>
          </td>
        ),
        ...components,
      }}
      {...props}
    />
  );
}

function CalendarDayButton({
  className,
  day,
  modifiers,
  ...props
}: React.ComponentProps<typeof DayButton>) {
  const ref = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    if (modifiers.focused) ref.current?.focus();
  }, [modifiers.focused]);

  return (
    <button
      ref={ref}
      type="button"
      data-day={day.date.toLocaleDateString()}
      data-selected-single={
        modifiers.selected &&
        !modifiers.range_start &&
        !modifiers.range_end &&
        !modifiers.range_middle
      }
      data-today={modifiers.today || undefined}
      className={cn(
        "inline-flex h-[var(--cell-size)] w-[var(--cell-size)] items-center justify-center rounded-lg p-0 text-sm font-normal text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40",
        modifiers.outside && "text-muted-foreground/40",
        modifiers.today && !modifiers.selected && "font-semibold text-amber-700 dark:text-primary",
        "data-[selected-single=true]:bg-primary data-[selected-single=true]:font-semibold data-[selected-single=true]:text-primary-foreground data-[selected-single=true]:hover:bg-primary/90",
        className,
      )}
      {...props}
    />
  );
}

export { Calendar, CalendarDayButton };
