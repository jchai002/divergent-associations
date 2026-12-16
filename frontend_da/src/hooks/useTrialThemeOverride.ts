import { useAuth } from '~/contexts/AuthContext';

// Elegant blue trial theme colors
export const trialThemeColors = {
  primary: '#5163B0', // Blue primary
  secondary: '#7B68EE', // Medium slate blue secondary
  accent: '#4A90E2', // Blue accent
  textDark: '#2C3E50', // Dark blue-gray text
  textMuted: '#5D6D7E', // Muted blue-gray text
  textHeading: '#1A237E', // Dark blue headings
  textSuccess: '#27AE60', // Green success
  textWarning: '#F39C12', // Orange warning
  textError: '#E74C3C', // Red error
  textButton: '#FFFFFF', // White text on blue buttons
  textDisabled: '#BDC3C7', // Light gray disabled
  border: '#D6EAF8', // Light blue border
  disabledBackground: '#F8FBFF', // Very light blue disabled background
  placeholder: '#85C1E9', // Light blue placeholder
  focus: '#4A90E2', // Blue focus color
  backgroundLight: '#F0F8FF', // Very light blue background
  backgroundDefault: '#E8F4FD', // Light blue background
  backgroundPaper: '#FFFFFF', // White paper background
  chartColors: [
    '#5163B0', // Blue
    '#7B68EE', // Medium slate blue
    '#4A90E2', // Blue accent
    '#5DADE2', // Light blue
    '#85C1E9', // Sky blue
  ],
};

export const useTrialThemeOverride = () => {
  // We can't use useAuth here because this might be called before AuthProvider
  // Instead, we'll check localStorage for user info
  const getTrialStatus = () => {
    // Trial theme is temporarily disabled - always return false
    // To re-enable, uncomment the code below and comment out this return statement
    return false;

    /*
    if (typeof window === 'undefined') return false;

    try {
      const storedUser = localStorage.getItem('storedUser');
      if (storedUser) {
        const user = JSON.parse(storedUser);
        return user?.is_trial_instructor || user?.is_trial_student || false;
      }
    } catch (error) {
      console.error('Error parsing stored user:', error);
    }

    return false;
    */
  };

  return {
    isTrialUser: getTrialStatus(),
    trialThemeColors,
  };
};
