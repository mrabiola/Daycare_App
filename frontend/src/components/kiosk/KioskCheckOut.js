import React, { useMemo, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import {
  Box,
  Card,
  CardActionArea,
  CardContent,
  Chip,
  Divider,
  Paper,
  Stack,
  Typography,
  TextField,
  Button,
  Alert,
  CircularProgress,
  InputAdornment,
  Fade,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import {
  Login as LoginIcon,
  Logout as LogoutIcon,
  Search as SearchIcon,
  WavingHand as WaveIcon,
  Person as PersonIcon,
  Key as KeyIcon,
} from '@mui/icons-material';

const KioskCheckOut = () => {
  const theme = useTheme();
  const [searchTerm, setSearchTerm] = useState('');
  const [results, setResults] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [selectedParent, setSelectedParent] = useState(null);
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  
  const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
  
  const canSearch = useMemo(() => searchTerm.trim().length >= 2, [searchTerm]);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!canSearch) return;

    setLoading(true);
    setError('');
    setSelectedStudent(null);
    setSelectedParent(null);
    setPin('');

    try {
      const response = await axios.get(`${API_BASE_URL}/api/search?term=${encodeURIComponent(searchTerm.trim())}`);
      setResults(response.data || []);
      if ((response.data || []).length === 0) {
        setError('No matches found. Try a different name or phone number.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Error searching. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectStudent = (student) => {
    setSelectedStudent(student);
    setSelectedParent(null);
    setPin('');
    setError('');
  };

  const handleCheckOut = async () => {
    if (!selectedStudent) return;
    if (!selectedParent) {
      setError('Select who is picking up.');
      return;
    }
    if (!selectedParent.is_authorized) {
      setError('This person is not authorized for pickup.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await axios.post(`${API_BASE_URL}/api/check-out`, {
        student_id: selectedStudent.id,
        checked_by: selectedParent.name,
        parent_id: selectedParent.id,
        parent_pin: pin,
      });

      if (response.data?.success) {
        navigate('/success', { state: { action: 'check-out', studentId: selectedStudent.id } });
      } else {
        setError(response.data?.message || 'Check-out failed');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Error checking out student');
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <Box className="kiosk-container">
      {/* Decorative elements */}
      <Box
        sx={{
          position: 'absolute',
          top: '15%',
          right: '8%',
          width: 50,
          height: 50,
          borderRadius: '50%',
          background: 'rgba(255,255,255,0.1)',
          animation: 'float 7s ease-in-out infinite',
        }}
      />
      <Box
        sx={{
          position: 'absolute',
          bottom: '20%',
          left: '8%',
          width: 70,
          height: 70,
          borderRadius: '50%',
          background: 'rgba(255,255,255,0.08)',
          animation: 'float 9s ease-in-out infinite',
        }}
      />
      
      <Fade in timeout={500}>
        <Paper
          elevation={0}
          sx={{
            p: { xs: 4, sm: 6 },
            width: '100%',
            maxWidth: 480,
            borderRadius: 4,
            background: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          }}
        >
          {/* Logo/Icon */}
          <Box
            sx={{
              width: 80,
              height: 80,
              mx: 'auto',
              mb: 3,
              borderRadius: 3,
              background: `linear-gradient(135deg, ${theme.palette.secondary.main} 0%, ${theme.palette.secondary.light} 100%)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: `0 10px 30px ${alpha(theme.palette.secondary.main, 0.28)}`,
            }}
          >
            <WaveIcon sx={{ fontSize: 40, color: 'white' }} />
          </Box>
          
          <Typography
            variant="h4"
            component="h1"
            align="center"
            sx={{
              fontWeight: 700,
              mb: 1,
              background: `linear-gradient(135deg, ${theme.palette.secondary.main} 0%, ${theme.palette.primary.main} 100%)`,
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            Check Out
          </Typography>
          
          <Typography
            variant="body1"
            align="center"
            color="text.secondary"
            sx={{ mb: 4 }}
          >
            Search the student and verify the pickup person
          </Typography>
          
          {error && (
            <Alert 
              severity="error" 
              sx={{ mb: 3, borderRadius: 2 }}
              onClose={() => setError('')}
            >
              {error}
            </Alert>
          )}
          
          {!selectedStudent ? (
            <Box component="form" onSubmit={handleSearch}>
              <TextField
                fullWidth
                id="search"
                label="Student name or parent phone"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="e.g., Michael or 555-987"
                autoFocus
                sx={{ mb: 2 }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon color="action" />
                    </InputAdornment>
                  ),
                }}
              />

              <Button
                type="submit"
                fullWidth
                variant="contained"
                size="large"
                disabled={loading || !canSearch}
                startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <SearchIcon />}
                sx={{ py: 1.5, fontSize: '1.05rem' }}
              >
                {loading ? 'Searching…' : 'Search'}
              </Button>

              <Box sx={{ mt: 3 }}>
                <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
                  Matches
                </Typography>
                <Stack spacing={1.25}>
                  {results.map((student) => (
                    <Card key={student.id} variant="outlined" sx={{ borderRadius: 3, overflow: 'hidden' }}>
                      <CardActionArea onClick={() => handleSelectStudent(student)}>
                        <CardContent>
                          <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2}>
                            <Box>
                              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                                {student.full_name}
                              </Typography>
                              <Typography variant="body2" color="text.secondary">
                                {student.parents?.length
                                  ? `Parents/Guardians: ${student.parents.map((p) => p.name).join(', ')}`
                                  : 'No parents/guardians linked yet'}
                              </Typography>
                            </Box>
                            <Chip
                              label={student.is_checked_in ? 'Currently In' : 'Currently Out'}
                              color={student.is_checked_in ? 'success' : 'default'}
                              variant={student.is_checked_in ? 'filled' : 'outlined'}
                              size="small"
                            />
                          </Stack>
                        </CardContent>
                      </CardActionArea>
                    </Card>
                  ))}
                </Stack>
              </Box>
            </Box>
          ) : (
            <Box>
              <Stack spacing={2}>
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 800 }}>
                    {selectedStudent.full_name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Select who is picking up and enter PIN (if required)
                  </Typography>
                </Box>

                <Divider />

                <Stack spacing={1}>
                  {(selectedStudent.parents || []).map((p) => (
                    <Button
                      key={p.id}
                      variant={selectedParent?.id === p.id ? 'contained' : 'outlined'}
                      color={p.is_authorized ? 'primary' : 'error'}
                      startIcon={<PersonIcon />}
                      onClick={() => {
                        setSelectedParent(p);
                        setError('');
                      }}
                      sx={{ justifyContent: 'space-between', py: 1.25 }}
                      endIcon={!p.is_authorized ? <Chip label="Not authorized" color="error" size="small" /> : null}
                    >
                      {p.name}
                    </Button>
                  ))}
                </Stack>

                <TextField
                  fullWidth
                  label="PIN"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="4 digits"
                  inputMode="numeric"
                  type="password"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <KeyIcon color="action" />
                      </InputAdornment>
                    ),
                  }}
                  helperText="If the selected parent has a PIN set, it’s required."
                />

                <Stack direction="row" spacing={1.5}>
                  <Button
                    variant="outlined"
                    fullWidth
                    onClick={() => {
                      setSelectedStudent(null);
                      setSelectedParent(null);
                      setPin('');
                      setError('');
                    }}
                  >
                    Back
                  </Button>
                  <Button
                    variant="contained"
                    fullWidth
                    color="error"
                    onClick={handleCheckOut}
                    disabled={loading}
                    startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <LogoutIcon />}
                    sx={{ py: 1.5 }}
                  >
                    {loading ? 'Checking out…' : 'Check Out'}
                  </Button>
                </Stack>
              </Stack>
            </Box>
          )}
          
          <Box
            sx={{
              mt: 4,
              pt: 3,
              borderTop: '1px solid',
              borderColor: 'divider',
              textAlign: 'center',
            }}
          >
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Need to check in instead?
            </Typography>
            <Button
              component={Link}
              to="/"
              variant="outlined"
              startIcon={<LoginIcon />}
              sx={{
                borderWidth: 2,
                '&:hover': { borderWidth: 2 },
              }}
            >
              Switch to Check-In
            </Button>
          </Box>
        </Paper>
      </Fade>
      
      {/* Float animation keyframes */}
      <style>
        {`
          @keyframes float {
            0%, 100% { transform: translateY(0px); }
            50% { transform: translateY(-20px); }
          }
        `}
      </style>
    </Box>
  );
};

export default KioskCheckOut; 