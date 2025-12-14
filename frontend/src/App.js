import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, CssBaseline, Box } from '@mui/material';
import theme from './theme';
import './App.css';

// Kiosk Components
import KioskCheckIn from './components/kiosk/KioskCheckIn';
import KioskCheckOut from './components/kiosk/KioskCheckOut';
import KioskSuccess from './components/kiosk/KioskSuccess';

// Admin Components
import AdminLogin from './components/admin/AdminLogin';
import AdminDashboard from './components/admin/AdminDashboard';
import AdminSidebar from './components/admin/AdminSidebar';
import StudentsManagement from './components/admin/StudentsManagement';
import ParentsManagement from './components/admin/ParentsManagement';
import DailyReport from './components/admin/DailyReport';
import StudentReport from './components/admin/StudentReport';
import StudentDetails from './components/admin/StudentDetails';
import ParentDetails from './components/admin/ParentDetails';

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const isAuthenticated = sessionStorage.getItem('adminAuth');
  return isAuthenticated ? children : <Navigate to="/admin/login" />;
};

// Admin Layout Component
const AdminLayout = ({ children }) => (
  <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
    <AdminSidebar />
    <Box
      component="main"
      sx={{
        flexGrow: 1,
        minHeight: '100vh',
        ml: { xs: 0, md: '280px' },
        transition: 'margin 0.3s ease',
      }}
    >
      {children}
    </Box>
  </Box>
);

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Router>
        <Routes>
          {/* Kiosk Routes */}
          <Route path="/" element={<KioskCheckIn />} />
          <Route path="/check-out" element={<KioskCheckOut />} />
          <Route path="/success" element={<KioskSuccess />} />

          {/* Admin Routes */}
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <AdminLayout>
                  <AdminDashboard />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/dashboard"
            element={<Navigate to="/admin" replace />}
          />
          <Route
            path="/admin/students"
            element={
              <ProtectedRoute>
                <AdminLayout>
                  <StudentsManagement />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/students/:id"
            element={
              <ProtectedRoute>
                <AdminLayout>
                  <StudentDetails />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/parents"
            element={
              <ProtectedRoute>
                <AdminLayout>
                  <ParentsManagement />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/parents/:id"
            element={
              <ProtectedRoute>
                <AdminLayout>
                  <ParentDetails />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/reports/daily"
            element={
              <ProtectedRoute>
                <AdminLayout>
                  <DailyReport />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/reports/student/:id"
            element={
              <ProtectedRoute>
                <AdminLayout>
                  <StudentReport />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
        </Routes>
      </Router>
    </ThemeProvider>
  );
}

export default App;