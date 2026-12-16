import React, { useState } from 'react';
import { Menu, MenuItem, Box, Typography, useTheme, Tooltip } from '@mui/material';
import { ArrowDropDown as ArrowDropDownIcon } from '@mui/icons-material';
import styled from 'styled-components';
import { useThemeChoice } from '~/contexts/ThemeChoiceContext';
import { useTrialThemeOverride } from '~/hooks/useTrialThemeOverride';
import { useTranslation } from 'react-i18next';

const IconWrapper = styled(Box)`
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const ThemeMenuContainer = styled(Box)`
  display: flex;
  align-items: center;
  gap: 4px;
`;

const ThemeButton = styled(Box)<{ minWidth: number; disabled?: boolean }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 4px 8px;
  border: 2px solid ${({ theme, disabled }) =>
    disabled ? theme.palette.text.disabled : theme.palette.primary.main};
  border-radius: 6px;
  cursor: ${({ disabled }) => disabled ? 'not-allowed' : 'pointer'};
  min-width: ${({ minWidth }) => minWidth}px;
  opacity: ${({ disabled }) => disabled ? 0.6 : 1};

  &:hover {
    background-color: ${({ theme, disabled }) =>
      disabled ? 'transparent' : theme.palette.action.hover};
  }
`;

const StyledMenu = styled(Menu)<{ minWidth: number }>`
  .MuiPaper-root {
    width: ${({ minWidth }) => minWidth}px;
    border: 2px solid ${({ theme }) => theme.palette.primary.main};
    border-radius: 6px;
    padding: 4px;
  }
`;

const StyledMenuItem = styled(MenuItem)`
  padding: 8px; /* Adjust padding for better spacing */
  display: flex;
  align-items: center;
  justify-content: center; /* Center content horizontally */
  gap: 8px; /* Spacing between icon and text */
  text-align: center; /* Ensure text is centered */
`;

const THEME_OPTIONS = [
  { id: 'light', icon: '☀️' },
  { id: 'dark', icon: '🌙' },
];

const ThemeToggle: React.FC = () => {
  const { t } = useTranslation(); // Hook for translations
  const { isDarkTheme, toggleTheme } = useThemeChoice();
  const { isTrialUser } = useTrialThemeOverride();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);

  const theme = useTheme();
  const buttonMinWidth = theme.additions.layout.buttonMinWidth;

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    if (isTrialUser) return; // Don't open menu for trial users
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleThemeChange = (id: string) => {
    if ((id === 'dark' && !isDarkTheme) || (id === 'light' && isDarkTheme)) {
      toggleTheme();
    }
    handleClose();
  };

  const currentThemeOption = isTrialUser
    ? { id: 'trial', icon: '🔶' } // Custom trial icon
    : isDarkTheme
    ? THEME_OPTIONS.find((option) => option.id === 'dark')
    : THEME_OPTIONS.find((option) => option.id === 'light');

  return (
    <ThemeMenuContainer>
      <Tooltip
        title={isTrialUser ? "Trial users are restricted to light theme" : ""}
        placement="top"
      >
        <ThemeButton
          onClick={handleClick}
          minWidth={buttonMinWidth}
          disabled={isTrialUser}
        >
          <IconWrapper>{currentThemeOption?.icon}</IconWrapper>
          <Typography variant='body2'>
            {isTrialUser ? t('theme.trial') : t(`theme.${currentThemeOption?.id}`)}
          </Typography>
          {!isTrialUser && <ArrowDropDownIcon fontSize='small' />}
        </ThemeButton>
      </Tooltip>
      <StyledMenu
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        minWidth={buttonMinWidth}
      >
        {THEME_OPTIONS.map((option) => (
          <StyledMenuItem
            key={option.id}
            onClick={() => handleThemeChange(option.id)}
          >
            <IconWrapper>{option.icon}</IconWrapper>
            <Typography variant='body2'>{t(`theme.${option.id}`)}</Typography>
          </StyledMenuItem>
        ))}
      </StyledMenu>
    </ThemeMenuContainer>
  );
};

export default ThemeToggle;
