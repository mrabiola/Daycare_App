import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import {
  Box,
  Container,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  Alert,
  Skeleton,
  Chip,
  Avatar,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Tooltip,
  alpha,
  useTheme,
} from '@mui/material';
import {
  People as PeopleIcon,
  FamilyRestroom as FamilyIcon,
  CheckCircle as CheckInIcon,
  Logout as CheckOutIcon,
  Warning as AbsentIcon,
  CalendarToday as CalendarIcon,
  ArrowForward as ArrowIcon,
  Refresh as RefreshIcon,
  TrendingUp as TrendingIcon,
  School as SchoolIcon,
  Home as KioskIcon,
} from '@mui/icons-material';
import { format } from 'date-fns';

const AdminDashboard = () => {
  const theme = useTheme();
  const [dailyStatus, setDailyStatus] = useState(null);
  const [studentCount, setStudentCount] = useState(0);
  const [parentCount, setParentCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
  const authInfo = JSON.parse(sessionStorage.getItem('adminAuth') || '{}');
  
  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      const config = {
        auth: {
          username: authInfo.username,
          password: authInfo.password
        }
      };
      
      const [statusRes, studentsRes, parentsRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/admin/daily-status`, config).catch(() => ({ data: {} })),
        axios.get(`${API_BASE_URL}/api/admin/students`, config).catch(() => ({ data: [] })),
        axios.get(`${API_BASE_URL}/api/admin/parents`, config).catch(() => ({ data: [] }))
      ]);
      
      setDailyStatus(statusRes.data);
      setStudentCount(Array.isArray(studentsRes.data) ? studentsRes.data.length : 0);
      setParentCount(Array.isArray(parentsRes.data) ? parentsRes.data.length : 0);
      setError('');
    } catch (err) {
      setError('Error loading dashboard data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [API_BASE_URL, authInfo.username, authInfo.password]);
  
  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);
  
  const stats = {
    present: dailyStatus?.present || 0,
    checkedOut: dailyStatus?.checked_out || 0,
    absent: dailyStatus?.absent || 0
  };

  const StatCard = ({ title, value, icon, gradient, subtitle }) => (
    <Card
      sx={{
        height: '100%',
        background: typeof gradient === 'function' ? gradient(theme) : gradient,
        color: 'white',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <CardContent sx={{ position: 'relative', zIndex: 1 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Box>
            <Typography variant="body2" sx={{ opacity: 0.9, mb: 1, fontWeight: 500 }}>
              {title}
            </Typography>
            <Typography variant="h3" sx={{ fontWeight: 700, mb: 0.5 }}>
              {loading ? <Skeleton width={60} sx={{ bgcolor: 'rgba(255,255,255,0.2)' }} /> : value}
            </Typography>
            {subtitle && (
              <Typography variant="caption" sx={{ opacity: 0.8 }}>
                {subtitle}
              </Typography>
            )}
          </Box>
          <Avatar
            sx={{
              width: 56,
              height: 56,
              bgcolor: 'rgba(255,255,255,0.2)',
              backdropFilter: 'blur(10px)',
            }}
          >
            {icon}
          </Avatar>
        </Box>
      </CardContent>
      {/* Decorative circle */}
      <Box
        sx={{
          position: 'absolute',
          right: -20,
          bottom: -20,
          width: 120,
          height: 120,
          borderRadius: '50%',
          bgcolor: 'rgba(255,255,255,0.1)',
        }}
      />
    </Card>
  );
  
  const QuickActionCard = ({ title, description, icon, to, color }) => (
    <Card
      component={Link}
      to={to}
      sx={{
        height: '100%',
        textDecoration: 'none',
        cursor: 'pointer',
        transition: 'all 0.3s ease',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: `0 12px 40px ${alpha(color, 0.25)}`,
          '& .action-icon': {
            transform: 'translateX(4px)',
          },
        },
      }}
    >
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
          <Avatar sx={{ bgcolor: alpha(color, 0.12), color: color }}>
            {icon}
          </Avatar>
          <ArrowIcon className="action-icon" sx={{ ml: 'auto', color: 'text.secondary', transition: 'transform 0.2s' }} />
        </Box>
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.5, color: 'text.primary' }}>
          {title}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {description}
        </Typography>
      </CardContent>
    </Card>
  );
  
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', py: 4 }}>
      <Container maxWidth="xl">
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 700, color: 'text.primary', mb: 0.5 }}>
              Dashboard
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Welcome back! Here's what's happening today.
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Tooltip title="Refresh data">
              <IconButton onClick={fetchDashboardData} disabled={loading}>
                <RefreshIcon />
              </IconButton>
            </Tooltip>
            <Button
              component={Link}
              to="/"
              variant="outlined"
              startIcon={<KioskIcon />}
            >
              Kiosk Mode
            </Button>
          </Box>
        </Box>
        
        {error && (
          <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}
        
        {/* Stats Grid */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} sm={6} lg={3}>
            <StatCard
              title="Total Students"
              value={studentCount}
              icon={<SchoolIcon />}
              gradient={(t) => `linear-gradient(135deg, ${t.palette.primary.main} 0%, ${t.palette.info.main} 100%)`}
              subtitle="Enrolled students"
            />
          </Grid>
          <Grid item xs={12} sm={6} lg={3}>
            <StatCard
              title="Currently Present"
              value={stats.present}
              icon={<CheckInIcon />}
              gradient="linear-gradient(135deg, #10B981 0%, #34D399 100%)"
              subtitle="Checked in today"
            />
          </Grid>
          <Grid item xs={12} sm={6} lg={3}>
            <StatCard
              title="Checked Out"
              value={stats.checkedOut}
              icon={<CheckOutIcon />}
              gradient="linear-gradient(135deg, #F59E0B 0%, #FBBF24 100%)"
              subtitle="Left for the day"
            />
          </Grid>
          <Grid item xs={12} sm={6} lg={3}>
            <StatCard
              title="Total Parents"
              value={parentCount}
              icon={<FamilyIcon />}
              gradient={(t) => `linear-gradient(135deg, ${t.palette.secondary.main} 0%, ${t.palette.secondary.light} 100%)`}
              subtitle="Registered guardians"
            />
          </Grid>
        </Grid>
        
        {/* Main Content Grid */}
        <Grid container spacing={3}>
          {/* Recent Activity */}
          <Grid item xs={12} lg={8}>
            <Card>
              <CardContent sx={{ p: 0 }}>
                <Box sx={{ p: 3, borderBottom: 1, borderColor: 'divider', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                      Recent Activity
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Today's check-in and check-out activity
                    </Typography>
                  </Box>
                  <Chip
                    icon={<CalendarIcon sx={{ fontSize: 16 }} />}
                    label={format(new Date(), 'MMM dd, yyyy')}
                    size="small"
                    sx={{ bgcolor: alpha(theme.palette.primary.main, 0.1), color: 'primary.main' }}
                  />
                </Box>
                
                {loading ? (
                  <Box sx={{ p: 3 }}>
                    {[1, 2, 3].map((i) => (
                      <Skeleton key={i} height={60} sx={{ mb: 1 }} />
                    ))}
                  </Box>
                ) : dailyStatus?.recent_activity?.length > 0 ? (
                  <TableContainer>
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableCell>Student</TableCell>
                          <TableCell>Action</TableCell>
                          <TableCell>Time</TableCell>
                          <TableCell>Staff Member</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {dailyStatus.recent_activity.slice(0, 5).map((activity, index) => (
                          <TableRow key={index}>
                            <TableCell>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                <Avatar sx={{ width: 36, height: 36, bgcolor: alpha(theme.palette.primary.main, 0.1), color: 'primary.main', fontSize: '0.875rem' }}>
                                  {activity.student_name?.charAt(0) || 'S'}
                                </Avatar>
                                <Typography variant="body2" fontWeight={500}>
                                  {activity.student_name}
                                </Typography>
                              </Box>
                            </TableCell>
                            <TableCell>
                              <Chip
                                size="small"
                                label={activity.action === 'check-in' ? 'Checked In' : 'Checked Out'}
                                color={activity.action === 'check-in' ? 'success' : 'default'}
                                sx={{ fontWeight: 500 }}
                              />
                            </TableCell>
                            <TableCell>
                              <Typography variant="body2" color="text.secondary">
                                {new Date(activity.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Typography variant="body2" color="text.secondary">
                                {activity.staff_member || 'System'}
                              </Typography>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                ) : (
                  <Box sx={{ p: 6, textAlign: 'center' }}>
                    <TrendingIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 2 }} />
                    <Typography color="text.secondary">
                      No activity recorded today yet
                    </Typography>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>
          
          {/* Quick Actions */}
          <Grid item xs={12} lg={4}>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
              Quick Actions
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6} lg={12}>
                <QuickActionCard
                  title="Manage Students"
                  description="Add, edit, or remove student records"
                  icon={<PeopleIcon />}
                  to="/admin/students"
                  color={theme.palette.primary.main}
                />
              </Grid>
              <Grid item xs={12} sm={6} lg={12}>
                <QuickActionCard
                  title="Manage Parents"
                  description="View and manage parent information"
                  icon={<FamilyIcon />}
                  to="/admin/parents"
                  color={theme.palette.secondary.main}
                />
              </Grid>
              <Grid item xs={12} sm={6} lg={12}>
                <QuickActionCard
                  title="Daily Report"
                  description="View today's attendance report"
                  icon={<CalendarIcon />}
                  to="/admin/reports/daily"
                  color={theme.palette.success.main}
                />
              </Grid>
            </Grid>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
};

export default AdminDashboard;