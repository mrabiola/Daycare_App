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
  MenuItem,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  Paper,
  Skeleton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  alpha,
  useTheme,
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  Save as SaveIcon,
  Delete as DeleteIcon,
  Person as PersonIcon,
  Phone as PhoneIcon,
  Email as EmailIcon,
  School as SchoolIcon,
  People as PeopleIcon,
  Assessment as AssessmentIcon,
  Home as HomeIcon,
  Warning as WarningIcon,
  Shield as ShieldIcon,
  ContactPhone as ContactPhoneIcon,
} from '@mui/icons-material';

const ParentDetails = () => {
  const theme = useTheme();
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [parent, setParent] = useState(null);
  const [students, setStudents] = useState([]);
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    phone_number: '',
    email: '',
    pin: '',
    is_authorized_pickup: true,
    relationship: '',
    emergency_contact: false
  });
  
  const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
  const authInfo = JSON.parse(sessionStorage.getItem('adminAuth') || '{}');
  
  const relationshipOptions = [
    'Mother',
    'Father',
    'Grandparent',
    'Aunt/Uncle',
    'Legal Guardian',
    'Other'
  ];
  
  // Fetch parent data
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      
      try {
        const parentResponse = await axios.get(
          `${API_BASE_URL}/api/admin/parents/${id}`, 
          {
            auth: {
              username: authInfo.username,
              password: authInfo.password
            }
          }
        );
        
        setParent(parentResponse.data);
        setFormData({
          first_name: parentResponse.data.first_name,
          last_name: parentResponse.data.last_name,
          phone_number: parentResponse.data.phone_number,
          email: parentResponse.data.email || '',
          pin: parentResponse.data.pin || '',
          is_authorized_pickup: parentResponse.data.is_authorized_pickup,
          relationship: parentResponse.data.relationship || '',
          emergency_contact: parentResponse.data.emergency_contact
        });
        
        setSelectedStudents(parentResponse.data.students?.map(s => s.id) || []);
        
        const studentsResponse = await axios.get(
          `${API_BASE_URL}/api/admin/students`, 
          {
            auth: {
              username: authInfo.username,
              password: authInfo.password
            }
          }
        );
        
        setStudents(studentsResponse.data);
        setError('');
      } catch (err) {
        setError('Error loading parent data');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id, API_BASE_URL, authInfo.username, authInfo.password]);
  
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    });
  };
  
  const handleStudentSelection = (studentId) => {
    setSelectedStudents(prev => {
      if (prev.includes(studentId)) {
        return prev.filter(id => id !== studentId);
      } else {
        return [...prev, studentId];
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
        student_ids: selectedStudents
      };
      
      await axios.put(
        `${API_BASE_URL}/api/admin/parents/${id}`, 
        requestData,
        {
          auth: {
            username: authInfo.username,
            password: authInfo.password
          }
        }
      );
      
      setSuccess('Parent updated successfully!');
      
      const parentResponse = await axios.get(
        `${API_BASE_URL}/api/admin/parents/${id}`, 
        {
          auth: {
            username: authInfo.username,
            password: authInfo.password
          }
        }
      );
      
      setParent(parentResponse.data);
      
    } catch (err) {
      setError(err.response?.data?.error || 'Error updating parent');
      console.error(err);
    } finally {
      setSaving(false);
    }
  };
  
  const handleDelete = async () => {
    setSaving(true);
    
    try {
      await axios.delete(
        `${API_BASE_URL}/api/admin/parents/${id}`,
        {
          auth: {
            username: authInfo.username,
            password: authInfo.password
          }
        }
      );
      
      navigate('/admin/parents');
      
    } catch (err) {
      setError('Error deleting parent');
      console.error(err);
    } finally {
      setSaving(false);
      setDeleteDialogOpen(false);
    }
  };

  const getInitials = (name) => {
    if (!name) return 'P';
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
              <Skeleton variant="rounded" height={500} />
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
              to="/admin/parents"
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
                  {parent?.full_name || 'Edit Parent'}
                </Typography>
                {formData.is_authorized_pickup && (
                  <Chip 
                    icon={<ShieldIcon sx={{ fontSize: 14 }} />} 
                    label="Authorized" 
                    color="success" 
                    size="small" 
                  />
                )}
                {formData.emergency_contact && (
                  <Chip 
                    icon={<ContactPhoneIcon sx={{ fontSize: 14 }} />} 
                    label="Emergency" 
                    color="warning" 
                    size="small" 
                  />
                )}
              </Box>
              <Typography variant="body2" color="text.secondary">
                {formData.relationship || 'Parent/Guardian'}
              </Typography>
            </Box>
          </Box>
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
                      bgcolor: theme.palette.secondary.main,
                      fontSize: '1.25rem',
                      fontWeight: 600,
                    }}
                  >
                    {getInitials(parent?.full_name)}
                  </Avatar>
                }
                title={
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    Parent/Guardian Information
                  </Typography>
                }
                subheader="Update contact details and child associations"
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
                        label="Phone Number"
                        name="phone_number"
                        value={formData.phone_number}
                        onChange={handleInputChange}
                        required
                        InputProps={{
                          startAdornment: <PhoneIcon color="action" sx={{ mr: 1 }} />,
                        }}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Email"
                        name="email"
                        type="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        InputProps={{
                          startAdornment: <EmailIcon color="action" sx={{ mr: 1 }} />,
                        }}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="PIN (4 digits)"
                        name="pin"
                        value={formData.pin}
                        onChange={handleInputChange}
                        inputProps={{ maxLength: 4, pattern: '[0-9]{4}' }}
                        placeholder="e.g., 1234"
                        helperText="4-digit PIN for check-out verification"
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        select
                        label="Relationship"
                        name="relationship"
                        value={formData.relationship}
                        onChange={handleInputChange}
                      >
                        <MenuItem value="">Select relationship...</MenuItem>
                        {relationshipOptions.map((option) => (
                          <MenuItem key={option} value={option}>
                            {option}
                          </MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={formData.is_authorized_pickup}
                            onChange={handleInputChange}
                            name="is_authorized_pickup"
                            color="success"
                          />
                        }
                        label={
                          <Box>
                            <Typography variant="body1" sx={{ fontWeight: 500 }}>
                              Authorized for Pickup
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Can pick up children from daycare
                            </Typography>
                          </Box>
                        }
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={formData.emergency_contact}
                            onChange={handleInputChange}
                            name="emergency_contact"
                            color="warning"
                          />
                        }
                        label={
                          <Box>
                            <Typography variant="body1" sx={{ fontWeight: 500 }}>
                              Emergency Contact
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Contact in case of emergency
                            </Typography>
                          </Box>
                        }
                      />
                    </Grid>
                  </Grid>
                  
                  {/* Students Section */}
                  <Box sx={{ mt: 4 }}>
                    <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                      Associated Children
                    </Typography>
                    
                    {students.length === 0 ? (
                      <Alert severity="info" sx={{ borderRadius: 2 }}>
                        No students found. <Link to="/admin/students">Add students first</Link>.
                      </Alert>
                    ) : (
                      <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                        <Grid container spacing={2}>
                          {students.map(student => (
                            <Grid item xs={12} sm={6} key={student.id}>
                              <FormControlLabel
                                control={
                                  <Checkbox
                                    checked={selectedStudents.includes(student.id)}
                                    onChange={() => handleStudentSelection(student.id)}
                                  />
                                }
                                label={
                                  <Box>
                                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                      {student.full_name}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                      {student.active ? 'Active' : 'Inactive'}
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
                      variant="outlined"
                      color="error"
                      startIcon={<DeleteIcon />}
                      onClick={() => setDeleteDialogOpen(true)}
                      disabled={saving}
                    >
                      Delete Parent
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
                <ListItemButton component={Link} to="/admin/students">
                  <ListItemIcon>
                    <SchoolIcon color="primary" />
                  </ListItemIcon>
                  <ListItemText primary="Manage Students" />
                </ListItemButton>
                <Divider />
                {selectedStudents.length > 0 && (
                  <>
                    <ListItemButton component={Link} to={`/admin/students/${selectedStudents[0]}`}>
                      <ListItemIcon>
                        <PersonIcon color="primary" />
                      </ListItemIcon>
                      <ListItemText primary="View Child's Details" />
                    </ListItemButton>
                    <Divider />
                  </>
                )}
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
        
        {/* Delete Confirmation Dialog */}
        <Dialog
          open={deleteDialogOpen}
          onClose={() => setDeleteDialogOpen(false)}
        >
          <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <WarningIcon color="error" />
            Confirm Delete
          </DialogTitle>
          <DialogContent>
            <DialogContentText>
              Are you sure you want to delete this parent? This action cannot be undone.
            </DialogContentText>
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={() => setDeleteDialogOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button
              onClick={handleDelete}
              color="error"
              variant="contained"
              disabled={saving}
              startIcon={saving ? <CircularProgress size={16} /> : <DeleteIcon />}
            >
              {saving ? 'Deleting...' : 'Delete'}
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Box>
  );
};

export default ParentDetails;
