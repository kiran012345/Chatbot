import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import RoleBasedRoute from "./components/RoleBasedRoute";
import { AppProvider } from "./context/AppContext";
import { AuthProvider } from "./context/AuthContext";
import MainLayout from "./layouts/MainLayout";
import AdminAnnouncements from "./pages/AdminAnnouncements";
import AdminCooperatives from "./pages/AdminCooperatives";
import AdminGrievances from "./pages/AdminGrievances";
import AdminUsers from "./pages/AdminUsers";
import AgriculturalAssistance from "./pages/AgriculturalAssistance";
import AgriculturalChat from "./pages/AgriculturalChat";
import Analytics from "./pages/Analytics";
import Announcements from "./pages/Announcements";
import AssistantPage from "./pages/AssistantPage";
import ChatbotAnalytics from "./pages/ChatbotAnalytics";
import CooperativeDetails from "./pages/CooperativeDetails";
import CooperativeDirectory from "./pages/CooperativeDirectory";
import CooperativeLawsPage from "./pages/CooperativeLawsPage";
import CooperativeRegistrationGuide from "./pages/CooperativeRegistrationGuide";
import CooperativeSearch from "./pages/CooperativeSearch";
import CropAdvisory from "./pages/CropAdvisory";
import CropDiseases from "./pages/CropDiseases";
import FinancialLiteracyPage from "./pages/FinancialLiteracyPage";
import ForgotPassword from "./pages/ForgotPassword";
import GovernmentSchemesPage from "./pages/GovernmentSchemesPage";
import GrievanceAnalytics from "./pages/GrievanceAnalytics";
import GrievanceDetails from "./pages/GrievanceDetails";
import KnowledgeBasePage from "./pages/KnowledgeBasePage";
import Login from "./pages/Login";
import MembershipGuidance from "./pages/MembershipGuidance";
import MyGrievances from "./pages/MyGrievances";
import MyProfile from "./pages/MyProfile";
import Notifications from "./pages/Notifications";
import NotificationSettings from "./pages/NotificationSettings";
import OverviewPage from "./pages/OverviewPage";
import PestManagement from "./pages/PestManagement";
import Register from "./pages/Register";
import RegisterGrievance from "./pages/RegisterGrievance";
import Reports from "./pages/Reports";
import ResetPassword from "./pages/ResetPassword";
import SchemeAnalytics from "./pages/SchemeAnalytics";
import SchemeDetailPage from "./pages/SchemeDetailPage";
import SettingsPage from "./pages/SettingsPage";
import SoilHealth from "./pages/SoilHealth";
import TrackGrievance from "./pages/TrackGrievance";
import VoiceAssistantPage from "./pages/VoiceAssistantPage";
import WeatherAdvisory from "./pages/WeatherAdvisory";

export default function App() {
  return (
    <AuthProvider>
      <AppProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            <Route element={<MainLayout />}>
              <Route path="/" element={<OverviewPage />} />
              <Route path="/assistant" element={<AssistantPage />} />
              <Route path="/voice" element={<VoiceAssistantPage />} />
              <Route path="/knowledge-base" element={<KnowledgeBasePage />} />
              <Route path="/laws" element={<CooperativeLawsPage />} />
              <Route path="/cooperatives" element={<CooperativeDirectory />} />
              <Route path="/cooperatives/search" element={<CooperativeSearch />} />
              <Route path="/cooperatives/membership-guidance" element={<MembershipGuidance />} />
              <Route path="/cooperatives/registration-guide" element={<CooperativeRegistrationGuide />} />
              <Route path="/cooperatives/:societyId" element={<CooperativeDetails />} />
              <Route path="/schemes" element={<GovernmentSchemesPage />} />
              <Route path="/schemes/:schemeId" element={<SchemeDetailPage />} />
              <Route path="/agriculture" element={<AgriculturalAssistance />} />
              <Route path="/agriculture/chat" element={<AgriculturalChat />} />
              <Route path="/agriculture/crop-advisory" element={<CropAdvisory />} />
              <Route path="/agriculture/diseases" element={<CropDiseases />} />
              <Route path="/agriculture/pests" element={<PestManagement />} />
              <Route path="/agriculture/soil-health" element={<SoilHealth />} />
              <Route path="/agriculture/weather" element={<WeatherAdvisory />} />
              <Route path="/finance" element={<FinancialLiteracyPage />} />
              <Route path="/grievances/track" element={<TrackGrievance />} />
              <Route path="/grievances/track/:trackingId" element={<TrackGrievance />} />
              <Route path="/announcements" element={<Announcements />} />
              <Route path="/settings" element={<SettingsPage />} />

              {/* Authenticated User Routes */}
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <MyProfile />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/grievances"
                element={
                  <ProtectedRoute>
                    <MyGrievances />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/grievances/register"
                element={
                  <ProtectedRoute>
                    <RegisterGrievance />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/grievances/:grievanceId"
                element={
                  <ProtectedRoute>
                    <GrievanceDetails />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/notifications"
                element={
                  <ProtectedRoute>
                    <Notifications />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/notifications/settings"
                element={
                  <ProtectedRoute>
                    <NotificationSettings />
                  </ProtectedRoute>
                }
              />

              {/* Role-Protected Administrator Routes */}
              <Route
                path="/admin/grievances"
                element={
                  <RoleBasedRoute allowedRoles={["admin", "super_admin"]}>
                    <AdminGrievances />
                  </RoleBasedRoute>
                }
              />
              <Route
                path="/admin/announcements"
                element={
                  <RoleBasedRoute allowedRoles={["admin", "super_admin"]}>
                    <AdminAnnouncements />
                  </RoleBasedRoute>
                }
              />
              <Route
                path="/admin/analytics"
                element={
                  <RoleBasedRoute allowedRoles={["admin", "super_admin"]}>
                    <Analytics />
                  </RoleBasedRoute>
                }
              />
              <Route
                path="/admin/analytics/grievances"
                element={
                  <RoleBasedRoute allowedRoles={["admin", "super_admin"]}>
                    <GrievanceAnalytics />
                  </RoleBasedRoute>
                }
              />
              <Route
                path="/admin/analytics/schemes"
                element={
                  <RoleBasedRoute allowedRoles={["admin", "super_admin"]}>
                    <SchemeAnalytics />
                  </RoleBasedRoute>
                }
              />
              <Route
                path="/admin/analytics/chatbot"
                element={
                  <RoleBasedRoute allowedRoles={["admin", "super_admin"]}>
                    <ChatbotAnalytics />
                  </RoleBasedRoute>
                }
              />
              <Route
                path="/admin/reports"
                element={
                  <RoleBasedRoute allowedRoles={["admin", "super_admin"]}>
                    <Reports />
                  </RoleBasedRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <RoleBasedRoute allowedRoles={["admin", "super_admin"]}>
                    <AdminUsers />
                  </RoleBasedRoute>
                }
              />
              <Route
                path="/admin/cooperatives"
                element={
                  <RoleBasedRoute allowedRoles={["admin", "super_admin"]}>
                    <AdminCooperatives />
                  </RoleBasedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AppProvider>
    </AuthProvider>
  );
}
