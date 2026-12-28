import { Route, Routes } from 'react-router'
import Navbar from './components/Navbar.jsx'
import RequireRole from './components/RequireRole.jsx'
import LandingPage from './pages/LandingPage.jsx'
import ExploreEventsPage from './pages/ExploreEventsPage.jsx'
import EventDetailPage from './pages/EventDetailPage.jsx'
import MyTicketsPage from './pages/MyTicketsPage.jsx'
import CreatorDashboardPage from './pages/CreatorDashboardPage.jsx'
import EventEditorPage from './pages/EventEditorPage.jsx'
import ParticipantsPage from './pages/ParticipantsPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'

export default function App() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />
      <main className="mx-auto w-full min-w-0 max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 xl:px-10">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/events" element={<ExploreEventsPage />} />
          <Route path="/events/:eventId" element={<EventDetailPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route element={<RequireRole role="USER" />}>
            <Route path="/tickets" element={<MyTicketsPage />} />
          </Route>
          <Route element={<RequireRole role="ADMIN" />}>
            <Route path="/creator">
              <Route index element={<CreatorDashboardPage />} />
              <Route path="events/new" element={<EventEditorPage />} />
              <Route path="events/:eventId/edit" element={<EventEditorPage />} />
              <Route path="events/:eventId/participants" element={<ParticipantsPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </div>
  )
}
