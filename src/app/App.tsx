import { Navigate, Route, Routes } from "react-router-dom";
import { isSupabaseConfigured } from "@/lib/supabase";
import { AppLayout } from "@/app/layouts/AppLayout";
import { NotFoundPage } from "@/app/NotFoundPage";
import { HomeRedirect } from "@/app/HomeRedirect";
import { SetupPage } from "@/features/auth/SetupPage";
import { LoginPage } from "@/features/auth/LoginPage";
import { CallbackPage } from "@/features/auth/CallbackPage";
import { RequireAuth, RequireOrganizer, RequireAdventureMode, RequireAdmin } from "@/features/auth/guards";
import { JoinPage } from "@/features/join/JoinPage";
import { LeaderboardPage } from "@/features/leaderboard/LeaderboardPage";
import { EventsPage } from "@/features/events/EventsPage";
import { EventDetailPage } from "@/features/events/EventDetailPage";
import { PublicEventPage } from "@/features/events/PublicEventPage";
import { FeedbackPage } from "@/features/feedback/FeedbackPage";
import { AdminFeedbackPage } from "@/features/feedback/AdminFeedbackPage";
import { MePage } from "@/features/profile/MePage";
import { ProfilePage } from "@/features/profile/ProfilePage";
import { OrganizerLayout } from "@/features/organizer/OrganizerLayout";
import { OrganizerOverviewPage } from "@/features/organizer/OrganizerOverviewPage";
import { SeasonPage } from "@/features/organizer/SeasonPage";
import { OrganizerEventsPage } from "@/features/organizer/OrganizerEventsPage";
import { MappingsPage } from "@/features/organizer/MappingsPage";
import { ParticipantsPage } from "@/features/organizer/ParticipantsPage";
export function App() {
  if (!isSupabaseConfigured) {
    return (
      <Routes>
        <Route path="*" element={<SetupPage />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="/join/:slug" element={<JoinPage />} />
      <Route path="/e/:eventId" element={<PublicEventPage />} />
      <Route path="/e/:eventId/:mode" element={<PublicEventPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/auth/callback" element={<CallbackPage />} />

      <Route element={<AppLayout />}>
        <Route index element={<HomeRedirect />} />
        <Route
          path="/leaderboard"
          element={
            <RequireAuth>
              <LeaderboardPage />
            </RequireAuth>
          }
        />
        <Route
          path="/events"
          element={
            <RequireAuth>
              <EventsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/events/:id"
          element={
            <RequireAuth>
              <EventDetailPage />
            </RequireAuth>
          }
        />
        <Route
          path="/me"
          element={
            <RequireAuth>
              <MePage />
            </RequireAuth>
          }
        />
        <Route
          path="/profile/:id"
          element={
            <RequireAuth>
              <ProfilePage />
            </RequireAuth>
          }
        />
        <Route
          path="/feedback"
          element={
            <RequireAuth>
              <FeedbackPage />
            </RequireAuth>
          }
        />
        <Route
          path="/organizer"
          element={
            <RequireOrganizer>
              <OrganizerLayout />
            </RequireOrganizer>
          }
        >
          <Route index element={<OrganizerOverviewPage />} />
          <Route path="season" element={<SeasonPage />} />
          <Route path="events" element={<OrganizerEventsPage />} />
          <Route
            path="mappings"
            element={
              <RequireAdventureMode>
                <MappingsPage />
              </RequireAdventureMode>
            }
          />
          <Route path="participants/:eventId" element={<ParticipantsPage />} />
          <Route
            path="feedback"
            element={
              <RequireAdmin>
                <AdminFeedbackPage />
              </RequireAdmin>
            }
          />
          <Route path="close" element={<Navigate to="/organizer/season" replace />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
