import {  ThemeOptions } from '@mui/material/styles';

declare module '@mui/material/styles' {
  interface Theme {
    additions: {
      colors: {
        primary: string;
        secondary: string;
        accent: string;
        textDark: string;
        textMuted: string;
        textHeading: string;
        textSuccess: string;
        textWarning: string;
        textError: string;
        textButton: string;
        textDisabled: string;
        border: string;
        disabledBackground: string;
        placeholder: string;
        focus: string;
        backgroundLight: string;
        backgroundDefault: string;
        backgroundPaper: string;
      };
      chart: {
        labelColor: string;
        heatmapLabelColor: string;
        axisLineColor: string;
        inRangeColors: string[];
        shadowColor: string;
        backgroundColor: string;
        width: string;
        height: string;
        padding: string;
      };
      layout: {
        sidebarMinWidth: number;
        formMaxWidth: number;
        buttonMinWidth: number;
      };
    };
  }
  interface ThemeOptions {
    additions?: {
      colors?: Partial<Theme['additions']['colors']>;
      chart?: Partial<Theme['additions']['chart']>;
      layout?: Partial<Theme['additions']['layout']>;
    };
  }
}


// Function to generate theme options dynamically
export const getThemeOptions = (customColors: any): ThemeOptions => {
  const chartProperties = {
    labelColor: customColors.textDark,
    heatmapLabelColor: customColors.textMuted,
    axisLineColor: customColors.border,
    inRangeColors: customColors.chartColors,
    shadowColor: 'rgba(0, 0, 0, 0.2)',
    backgroundColor: customColors.backgroundPaper,
    width: '700px',
    height: '550px',
    padding: '18px',
  };

  const layoutProperties = {
    sidebarMinWidth: 340,
    formMaxWidth: 1000,
    buttonMinWidth: 200,
  };

  return {
    palette: {
      primary: { main: customColors.primary },
      secondary: { main: customColors.secondary },
      background: {
        default: customColors.backgroundDefault,
        paper: customColors.backgroundPaper,
      },
      text: {
        primary: customColors.textDark,
        secondary: customColors.textMuted,
        disabled: customColors.textDisabled,
      },
      action: {
        disabled: customColors.textDisabled,
        disabledBackground: customColors.disabledBackground,
      },
      success: { main: customColors.textSuccess },
      warning: { main: customColors.textWarning },
      error: { main: customColors.textError },
    },
    components: {
      MuiIconButton: {
        styleOverrides: {
          root: {
            '& .MuiSvgIcon-root': {
              color: customColors.textMuted,
            },
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            borderWidth: '2px', // Ensures all buttons with a border use 2px
            borderStyle: 'solid',
            '&.MuiButton-outlined': {
              borderWidth: '2px', // Applies specifically to outlined buttons
            },
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            '& fieldset': {
              borderWidth: '2px', // Sets the border width for all input fields
              borderColor: customColors.border,
            },
            '&:hover fieldset': {
              borderColor: customColors.primary,
            },
            '&.Mui-focused fieldset': {
              borderColor: customColors.focus,
            },
          },
          input: {
            '&::placeholder': {
              color: customColors.placeholder,
            },
          },
        },
      },
      MuiInputLabel: {
        styleOverrides: {
          root: {
            color: customColors.placeholder,
            '&.Mui-focused': {
              color: customColors.focus,
            },
          },
        },
      },
      MuiTypography: {
        styleOverrides: {
          body1: {
            color: customColors.textDark,
          },
          body2: {
            color: customColors.textMuted,
          },
          h1: {
            color: customColors.textHeading,
          },
          h2: {
            color: customColors.textHeading,
          },
          h3: {
            color: customColors.textHeading,
          },
          caption: {
            color: customColors.textMuted,
          },
        },
      },
      MuiDivider: {
        styleOverrides: {
          root: {
            backgroundColor: customColors.border,
          },
        },
      },
      MuiLinearProgress: {
        styleOverrides: {
          root: {
            backgroundColor: customColors.border,
          },
          bar: {
            backgroundColor: customColors.primary,
          },
        },
      },
    },
    typography: {
      fontFamily: `'Libre Franklin', Arial, sans-serif`,
      h1: { color: customColors.textHeading, fontWeight: 700, fontSize: '2rem' },
      h2: { color: customColors.textHeading, fontWeight: 600, fontSize: '1.75rem' },
      h3: { color: customColors.textHeading, fontWeight: 500, fontSize: '1.5rem' },
      body1: { color: customColors.textDark, fontSize: '1rem' },
      body2: { color: customColors.textMuted, fontSize: '0.875rem' },
      button: {
        color: customColors.textButton,
        textTransform: 'none' as 'none', // Fix for type incompatibility
      },
      caption: { color: customColors.textMuted, fontSize: '0.75rem' },
    },
    shape: {
      borderRadius: 8,
    },
    spacing: 4,
    additions: {
      colors: customColors,
      chart: chartProperties,
      layout: layoutProperties,
    },
  };
};
