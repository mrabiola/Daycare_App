import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Box,
  Container,
  Grid,
  Card,
  CardContent,
  CardHeader,
  Typography,
  TextField,
  Button,
  Alert,
  CircularProgress,
  Chip,
  Avatar,
  Switch,
  FormControlLabel,
  Checkbox,
  IconButton,
  Tooltip,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  ListItemButton,
  Divider,
  Paper,
  Skeleton,
  alpha,
  useTheme,
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  History as HistoryIcon,
  Person as PersonIcon,
  Save as SaveIcon,
  Block as BlockIcon,
  CheckCircle as CheckCircleIcon,
  School as SchoolIcon,
  People as PeopleIcon,
  Assessment as AssessmentIcon,
  Home as HomeIcon,
  Login as LoginIcon,
  Logout as LogoutIcon,
  AccessTime as TimeIcon,
} from '@mui/icons-material';

const StudentDetails = () => {
  const theme = useTheme();
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [student, setStudent] = useState(null);
  const [parents, setParents] = useState([]);
  const [selectedParents, setSelectedParents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Form state
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    notes: '',
    active: true
  });
  
  const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
  const authInfo = JSON.parse(sessionStorage.getItem('adminAuth') || '{}');
  
  // Fetch student data
  useEffect(() => {
    const fetchStudentData = async () => {
      setLoading(true);
      
      try {
        const studentResponse = await axios.get(
          `${API_BASE_URL}/api/admin/students/${id}`, 
          {
            auth: {
              username: authInfo.username,
              password: authInfo.password
            }
          }
        );
        
        setStudent(studentResponse.data);
        setFormData({
          first_name: studentResponse.data.first_name,
          last_name: studentResponse.data.last_name,
          date_of_birth: studentResponse.data.date_of_birth || '',
          notes: studentResponse.data.notes || '',
          active: studentResponse.data.active
        });
        
        const parentsResponse = await axios.get(
          `${API_BASE_URL}/api/admin/parents`, 
          {
            auth: {
              username: authInfo.username,
              password: authInfo.password
            }
          }
        );
        
        setParents(parentsResponse.data);
        setSelectedParents(studentResponse.data.parents?.map(p => p.id) || []);
        setError('');
      } catch (err) {
        setError('Error loading student data');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchStudentData();
  }, [id, API_BASE_URL, authInfo.username, authInfo.password]);
  
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    });
  };
  
  const handleParentSelection = (parentId) => {
    setSelectedParents(prev => {
      if (prev.includes(parentId)) {
        return prev.filter(id => id !== parentId);
      } else {
        return [...prev, parentId];
      }
    });
  };
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    
    try {
      const requestData = {
        ...formData,
        parent_ids: selectedParents
      };
      
      await axios.put(
        `${API_BASE_URL}/api/admin/students/${id}`, 
        requestData,
        {
          auth: {
            username: authInfo.username,
            password: authInfo.password
          }
        }
      );
      
      setSuccess('Student updated successfully!');
      
      const studentResponse = await axios.get(
        `${API_BASE_URL}/api/admin/students/${id}`, 
        {
          auth: {
            username: authInfo.username,
            password: authInfo.password
          }
        }
      );
      
      setStudent(studentResponse.data);
      
    } catch (err) {
      setError(err.response?.data?.error || 'Error updating student');
      console.error(err);
    } finally {
      setSaving(false);
    }
  };
  
  const handleToggleActive = async () => {
    setSaving(true);
    setError('');
    
    try {
      const newActiveState = !formData.active;
      
      await axios.put(
        `${API_BASE_URL}/api/admin/students/${id}`,
        { active: newActiveState },
        {
          auth: {
            username: authInfo.username,
            password: authInfo.password
          }
        }
      );
      
      setFormData({ ...formData, active: newActiveState });
      if (student) {
        setStudent({ ...student, active: newActiveState });
      }
      
      setSuccess(`Student ${newActiveState ? 'activated' : 'deactivated'} successfully!`);
      
    } catch (err) {
      setError(`Error ${formData.active ? 'deactivating' : 'activating'} student`);
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const getInitials = (name) => {
    if (!name) return 'S';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  if (loading) {
    return (
      <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', py: 4 }}>
        <Container maxWidth="xl">
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 4 }}>
            <Skeleton variant="circular" width={40} height={40} />
            <Skeleton variant="text" width={300} height={40} />
          </Box>
          <Grid container spacing={3}>
            <Grid item xs={12} md={8}>
              <Skeleton variant="rounded" height={400} />
            </Grid>
            <Grid item xs={12} md={4}>
              <Skeleton variant="rounded" height={300} />
            </Grid>
          </Grid>
        </Container>
      </Box>
    );
  }

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', py: 4 }}>
      <Container maxWidth="xl">
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4, flexWrap: 'wrap', gap: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <IconButton
              component={Link}
              to="/admin/students"
              sx={{
                bgcolor: alpha(theme.palette.primary.main, 0.1),
                '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.2) },
              }}
            >
              <ArrowBackIcon />
            </IconButton>
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="h4" sx={{ fontWeight: 700, color: 'text.primary' }}>
                  {student?.full_name || 'Edit Student'}
                </Typography>
                {student && !student.active && (
                  <Chip label="Inactive" color="error" size="small" />
                )}
              </Box>
              <Typography variant="body2" color="text.secondary">
                Student ID: {id}
              </Typography>
            </Box>
          </Box>
          
          <Button
            component={Link}
            to={`/admin/reports/student/${id}`}
            variant="outlined"
            startIcon={<HistoryIcon />}
          >
            Attendance History
          </Button>
        </Box>
        
        {error && (
          <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}
        
        {success && (
          <Alert severity="success" sx={{ mb: 3, borderRadius: 2 }} onClose={() => setSuccess('')}>
            {success}
          </Alert>
        )}
        
        <Grid container spacing={3}>
          {/* Main Form */}
          <Grid item xs={12} md={8}>
            <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
              <CardHeader
                avatar={
                  <Avatar
                    sx={{
                      width: 56,
                      height: 56,
                      bgcolor: theme.palette.primary.main,
                      fontSize: '1.25rem',
                      fontWeight: 600,
                    }}
                  >
                    {getInitials(student?.full_name)}
                  </Avatar>
                }
                title={
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    Student Information
                  </Typography>
                }
                subheader="Update student details and parent associations"
              />
              <Divider />
              <CardContent sx={{ p: 3 }}>
                <Box component="form" onSubmit={handleSubmit}>
                  <Grid container spacing={3}>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="First Name"
                        name="first_name"
                        value={formData.first_name}
                        onChange={handleInputChange}
                        required
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Last Name"
                        name="last_name"
                        value={formData.last_name}
                        onChange={handleInputChange}
                        required
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Date of Birth"
                        name="date_of_birth"
                        type="date"
                        value={formData.date_of_birth}
                        onChange={handleInputChange}
                        InputLabelProps={{ shrink: true }}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
                        <FormControlLabel
                          control={
                            <Switch
                              checked={formData.active}
                              onChange={handleInputChange}
                              name="active"
                              color="success"
                            />
                          }
                          label={
                            <Box>
                              <Typography variant="body1" sx={{ fontWeight: 500 }}>
                                Active Status
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {formData.active ? 'Student is enrolled' : 'Student is inactive'}
                              </Typography>
                            </Box>
                          }
                        />
                      </Box>
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="Notes"
                        name="notes"
                        value={formData.notes}
                        onChange={handleInputChange}
                        multiline
                        rows={3}
                        placeholder="Add any special notes about this student..."
                      />
                    </Grid>
                  </Grid>
                  
                  {/* Parents Section */}
                  <Box sx={{ mt: 4 }}>
                    <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                      Parents/Guardians
                    </Typography>
                    
                    {parents.length === 0 ? (
                      <Alert severity="info" sx={{ borderRadius: 2 }}>
                        No parents found. <Link to="/admin/parents">Add parents first</Link>.
                      </Alert>
                    ) : (
                      <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                        <Grid container spacing={2}>
                          {parents.map(parent => (
                            <Grid item xs={12} sm={6} key={parent.id}>
                              <FormControlLabel
                                control={
                                  <Checkbox
                                    checked={selectedParents.includes(parent.id)}
                                    onChange={() => handleParentSelection(parent.id)}
                                  />
                                }
                                label={
                                  <Box>
                                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                      {parent.full_name}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                      {parent.phone_number}
                                    </Typography>
                                  </Box>
                                }
                              />
                            </Grid>
                          ))}
                        </Grid>
                      </Paper>
                    )}
                  </Box>
                  
                  {/* Action Buttons */}
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4, pt: 3, borderTop: '1px solid', borderColor: 'divider' }}>
                    <Button
                      variant={formData.active ? 'outlined' : 'contained'}
                      color={formData.active ? 'error' : 'success'}
                      startIcon={formData.active ? <BlockIcon /> : <CheckCircleIcon />}
                      onClick={handleToggleActive}
                      disabled={saving}
                    >
                      {formData.active ? 'Deactivate Student' : 'Activate Student'}
                    </Button>
                    
                    <Button
                      type="submit"
                      variant="contained"
                      startIcon={saving ? <CircularProgress size={20} color="inherit" /> : <SaveIcon />}
                      disabled={saving}
                      sx={{
                        px: 4,
                        background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.info.main} 100%)`,
                      }}
                    >
                      {saving ? 'Saving...' : 'Save Changes'}
                    </Button>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          
          {/* Sidebar */}
          <Grid item xs={12} md={4}>
            {/* Recent Check-ins */}
            <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)', mb: 3 }}>
              <CardHeader
                title={
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    Recent Check-ins
                  </Typography>
                }
                action={
                  <IconButton component={Link} to={`/admin/reports/student/${id}`}>
                    <HistoryIcon />
                  </IconButton>
                }
              />
              <Divider />
              <CardContent sx={{ p: 0 }}>
                {student?.recent_records?.length > 0 ? (
                  <List disablePadding>
                    {student.recent_records.slice(0, 5).map((record, index) => (
                      <React.Fragment key={record.id}>
                        {index > 0 && <Divider />}
                        <ListItem sx={{ py: 2 }}>
                          <ListItemText
                            primary={
                              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                {record.date}
                              </Typography>
                            }
                            secondary={
                              <Box sx={{ mt: 0.5 }}>
                                {record.check_in_time && (
                                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                    <LoginIcon sx={{ fontSize: 14, color: 'success.main' }} />
                                    <Typography variant="caption" color="success.main">
                                      In: {record.check_in_time} by {record.check_in_by}
                                    </Typography>
                                  </Box>
                                )}
                                {record.check_out_time && (
                                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                    <LogoutIcon sx={{ fontSize: 14, color: 'text.secondary' }} />
                                    <Typography variant="caption" color="text.secondary">
                                      Out: {record.check_out_time} by {record.check_out_by}
                                    </Typography>
                                  </Box>
                                )}
                              </Box>
                            }
                          />
                          {record.duration_minutes && (
                            <Chip
                              icon={<TimeIcon sx={{ fontSize: 14 }} />}
                              label={`${Math.round(record.duration_minutes / 60)}h`}
                              size="small"
                              color="info"
                              variant="outlined"
                            />
                          )}
                        </ListItem>
                      </React.Fragment>
                    ))}
                  </List>
                ) : (
                  <Box sx={{ p: 3, textAlign: 'center' }}>
                    <Typography variant="body2" color="text.secondary">
                      No recent check-in records
                    </Typography>
                  </Box>
                )}
              </CardContent>
            </Card>
            
            {/* Quick Actions */}
            <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
              <CardHeader
                title={
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    Quick Actions
                  </Typography>
                }
              />
              <Divider />
              <List disablePadding>
                <ListItemButton component={Link} to="/admin/parents">
                  <ListItemIcon>
                    <PeopleIcon color="primary" />
                  </ListItemIcon>
                  <ListItemText primary="Manage Parents" />
                </ListItemButton>
                <Divider />
                <ListItemButton component={Link} to="/admin/reports/daily">
                  <ListItemIcon>
                    <AssessmentIcon color="primary" />
                  </ListItemIcon>
                  <ListItemText primary="Today's Report" />
                </ListItemButton>
                <Divider />
                <ListItemButton component={Link} to="/">
                  <ListItemIcon>
                    <HomeIcon color="primary" />
                  </ListItemIcon>
                  <ListItemText primary="Check-in Kiosk" />
                </ListItemButton>
              </List>
            </Card>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
};

export default StudentDetails;
