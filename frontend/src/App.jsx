import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";
import ProtectedRoute from "./routes/ProtectedRoute.jsx";
import Home from "./pages/public/home/Home.jsx";
import Login from "./pages/auth/Login.jsx";
import Dashboard from "./pages/dashboard/Dashboard.jsx";
import Profile from "./pages/profile/Profile.jsx";
import Roles from "./pages/roles/Roles.jsx";
import Users from "./pages/users/Users.jsx";
import Programs from "./pages/programs/Programs.jsx";
import Curriculum from "./pages/curriculum/Curriculum.jsx";
import Batches from "./pages/batches/Batches.jsx";
import BatchDetail from "./pages/batches/BatchDetail.jsx";
// admissions pages are under /admissions, but not included in the main app layout
import Admissions from "./pages/admissions/Admissions.jsx";
import PublicApply from "./pages/admissions/PublicApply.jsx";
import MyApplications from "./pages/admissions/MyApplications.jsx";
import MyBatches from "./pages/learning/MyBatches.jsx";
import BatchLearning from "./pages/learning/BatchLearning.jsx";
import LessonView from "./pages/learning/LessonView.jsx";
import MySessions from "./pages/live-sessions/MySessions.jsx";
import LessonEditor from "./pages/content/LessonEditor.jsx";
import AssessmentEditor from "./pages/assessments/AssessmentEditor.jsx";
import StudentAssessments from "./pages/assessments/StudentAssessments.jsx";
import TakeAssessment from "./pages/assessments/TakeAssessment.jsx";
import AttemptsList from "./pages/assessments/AttemptsList.jsx";
import GradeAttempt from "./pages/assessments/GradeAttempt.jsx";
import StudentProgress from "./pages/progression/StudentProgress.jsx";
// finance
import FinanceDashboard from "./pages/finance/FinanceDashboard.jsx";
import InvoiceList from "./pages/finance/InvoiceList.jsx";
import InvoiceDetail from "./pages/finance/InvoiceDetail.jsx";
import PaymentList from "./pages/finance/PaymentList.jsx";
import RefundList from "./pages/finance/RefundList.jsx";
import Reports from "./pages/finance/Reports.jsx";
import MyFinance from "./pages/finance/MyFinance.jsx";
import CertificateList from "./pages/certificates/CertificateList.jsx";
import TemplatesPage from "./pages/certificates/TemplatesPage.jsx";
import MyCertificates from "./pages/certificates/MyCertificates.jsx";
import VerifyCertificate from "./pages/certificates/VerifyCertificate.jsx";
import Preferences from "./pages/notifications/Preferences.jsx";
import Broadcast from "./pages/notifications/Broadcast.jsx";
import AuditLog from "./pages/notifications/AuditLog.jsx";
import Departments from "./pages/hr/Departments.jsx";
import Employees from "./pages/hr/Employees.jsx";
import LeaveRequests from "./pages/hr/LeaveRequests.jsx";
import MyLeave from "./pages/hr/MyLeave.jsx";
// project
import AdminProjects from "./pages/projects/AdminProjects.jsx";
import AdminProjectDetail from "./pages/projects/AdminProjectDetail.jsx";
import AdminSubmissionDetail from "./pages/projects/AdminSubmissionDetail.jsx";
import StudentProjects from "./pages/projects/StudentProjects.jsx";
import StudentProjectDetail from "./pages/projects/StudentProjectDetail.jsx";
import ForgotPassword from "./pages/auth/ForgotPassword.jsx";
import ResetPassword from "./pages/auth/ResetPassword.jsx";
import VerifyEmail from "./pages/auth/VerifyEmail.jsx";
import Register from "./pages/auth/Register.jsx";
import AssessmentsList from "./pages/assessments/AssessmentsList.jsx";
import StudentCourseDetail from "./pages/learning/StudentCourseDetail.jsx";
import MyCourses from "./pages/learning/MyCourses.jsx";
import MyProfile from "./pages/learning/MyProfile.jsx";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/apply/:code" element={<PublicApply />} />
          <Route path="/verify/:code?" element={<VerifyCertificate />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/roles" element={<Roles />} />
            <Route path="/users" element={<Users />} />
            <Route path="/programs" element={<Programs />} />
            <Route path="/curriculum" element={<Curriculum />} />
            <Route path="/batches" element={<Batches />} />
            <Route path="/batches/:id" element={<BatchDetail />} />
            <Route path="/admissions" element={<Admissions />} />
            <Route path="/my-batches" element={<MyBatches />} />
            <Route path="/finance" element={<FinanceDashboard />} />
            <Route path="/finance/invoices" element={<InvoiceList />} />
            <Route path="/finance/invoices/:id" element={<InvoiceDetail />} />
            <Route path="/finance/payments" element={<PaymentList />} />
            <Route path="/certificates" element={<CertificateList />} />
            <Route path="/certificates/templates" element={<TemplatesPage />} />
            <Route path="/my-leave" element={<MyLeave />} />
            <Route path="/assessments" element={<AssessmentsList />} />
            <Route path="/dashboard" element={<MyCourses />} />

            <Route path="/my-batches" element={<MyCourses />} />
            <Route path="/my-profile" element={<MyProfile />} />
            <Route
              path="/learning/:batchId"
              element={<StudentCourseDetail />}
            />
            <Route
              path="/learning/my-certificates"
              element={<MyCertificates />}
            />
            <Route
              path="/learning/:batchId/progress"
              element={<StudentProgress />}
            />
            <Route path="/my-applications" element={<MyApplications />} />
            <Route path="/learning/:batchId" element={<BatchLearning />} />
            <Route path="/my-sessions" element={<MySessions />} />
            <Route path="/lessons/:lessonId/edit" element={<LessonEditor />} />
            <Route path="/finance" element={<FinanceDashboard />} />
            <Route path="/finance/invoices" element={<InvoiceList />} />
            <Route path="/finance/invoices/:id" element={<InvoiceDetail />} />
            <Route path="/finance/payments" element={<PaymentList />} />
            <Route path="/finance/refunds" element={<RefundList />} />
            <Route path="/finance/reports" element={<Reports />} />
            <Route path="/learning/my-finance" element={<MyFinance />} />
            <Route path="/notifications" element={<Preferences />} />
            <Route path="/hr/departments" element={<Departments />} />
            <Route path="/hr/employees" element={<Employees />} />
            <Route path="/hr/leave" element={<LeaveRequests />} />
            <Route path="/projects" element={<AdminProjects />} />
            <Route path="/projects/:id" element={<AdminProjectDetail />} />
            <Route
              path="/projects/:id/submissions/:submissionId"
              element={<AdminSubmissionDetail />}
            />
            <Route
              path="/learning/:batchId/projects"
              element={<StudentProjects />}
            />
            <Route
              path="/learning/:batchId/projects/:projectId"
              element={<StudentProjectDetail />}
            />
            <Route
              path="/notifications/preferences"
              element={<Preferences />}
            />
            <Route path="/admin/notifications" element={<Broadcast />} />
            <Route path="/admin/audit" element={<AuditLog />} />
            <Route
              path="/learning/:batchId/assessments"
              element={<StudentAssessments />}
            />
            <Route
              path="/learning/:batchId/assessments/:assessmentId"
              element={<TakeAssessment />}
            />
            <Route
              path="/assessments/:assessmentId/attempts"
              element={<AttemptsList />}
            />
            <Route
              path="/assessments/:assessmentId/attempts/:attemptId"
              element={<GradeAttempt />}
            />
            <Route
              path="/assessments/:assessmentId/edit"
              element={<AssessmentEditor />}
            />

            <Route
              path="/learning/:batchId/lessons/:lessonId"
              element={<LessonView />}
            />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
