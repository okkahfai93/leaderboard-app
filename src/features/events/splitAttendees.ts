import type { AttendeeRow } from "@/types/domain";

export function splitAttendees(attendees: AttendeeRow[]) {
  return {
    participants: attendees.filter((row) => row.participant.attendance_status === "attended"),
    rsvps: attendees.filter((row) => row.participant.attendance_status !== "attended"),
  };
}
