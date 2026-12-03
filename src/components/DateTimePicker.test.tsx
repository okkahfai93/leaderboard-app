import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DateTimePicker } from "@/components/DateTimePicker";
import { Calendar } from "@/components/ui/calendar";

describe("Calendar", () => {
  it("renders the selected month", () => {
    render(
      <Calendar
        mode="single"
        selected={new Date(2026, 11, 4)}
        defaultMonth={new Date(2026, 11, 1)}
      />,
    );

    expect(screen.getByText("December 2026")).toBeInTheDocument();
  });
});

describe("DateTimePicker", () => {
  it("shows the selected local date and time", () => {
    render(<DateTimePicker value="2026-12-04T18:30" onChange={() => undefined} />);
    expect(screen.getByText("Fri 4 Dec 2026, 6:30 PM")).toBeInTheDocument();
  });

  it("shows a placeholder when empty", () => {
    render(<DateTimePicker value="" onChange={() => undefined} />);
    expect(screen.getByText("Pick a date and time")).toBeInTheDocument();
  });
});
