import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { isSupabaseConfigured } from "@/lib/supabase";
import { AppLayout } from "@/app/layouts/AppLayout";
import { NotFoundPage } from "@/app/NotFoundPage";
import { HomeRedirect } from "@/app/HomeRedirect";
import { RequireAuth, RequireOrganizer, RequireAdmin } from "@/features/auth/guards";
import { FullPageSpinner } from "@/components/States";

const SetupPage = lazy(() =>
  import("@/features/auth/SetupPage").then((m) => ({ default: m.SetupPage })),
);
const LoginPage = lazy(() =>
  import("@/features/auth/LoginPage").then((m) => ({ default: m.LoginPage })),
);
const CallbackPage = lazy(() =>
  import("@/features/auth/CallbackPage").then((m) => ({ default: m.CallbackPage })),
);
const JoinPage = lazy(() =>
  import("@/features/join/JoinPage").then((m) => ({ default: m.JoinPage })),
);
const LeaderboardPage = lazy(() =>
  import("@/features/leaderboard/LeaderboardPage").then((m) => ({ default: m.LeaderboardPage })),
);
const EventsPage = lazy(() =>
  import("@/features/events/EventsPage").then((m) => ({ default: m.EventsPage })),
);
const EventDetailPage = lazy(() =>
  import("@/features/events/EventDetailPage").then((m) => ({ default: m.EventDetailPage })),
);
const PublicEventPage = lazy(() =>
  import("@/features/events/PublicEventPage").then((m) => ({ default: m.PublicEventPage })),
);
const FeedbackPage = lazy(() =>
  import("@/features/feedback/FeedbackPage").then((m) => ({ default: m.FeedbackPage })),
);
const WhatsNewPage = lazy(() =>
  import("@/features/whatsNew/WhatsNewPage").then((m) => ({ default: m.WhatsNewPage })),
);
const NotificationsPage = lazy(() =>
  import("@/features/notifications/NotificationsPage").then((m) => ({
    default: m.NotificationsPage,
  })),
);
const PublicFeedbackPage = lazy(() =>
  import("@/features/feedback/PublicFeedbackPage").then((m) => ({
    default: m.PublicFeedbackPage,
  })),
);
const AdminFeedbackPage = lazy(() =>
  import("@/features/feedback/AdminFeedbackPage").then((m) => ({ default: m.AdminFeedbackPage })),
);
const PilotInsightsPage = lazy(() =>
  import("@/features/admin/PilotInsightsPage").then((m) => ({ default: m.PilotInsightsPage })),
);
const MePage = lazy(() =>
  import("@/features/profile/MePage").then((m) => ({ default: m.MePage })),
);
const ProfilePage = lazy(() =>
  import("@/features/profile/ProfilePage").then((m) => ({ default: m.ProfilePage })),
);
const OrganizerLayout = lazy(() =>
  import("@/features/organizer/OrganizerLayout").then((m) => ({ default: m.OrganizerLayout })),
);
const OrganizerOverviewPage = lazy(() =>
  import("@/features/organizer/OrganizerOverviewPage").then((m) => ({
    default: m.OrganizerOverviewPage,
  })),
);
const SeasonPage = lazy(() =>
  import("@/features/organizer/SeasonPage").then((m) => ({ default: m.SeasonPage })),
);
const OrganizerEventsPage = lazy(() =>
  import("@/features/organizer/OrganizerEventsPage").then((m) => ({
    default: m.OrganizerEventsPage,
  })),
);
const ParticipantsPage = lazy(() =>
  import("@/features/organizer/ParticipantsPage").then((m) => ({ default: m.ParticipantsPage })),
);
const UserDirectoryPage = lazy(() =>
  import("@/features/admin/UserDirectoryPage").then((m) => ({ default: m.UserDirectoryPage })),
);
const UserDetailPage = lazy(() =>
  import("@/features/admin/UserDetailPage").then((m) => ({ default: m.UserDetailPage })),
);

export function App() {
  if (!isSupabaseConfigured) {
    return (
      <Suspense fallback={<FullPageSpinner />}>
        <Routes>
          <Route path="*" element={<SetupPage />} />
        </Routes>
      </Suspense>
    );
  }

  return (
    <Suspense fallback={<FullPageSpinner />}>
      <Routes>
        <Route path="/join/:slug" element={<JoinPage />} />
        <Route path="/e/:eventId" element={<PublicEventPage />} />
        <Route path="/e/:eventId/:mode" element={<PublicEventPage />} />
        <Route path="/feedback/public" element={<PublicFeedbackPage />} />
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
          <Route path="/whats-new" element={<WhatsNewPage />} />
          <Route
            path="/notifications"
            element={
              <RequireAuth>
                <NotificationsPage />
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
            <Route path="participants/:eventId" element={<ParticipantsPage />} />
            <Route
              path="admin/users"
              element={
                <RequireAdmin>
                  <UserDirectoryPage />
                </RequireAdmin>
              }
            />
            <Route
              path="admin/users/:profileId"
              element={
                <RequireAdmin>
                  <UserDetailPage />
                </RequireAdmin>
              }
            />
            <Route
              path="feedback"
              element={
                <RequireAdmin>
                  <AdminFeedbackPage />
                </RequireAdmin>
              }
            />
            <Route
              path="admin/insights"
              element={
                <RequireAdmin>
                  <PilotInsightsPage />
                </RequireAdmin>
              }
            />
            <Route path="close" element={<Navigate to="/organizer/season" replace />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
