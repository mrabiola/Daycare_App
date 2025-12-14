import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import {
  Box,
  Container,
  Paper,
  Typography,
  CircularProgress,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Grid,
  Card,
  CardContent,
  TextField,
  Avatar,
  IconButton,
  Tooltip,
  Skeleton,
  alpha,
  useTheme,
} from '@mui/material';
import {
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  Logout as LogoutIcon,
  AccessTime as AccessTimeIcon,
  ArrowBack as ArrowBackIcon,
  CalendarToday as CalendarIcon,
  TrendingUp as TrendingIcon,
} from '@mui/icons-material';
import { format, parseISO, differenceInMinutes } from 'date-fns';

const StudentReport = () => {
  const theme = useTheme();
  const { studentId } = useParams();
  const [student, setStudent] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'));
  
  const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
  const authInfo = JSON.parse(sessionStorage.getItem('adminAuth') || '{}');
  
  const fetchStudentData = useCallback(async () => {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/api/admin/students/${studentId}`,
        {
          auth: {
            username: authInfo.username,
            password: authInfo.password
          }
        }
      );
      setStudent(response.data);
    } catch (err) {
      setError('Error loading student data');
      console.error(err);
    }
  }, [studentId, API_BASE_URL, authInfo.username, authInfo.password]);
  
  const fetchAttendanceData = useCallback(async () => {
    try {
      setLoading(true);
      const response = await axios.get(
        `${API_BASE_URL}/api/admin/students/${studentId}/attendance?month=${selectedMonth}`,
        {
          auth: {
            username: authInfo.username,
            password: authInfo.password
          }
        }
      );
      setAttendance(response.data || []);
      setError('');
    } catch (err) {
      setError('Error loading attendance data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [studentId, selectedMonth, API_BASE_URL, authInfo.username, authInfo.password]);
  
  useEffect(() => {
    fetchStudentData();
  }, [fetchStudentData]);
  
  useEffect(() => {
    fetchAttendanceData();
  }, [fetchAttendanceData]);
  
  const attendanceArray = Array.isArray(attendance) ? attendance : [];
  
  const stats = {
    totalDays: attendanceArray.length,
    present: attendanceArray.filter(a => a.checked_in).length,
    absent: attendanceArray.filter(a => !a.checked_in).length,
    averageDuration: (() => {
      const completed = attendanceArray.filter(a => a.checked_in && a.checked_out);
      if (completed.length === 0) return 0;
      const total = completed.reduce((acc, curr) => {
        try {
          const duration = differenceInMinutes(
            parseISO(curr.check_out_time),
            parseISO(curr.check_in_time)
          );
          return acc + duration;
        } catch {
          return acc;
        }
      }, 0);
      return total / completed.length;
    })(),
  };
  
  const attendanceRate = stats.totalDays > 0 
    ? Math.round((stats.present / stats.totalDays) * 100) 
    : 0;

  const StatCard = ({ title, value, icon, gradient, subtitle }) => (
    <Card
      sx={{
        height: '100%',
        background: typeof gradient === 'function' ? gradient(theme) : gradient,
        color: 'white',
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 3,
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

  const getStatusChip = (record) => {
    if (record.checked_out) {
      return <Chip label="Checked Out" size="small" sx={{ bgcolor: alpha(theme.palette.grey[500], 0.1), color: theme.palette.grey[700] }} />;
    }
    if (record.checked_in) {
      return <Chip label="Present" size="small" color="success" />;
    }
    return <Chip label="Absent" size="small" color="error" />;
  };
  
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', py: 4 }}>
      <Container maxWidth="xl">
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4, flexWrap: 'wrap', gap: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <IconButton
              component={Link}
              to={`/admin/students/${studentId}`}
              sx={{
                bgcolor: alpha(theme.palette.primary.main, 0.1),
                '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.2) },
              }}
            >
              <ArrowBackIcon />
            </IconButton>
            <Box>
              <Typography variant="h4" sx={{ fontWeight: 700, color: 'text.primary', mb: 0.5 }}>
                Attendance Report
              </Typography>
              <Typography variant="body1" color="text.secondary">
                {student?.full_name || student?.name || 'Loading...'}
              </Typography>
            </Box>
          </Box>
          <TextField
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            size="small"
            sx={{
              minWidth: 200,
              '& .MuiOutlinedInput-root': {
                borderRadius: 2,
              }
            }}
            InputProps={{
              startAdornment: <CalendarIcon color="action" sx={{ mr: 1 }} />,
            }}
          />
        </Box>
        
        {error && (
          <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}
        
        {/* Stats Cards */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title="Present Days"
              value={stats.present}
              icon={<CheckCircleIcon sx={{ fontSize: 28 }} />}
              gradient="linear-gradient(135deg, #10B981 0%, #34D399 100%)"
              subtitle={`out of ${stats.totalDays} days`}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title="Absent Days"
              value={stats.absent}
              icon={<CancelIcon sx={{ fontSize: 28 }} />}
              gradient="linear-gradient(135deg, #EF4444 0%, #F87171 100%)"
              subtitle="missed days"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title="Attendance Rate"
              value={`${attendanceRate}%`}
              icon={<TrendingIcon sx={{ fontSize: 28 }} />}
              gradient={(t) => `linear-gradient(135deg, ${t.palette.primary.main} 0%, ${t.palette.info.main} 100%)`}
              subtitle="this month"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title="Avg. Duration"
              value={`${Math.floor(stats.averageDuration / 60)}h ${Math.round(stats.averageDuration % 60)}m`}
              icon={<AccessTimeIcon sx={{ fontSize: 28 }} />}
              gradient="linear-gradient(135deg, #06B6D4 0%, #22D3EE 100%)"
              subtitle="per day"
            />
          </Grid>
        </Grid>
        
        {/* Attendance Table */}
        <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
                  <TableCell sx={{ fontWeight: 600 }}>Date</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Check In</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Check Out</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Duration</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Checked By</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  [...Array(5)].map((_, index) => (
                    <TableRow key={index}>
                      <TableCell><Skeleton width={100} /></TableCell>
                      <TableCell><Skeleton width={80} /></TableCell>
                      <TableCell><Skeleton width={80} /></TableCell>
                      <TableCell><Skeleton width={80} /></TableCell>
                      <TableCell><Skeleton width={60} /></TableCell>
                      <TableCell><Skeleton width={100} /></TableCell>
                    </TableRow>
                  ))
                ) : attendanceArray.length > 0 ? (
                  attendanceArray.map((record, index) => {
                    let duration = null;
                    if (record.checked_in && record.checked_out) {
                      try {
                        duration = differenceInMinutes(
                          parseISO(record.check_out_time),
                          parseISO(record.check_in_time)
                        );
                      } catch {}
                    }
                    
                    return (
                      <TableRow 
                        key={record.date || index}
                        sx={{ 
                          '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.02) },
                          transition: 'background 0.2s',
                        }}
                      >
                        <TableCell>
                          <Typography variant="body2" sx={{ fontWeight: 500 }}>
                            {record.date ? format(parseISO(record.date), 'MMM d, yyyy') : '-'}
                          </Typography>
                        </TableCell>
                        <TableCell>{getStatusChip(record)}</TableCell>
                        <TableCell>
                          {record.check_in_time ? (
                            <Typography variant="body2" sx={{ color: 'success.main', fontWeight: 500 }}>
                              {format(parseISO(record.check_in_time), 'h:mm a')}
                            </Typography>
                          ) : (
                            <Typography variant="body2" color="text.secondary">—</Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          {record.check_out_time ? (
                            <Typography variant="body2" sx={{ fontWeight: 500 }}>
                              {format(parseISO(record.check_out_time), 'h:mm a')}
                            </Typography>
                          ) : (
                            <Typography variant="body2" color="text.secondary">—</Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          {duration !== null ? (
                            <Chip
                              icon={<AccessTimeIcon sx={{ fontSize: 14 }} />}
                              label={`${Math.floor(duration / 60)}h ${duration % 60}m`}
                              size="small"
                              variant="outlined"
                              color="info"
                            />
                          ) : record.checked_in && !record.checked_out ? (
                            <Chip label="In Progress" size="small" color="success" variant="outlined" />
                          ) : (
                            <Typography variant="body2" color="text.secondary">—</Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" color="text.secondary">
                            {record.checked_out ? record.check_out_by : record.check_in_by || '—'}
                          </Typography>
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 8 }}>
                      <Box sx={{ textAlign: 'center' }}>
                        <CalendarIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
                        <Typography variant="h6" color="text.secondary">
                          No attendance records
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          No data for {format(parseISO(`${selectedMonth}-01`), 'MMMM yyyy')}
                        </Typography>
                      </Box>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      </Container>
    </Box>
  );
};

export default StudentReport;
