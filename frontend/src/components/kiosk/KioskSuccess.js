import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Box,
  Paper,
  Typography,
  LinearProgress,
  Fade,
  Zoom,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import {
  CheckCircle as CheckIcon,
  Celebration as CelebrationIcon,
} from '@mui/icons-material';

const KioskSuccess = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [progress, setProgress] = useState(0);
  
  const action = location.state?.action || 'check-in';
  const isCheckIn = action === 'check-in';
  
  useEffect(() => {
    // Progress bar animation
    const progressTimer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(progressTimer);
          return 100;
        }
        return prev + 2;
      });
    }, 60);
    
    // Redirect after 3 seconds
    const redirectTimer = setTimeout(() => {
      navigate('/');
    }, 3000);
    
    return () => {
      clearInterval(progressTimer);
      clearTimeout(redirectTimer);
    };
  }, [navigate]);
  
  return (
    <Box className="kiosk-container">
      {/* Confetti-like decorations */}
      {[...Array(6)].map((_, i) => (
        <Box
          key={i}
          sx={{
            position: 'absolute',
            width: 20 + Math.random() * 30,
            height: 20 + Math.random() * 30,
            borderRadius: Math.random() > 0.5 ? '50%' : '4px',
            background: [
              alpha(theme.palette.primary.main, 0.25),
              alpha(theme.palette.secondary.main, 0.25),
              alpha(theme.palette.success.main, 0.25),
              alpha(theme.palette.warning.main, 0.25),
            ][i % 4],
            top: `${10 + Math.random() * 80}%`,
            left: `${5 + Math.random() * 90}%`,
            animation: `confetti ${2 + Math.random() * 2}s ease-out forwards`,
          }}
        />
      ))}
      
      <Fade in timeout={300}>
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
            textAlign: 'center',
          }}
        >
          {/* Success Icon */}
          <Zoom in timeout={500}>
            <Box
              sx={{
                width: 120,
                height: 120,
                mx: 'auto',
                mb: 3,
                borderRadius: '50%',
                background: isCheckIn 
                  ? 'linear-gradient(135deg, #10B981 0%, #34D399 100%)'
                  : `linear-gradient(135deg, ${theme.palette.secondary.main} 0%, ${theme.palette.secondary.light} 100%)`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: isCheckIn
                  ? '0 15px 40px rgba(16, 185, 129, 0.5)'
                  : `0 15px 40px ${alpha(theme.palette.secondary.main, 0.35)}`,
                animation: 'successPulse 2s ease-in-out infinite',
              }}
            >
              <CheckIcon sx={{ fontSize: 64, color: 'white' }} />
            </Box>
          </Zoom>
          
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, mb: 2 }}>
            <CelebrationIcon sx={{ color: 'warning.main', fontSize: 28 }} />
            <Typography
              variant="h3"
              component="h1"
              sx={{
                fontWeight: 700,
                background: isCheckIn
                  ? 'linear-gradient(135deg, #10B981 0%, #059669 100%)'
                  : `linear-gradient(135deg, ${theme.palette.secondary.main} 0%, ${theme.palette.secondary.dark} 100%)`,
                backgroundClip: 'text',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              Success!
            </Typography>
            <CelebrationIcon sx={{ color: 'warning.main', fontSize: 28 }} />
          </Box>
          
          <Typography
            variant="h6"
            color="text.secondary"
            sx={{ mb: 1, fontWeight: 500 }}
          >
            {isCheckIn 
              ? 'You have been checked in successfully!' 
              : 'You have been checked out successfully!'}
          </Typography>
          
          <Typography
            variant="body1"
            color="text.secondary"
            sx={{ mb: 4 }}
          >
            {isCheckIn 
              ? 'Have a great day at school! 🎉' 
              : 'See you next time! 👋'}
          </Typography>
          
          <Box sx={{ px: 4 }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
              Redirecting back to home...
            </Typography>
            <LinearProgress 
              variant="determinate" 
              value={progress}
              sx={{
                height: 8,
                borderRadius: 4,
                backgroundColor: alpha(theme.palette.primary.main, 0.12),
                '& .MuiLinearProgress-bar': {
                  borderRadius: 4,
                  background: isCheckIn
                    ? 'linear-gradient(135deg, #10B981 0%, #34D399 100%)'
                    : `linear-gradient(135deg, ${theme.palette.secondary.main} 0%, ${theme.palette.secondary.light} 100%)`,
                },
              }}
            />
          </Box>
        </Paper>
      </Fade>
      
      {/* Animations */}
      <style>
        {`
          @keyframes successPulse {
            0%, 100% { transform: scale(1); }
            50% { transform: scale(1.05); }
          }
          
          @keyframes confetti {
            0% { 
              opacity: 1; 
              transform: translateY(0) rotate(0deg) scale(1); 
            }
            100% { 
              opacity: 0; 
              transform: translateY(-100px) rotate(720deg) scale(0); 
            }
          }
        `}
      </style>
    </Box>
  );
};

export default KioskSuccess; 