import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import {
  Box,
  Container,
  Typography,
  Button,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Tooltip,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Avatar,
  InputAdornment,
  Card,
  CardContent,
  Grid,
  Skeleton,
  alpha,
  useTheme,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Visibility as ViewIcon,
  Search as SearchIcon,
  School as SchoolIcon,
  Person as PersonIcon,
  Cake as CakeIcon,
  Close as CloseIcon,
} from '@mui/icons-material';
import { format } from 'date-fns';

const StudentsManagement = () => {
  const theme = useTheme();
  const [students, setStudents] = useState([]);
  const [filteredStudents, setFilteredStudents] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    date_of_birth: '',
    gender: '',
    parent_id: '',
  });
  
  const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
  const authInfo = JSON.parse(sessionStorage.getItem('adminAuth') || '{}');
  
  const fetchStudents = useCallback(async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/admin/students`, {
        auth: {
          username: authInfo.username,
          password: authInfo.password
        }
      });
      setStudents(response.data);
      setFilteredStudents(response.data);
      setLoading(false);
    } catch (err) {
      setError('Error loading students');
      setLoading(false);
      console.error(err);
    }
  }, [API_BASE_URL, authInfo.username, authInfo.password]);
  
  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);
  
  useEffect(() => {
    const filtered = students.filter(student =>
      student.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.parent_name?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredStudents(filtered);
  }, [searchTerm, students]);
  
  const handleOpenDialog = (student = null) => {
    if (student) {
      setFormData({
        name: student.name,
        date_of_birth: student.date_of_birth,
        gender: student.gender,
        parent_id: student.parent_id,
      });
      setSelectedStudent(student);
    } else {
      setFormData({
        name: '',
        date_of_birth: '',
        gender: '',
        parent_id: '',
      });
      setSelectedStudent(null);
    }
    setOpenDialog(true);
  };
  
  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedStudent(null);
    setFormData({
      name: '',
      date_of_birth: '',
      gender: '',
      parent_id: '',
    });
  };
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (selectedStudent) {
        await axios.put(
          `${API_BASE_URL}/api/admin/students/${selectedStudent.id}`,
          formData,
          {
            auth: {
              username: authInfo.username,
              password: authInfo.password
            }
          }
        );
      } else {
        await axios.post(
          `${API_BASE_URL}/api/admin/students`,
          formData,
          {
            auth: {
              username: authInfo.username,
              password: authInfo.password
            }
          }
        );
      }
      fetchStudents();
      handleCloseDialog();
    } catch (err) {
      setError('Error saving student');
      console.error(err);
    }
  };
  
  const handleDelete = async (studentId) => {
    if (window.confirm('Are you sure you want to delete this student?')) {
      try {
        await axios.delete(`${API_BASE_URL}/api/admin/students/${studentId}`, {
          auth: {
            username: authInfo.username,
            password: authInfo.password
          }
        });
        fetchStudents();
      } catch (err) {
        setError('Error deleting student');
        console.error(err);
      }
    }
  };

  const getInitials = (name) => {
    if (!name) return 'S';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const getAvatarColor = (name) => {
    const colors = [
      theme.palette.primary.main,
      theme.palette.secondary.main,
      theme.palette.success.main,
      theme.palette.info.main,
      '#F59E0B',
    ];
    const index = name ? name.charCodeAt(0) % colors.length : 0;
    return colors[index];
  };
  
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', py: 4 }}>
      <Container maxWidth="xl">
        {/* Header */}
        <Box sx={{ mb: 4 }}>
          <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
            Students Management
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Manage your daycare's student records
          </Typography>
        </Box>
        
        {/* Stats Cards */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Avatar sx={{ bgcolor: alpha(theme.palette.primary.main, 0.12), color: 'primary.main' }}>
                  <SchoolIcon />
                </Avatar>
                <Box>
                  <Typography variant="h5" fontWeight={700}>
                    {loading ? <Skeleton width={40} /> : students.length}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Students
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Avatar sx={{ bgcolor: alpha(theme.palette.success.main, 0.12), color: 'success.main' }}>
                  <PersonIcon />
                </Avatar>
                <Box>
                  <Typography variant="h5" fontWeight={700}>
                    {loading ? <Skeleton width={40} /> : students.filter(s => s.active).length}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Active Students
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
        
        {/* Search and Actions */}
        <Card sx={{ mb: 3 }}>
          <CardContent sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
            <TextField
              placeholder="Search students..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              size="small"
              sx={{ minWidth: 280 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon color="action" />
                  </InputAdornment>
                ),
              }}
            />
            <Box sx={{ flexGrow: 1 }} />
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => handleOpenDialog()}
            >
              Add Student
            </Button>
          </CardContent>
        </Card>
        
        {error && (
          <Alert 
            severity="error" 
            sx={{ mb: 3 }}
            onClose={() => setError('')}
          >
            {error}
          </Alert>
        )}
        
        {/* Students Table */}
        <Card>
          {loading ? (
            <Box sx={{ p: 3 }}>
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} height={70} sx={{ mb: 1 }} />
              ))}
            </Box>
          ) : filteredStudents.length > 0 ? (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Student</TableCell>
                    <TableCell>Date of Birth</TableCell>
                    <TableCell>Gender</TableCell>
                    <TableCell>Parent/Guardian</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredStudents.map((student) => (
                    <TableRow key={student.id} hover>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <Avatar 
                            sx={{ 
                              bgcolor: alpha(getAvatarColor(student.name), 0.15),
                              color: getAvatarColor(student.name),
                              fontWeight: 600,
                            }}
                          >
                            {getInitials(student.name)}
                          </Avatar>
                          <Typography fontWeight={500}>
                            {student.name}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <CakeIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                          <Typography variant="body2">
                            {student.date_of_birth ? format(new Date(student.date_of_birth), 'MMM d, yyyy') : '-'}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={student.gender === 'M' ? 'Male' : student.gender === 'F' ? 'Female' : student.gender}
                          size="small"
                          sx={{
                            bgcolor: student.gender === 'M' 
                              ? alpha(theme.palette.info.main, 0.12)
                              : alpha(theme.palette.secondary.main, 0.12),
                            color: student.gender === 'M'
                              ? theme.palette.info.dark
                              : theme.palette.secondary.dark,
                            fontWeight: 500,
                          }}
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" color="text.secondary">
                          {student.parent_name || '-'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={student.active !== false ? 'Active' : 'Inactive'}
                          size="small"
                          color={student.active !== false ? 'success' : 'default'}
                        />
                      </TableCell>
                      <TableCell align="right">
                        <Tooltip title="View Details">
                          <IconButton
                            component={Link}
                            to={`/admin/students/${student.id}`}
                            size="small"
                            sx={{ color: 'primary.main' }}
                          >
                            <ViewIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Edit">
                          <IconButton
                            onClick={() => handleOpenDialog(student)}
                            size="small"
                            sx={{ color: 'text.secondary' }}
                          >
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete">
                          <IconButton
                            onClick={() => handleDelete(student.id)}
                            size="small"
                            sx={{ color: 'error.main' }}
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          ) : (
            <Box sx={{ p: 6, textAlign: 'center' }}>
              <SchoolIcon sx={{ fontSize: 64, color: 'text.disabled', mb: 2 }} />
              <Typography variant="h6" color="text.secondary" gutterBottom>
                No students found
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                {searchTerm ? 'Try adjusting your search' : 'Get started by adding your first student'}
              </Typography>
              {!searchTerm && (
                <Button
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={() => handleOpenDialog()}
                >
                  Add Student
                </Button>
              )}
            </Box>
          )}
        </Card>
      </Container>
      
      {/* Add/Edit Dialog */}
      <Dialog 
        open={openDialog} 
        onClose={handleCloseDialog} 
        maxWidth="sm" 
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h6" fontWeight={600}>
            {selectedStudent ? 'Edit Student' : 'Add New Student'}
          </Typography>
          <IconButton onClick={handleCloseDialog} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <form onSubmit={handleSubmit}>
          <DialogContent dividers>
            <TextField
              margin="normal"
              required
              fullWidth
              label="Full Name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Enter student's full name"
            />
            
            <TextField
              margin="normal"
              required
              fullWidth
              label="Date of Birth"
              type="date"
              value={formData.date_of_birth}
              onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
              InputLabelProps={{ shrink: true }}
            />
            
            <TextField
              margin="normal"
              required
              fullWidth
              select
              label="Gender"
              value={formData.gender}
              onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
            >
              <MenuItem value="M">Male</MenuItem>
              <MenuItem value="F">Female</MenuItem>
            </TextField>
            
            <TextField
              margin="normal"
              required
              fullWidth
              label="Parent ID"
              value={formData.parent_id}
              onChange={(e) => setFormData({ ...formData, parent_id: e.target.value })}
              placeholder="Enter parent's ID"
              helperText="Enter the ID of the parent/guardian"
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button onClick={handleCloseDialog} variant="outlined">
              Cancel
            </Button>
            <Button type="submit" variant="contained">
              {selectedStudent ? 'Update Student' : 'Add Student'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
};

export default StudentsManagement;