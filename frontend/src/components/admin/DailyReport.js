import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import {
  Box,
  Container,
  Grid,
  Card,
  CardContent,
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
  Paper,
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
  Refresh as RefreshIcon,
  CalendarToday as CalendarIcon,
  AccessTime as TimeIcon,
  Person as PersonIcon,
} from '@mui/icons-material';
import { format, parseISO } from 'date-fns';

const DailyReport = () => {
  const theme = useTheme();
  const [dailyStatus, setDailyStatus] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  
  const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
  const authInfo = JSON.parse(sessionStorage.getItem('adminAuth') || '{}');
  
  const fetchDailyStatus = useCallback(async () => {
    try {
      setLoading(true);
      const response = await axios.get(
        `${API_BASE_URL}/api/admin/daily-status?date=${selectedDate}`,
        {
          auth: {
            username: authInfo.username,
            password: authInfo.password
          }
        }
      );
      setDailyStatus(response.data || []);
      setError('');
    } catch (err) {
      setError('Error loading daily status');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [selectedDate, API_BASE_URL, authInfo.username, authInfo.password]);
  
  useEffect(() => {
    fetchDailyStatus();
  }, [fetchDailyStatus]);
  
  const stats = {
    present: Array.isArray(dailyStatus) ? dailyStatus.filter(s => s.checked_in && !s.checked_out).length : 0,
    checkedOut: Array.isArray(dailyStatus) ? dailyStatus.filter(s => s.checked_in && s.checked_out).length : 0,
    absent: Array.isArray(dailyStatus) ? dailyStatus.filter(s => !s.checked_in).length : 0,
  };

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

  const getStatusChip = (student) => {
    if (student.checked_out) {
      return <Chip label="Checked Out" size="small" sx={{ bgcolor: alpha(theme.palette.grey[500], 0.1), color: theme.palette.grey[700] }} />;
    }
    if (student.checked_in) {
      return <Chip label="Present" size="small" color="success" />;
    }
    return <Chip label="Absent" size="small" color="error" />;
  };

  const getInitials = (name) => {
    if (!name) return '?';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };
  
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', py: 4 }}>
      <Container maxWidth="xl">
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4, flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 700, color: 'text.primary', mb: 0.5 }}>
              Daily Report
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Track student attendance for any day
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
            <TextField
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              size="small"
              sx={{ 
                minWidth: 180,
                '& .MuiOutlinedInput-root': {
                  borderRadius: 2,
                }
              }}
              InputProps={{
                startAdornment: <CalendarIcon color="action" sx={{ mr: 1 }} />,
              }}
            />
            <Tooltip title="Refresh data">
              <IconButton 
                onClick={fetchDailyStatus} 
                disabled={loading}
                sx={{
                  bgcolor: alpha(theme.palette.primary.main, 0.1),
                  '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.2) },
                }}
              >
                <RefreshIcon />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>
        
        {error && (
          <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}
        
        {/* Stats Cards */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} sm={6} md={4}>
            <StatCard
              title="Currently Present"
              value={stats.present}
              icon={<CheckCircleIcon sx={{ fontSize: 28 }} />}
              gradient="linear-gradient(135deg, #10B981 0%, #34D399 100%)"
              subtitle="Students in facility"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <StatCard
              title="Checked Out"
              value={stats.checkedOut}
              icon={<LogoutIcon sx={{ fontSize: 28 }} />}
              gradient={(t) => `linear-gradient(135deg, ${t.palette.primary.main} 0%, ${t.palette.info.main} 100%)`}
              subtitle="Left for the day"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <StatCard
              title="Absent"
              value={stats.absent}
              icon={<CancelIcon sx={{ fontSize: 28 }} />}
              gradient="linear-gradient(135deg, #EF4444 0%, #F87171 100%)"
              subtitle="Not checked in"
            />
          </Grid>
        </Grid>
        
        {/* Table */}
        <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
                  <TableCell sx={{ fontWeight: 600 }}>Student</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Check In</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Check Out</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Duration</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  [...Array(5)].map((_, index) => (
                    <TableRow key={index}>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <Skeleton variant="circular" width={40} height={40} />
                          <Skeleton width={150} />
                        </Box>
                      </TableCell>
                      <TableCell><Skeleton width={80} /></TableCell>
                      <TableCell><Skeleton width={100} /></TableCell>
                      <TableCell><Skeleton width={100} /></TableCell>
                      <TableCell><Skeleton width={60} /></TableCell>
                    </TableRow>
                  ))
                ) : Array.isArray(dailyStatus) && dailyStatus.length > 0 ? (
                  dailyStatus.map((student) => (
                    <TableRow 
                      key={student.id}
                      sx={{ 
                        '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.02) },
                        transition: 'background 0.2s',
                      }}
                    >
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <Avatar sx={{ bgcolor: theme.palette.primary.main, width: 40, height: 40 }}>
                            {getInitials(student.name)}
                          </Avatar>
                          <Typography variant="body2" sx={{ fontWeight: 500 }}>
                            {student.name}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>{getStatusChip(student)}</TableCell>
                      <TableCell>
                        {student.check_in_time ? (
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 500, color: 'success.main' }}>
                              {format(parseISO(student.check_in_time), 'h:mm a')}
                            </Typography>
                            {student.check_in_by && (
                              <Typography variant="caption" color="text.secondary">
                                by {student.check_in_by}
                              </Typography>
                            )}
                          </Box>
                        ) : (
                          <Typography variant="body2" color="text.secondary">—</Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        {student.check_out_time ? (
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 500 }}>
                              {format(parseISO(student.check_out_time), 'h:mm a')}
                            </Typography>
                            {student.check_out_by && (
                              <Typography variant="caption" color="text.secondary">
                                by {student.check_out_by}
                              </Typography>
                            )}
                          </Box>
                        ) : (
                          <Typography variant="body2" color="text.secondary">—</Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        {student.duration_minutes ? (
                          <Chip
                            icon={<TimeIcon sx={{ fontSize: 14 }} />}
                            label={`${Math.floor(student.duration_minutes / 60)}h ${student.duration_minutes % 60}m`}
                            size="small"
                            variant="outlined"
                            color="info"
                          />
                        ) : student.check_in_time && !student.check_out_time ? (
                          <Chip
                            label="In Progress"
                            size="small"
                            color="success"
                            variant="outlined"
                          />
                        ) : (
                          <Typography variant="body2" color="text.secondary">—</Typography>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 8 }}>
                      <Box sx={{ textAlign: 'center' }}>
                        <CalendarIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
                        <Typography variant="h6" color="text.secondary">
                          No records found
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          No attendance data for {format(parseISO(selectedDate), 'MMMM d, yyyy')}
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

export default DailyReport;
