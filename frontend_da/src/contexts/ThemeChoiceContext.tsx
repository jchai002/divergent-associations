import React, {
  createContext,
  useState,
  useContext,
  useEffect,
  ReactNode,
} from 'react';
import { ThemeProvider as MuiThemeProvider, createTheme } from '@mui/material';
import { ThemeProvider as StyledThemeProvider } from 'styled-components';
import CssBaseline from '@mui/material/CssBaseline';
import { getThemeOptions } from '~/styles/theme';
import { useTrialThemeOverride, trialThemeColors } from '~/hooks/useTrialThemeOverride';

const lightTheme = {
  primary: '#ff8a65',
  secondary: '#ffd54f',
  accent: '#ffa07a',
  textDark: '#4d4d4d',
  textMuted: '#6B7280',
  textHeading: '#3e2723',
  textSuccess: '#388e3c',
  textWarning: '#f57c00',
  textError: '#d32f2f',
  textButton: '#4e342e',
  textDisabled: '#b3b3b3',
  border: '#e0e0e0',
  disabledBackground: '#e0e0e0',
  placeholder: '#9e9e9e',
  focus: '#000000',
  backgroundLight: '#fef9f4',
  backgroundDefault: '#faf3ed',
  backgroundPaper: '#ffffff',
  chartColors: [
    '#fff4e6', // Light peach
    '#ffe3cc', // Softer peach
    '#ffc9a6', // Medium peach
    '#ffa07a', // Softer primary shade
    '#ff8a65', // Primary color
  ],
};

const darkTheme = {
  primary: '#ff8a65',
  secondary: '#ffd54f',
  accent: '#22c55e',
  textDark: '#e0e0e0',
  textMuted: '#6B7280',
  textHeading: '#f3f4f6',
  textSuccess: '#16a34a',
  textWarning: '#facc15',
  textError: '#ef4444',
  textButton: '#ffffff',
  textDisabled: '#b3b3b3',
  border: '#5a5a66',
  disabledBackground: '#3a3b42',
  placeholder: '#9ca3af',
  focus: '#e0e0e0',
  backgroundLight: '#1f2937',
  backgroundDefault: '#121212',
  backgroundPaper: '#1e1e1e',
  chartColors: [
    '#fff4e6', // Light peach
    '#ffe3cc', // Softer peach
    '#ffc9a6', // Medium peach
    '#ffa07a', // Softer primary shade
    '#ff8a65', // Primary color
  ],
};

type ThemeChoiceContextType = {
  isDarkTheme: boolean;
  toggleTheme: () => void;
};

const ThemeChoiceContext = createContext<ThemeChoiceContextType | undefined>(
  undefined
);

export const useThemeChoice = (): ThemeChoiceContextType => {
  const context = useContext(ThemeChoiceContext);
  if (!context) {
    throw new Error('useThemeChoice must be used within a ThemeChoiceProvider');
  }
  return context;
};

export const ThemeChoiceProvider = ({ children }: { children: ReactNode }) => {
  const [isDarkTheme, setIsDarkTheme] = useState<boolean>(true);
  const [isMounted, setIsMounted] = useState<boolean>(false); // Tracks hydration
  const { isTrialUser } = useTrialThemeOverride();

  useEffect(() => {
    setIsMounted(true); // Component is now mounted
    const savedTheme = localStorage.getItem('isDarkTheme');
    if (savedTheme) {
      setIsDarkTheme(JSON.parse(savedTheme));
    }
  }, []);

  const toggleTheme = () => {
    // Don't allow trial users to toggle theme
    if (isTrialUser) {
      return;
    }

    setIsDarkTheme((prev) => {
      const newTheme = !prev;
      localStorage.setItem('isDarkTheme', JSON.stringify(newTheme));
      return newTheme;
    });
  };

  // For trial users, always use trial theme regardless of user preference
  const themeColors = isTrialUser ? trialThemeColors : (isDarkTheme ? darkTheme : lightTheme);

  const theme = createTheme(
    getThemeOptions(themeColors)
  );

  // Avoid rendering theme until after hydration
  if (!isMounted) {
    return null; // Render nothing until client-side hydration
  }

  return (
    <ThemeChoiceContext.Provider value={{ isDarkTheme, toggleTheme }}>
      <MuiThemeProvider theme={theme}>
        <StyledThemeProvider theme={theme}>
          <CssBaseline />
          {children}
        </StyledThemeProvider>
      </MuiThemeProvider>
    </ThemeChoiceContext.Provider>
  );
};
