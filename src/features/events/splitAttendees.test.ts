import { describe, expect, it } from "vitest";
import { splitAttendees } from "@/features/events/splitAttendees";
import type { AttendanceStatus, EventParticipant, Profile, RsvpStatus } from "@/types/db";
import type { AttendeeRow } from "@/types/domain";

function attendee(id: string, attendance: AttendanceStatus, rsvp: RsvpStatus | null): AttendeeRow {
  return {
    participant: {
      id: `participant-${id}`,
      event_id: "event-1",
      profile_id: `profile-${id}`,
      rsvp_status: rsvp,
      attendance_status: attendance,
      title_id: null,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    } satisfies EventParticipant,
    profile: { id: `profile-${id}`, display_name: id } as unknown as Profile,
    character: null,
  };
}

describe("splitAttendees", () => {
  it("keeps joined rows in participants and every other row in rsvps", () => {
    const attendees = [
      attendee("joined", "attended", "going"),
      attendee("going", "registered", "going"),
      attendee("not-going", "registered", "not_going"),
      attendee("no-rsvp", "registered", null),
      attendee("no-show", "no_show", null),
    ];

    const { participants, rsvps } = splitAttendees(attendees);

    expect(participants.map((row) => row.profile.display_name)).toEqual(["joined"]);
    expect(rsvps.map((row) => row.profile.display_name)).toEqual([
      "going",
      "not-going",
      "no-rsvp",
      "no-show",
    ]);
  });
});
