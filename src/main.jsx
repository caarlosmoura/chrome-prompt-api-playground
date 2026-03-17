import React from 'react';
import ReactDOM from 'react-dom/client';
import { CssBaseline, ThemeProvider, createTheme } from '@mui/material';
import App from './App';

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#b14f28',
    },
    secondary: {
      main: '#1f5f74',
    },
    background: {
      default: '#f3ecdf',
      paper: '#fffaf2',
    },
    success: {
      main: '#2f7a4b',
    },
    warning: {
      main: '#b06a1e',
    },
    error: {
      main: '#b3392f',
    },
  },
  shape: {
    borderRadius: 16,
  },
  typography: {
    fontFamily: '"Aptos", "Segoe UI", "Helvetica Neue", Arial, sans-serif',
    fontSize: 14,
    h1: {
      fontFamily: '"Georgia", "Times New Roman", serif',
      fontWeight: 700,
      letterSpacing: '-0.04em',
      lineHeight: 1.02,
    },
    h2: {
      fontWeight: 700,
    },
    h5: {
      fontSize: '1.15rem',
      fontWeight: 700,
      lineHeight: 1.2,
    },
    body1: {
      fontSize: '0.96rem',
      lineHeight: 1.65,
    },
    body2: {
      fontSize: '0.86rem',
      lineHeight: 1.6,
    },
    button: {
      fontSize: '0.92rem',
      fontWeight: 700,
      textTransform: 'none',
    },
    overline: {
      fontSize: '0.72rem',
      fontWeight: 700,
      letterSpacing: '0.08em',
    },
  },
  components: {
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
      styleOverrides: {
        root: {
          borderRadius: 12,
        },
      },
    },
    MuiTextField: {
      defaultProps: {
        size: 'small',
      },
    },
    MuiSlider: {
      defaultProps: {
        size: 'small',
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 600,
        },
      },
    },
  },
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <App />
    </ThemeProvider>
  </React.StrictMode>
);
