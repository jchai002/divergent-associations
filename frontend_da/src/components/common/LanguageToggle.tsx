import React, { useEffect } from 'react';
import { Menu, MenuItem, Box, Typography, useTheme } from '@mui/material';
import { ArrowDropDown as ArrowDropDownIcon } from '@mui/icons-material';
import styled from 'styled-components';

const IconWrapper = styled(Box)`
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const LanguageMenuContainer = styled(Box)`
  display: flex;
  align-items: center;
  gap: 4px;
`;

const LanguageButton = styled(Box)<{ minWidth: number }>`
  display: flex;
  align-items: center;
  justify-content: space-between; /* Ensures the arrow stays at the end */
  gap: 6px;
  padding: 4px 8px;
  border: 2px solid ${({ theme }) => theme.palette.primary.main};
  border-radius: 6px;
  cursor: pointer;
  min-width: ${({ minWidth }) => minWidth}px;

  &:hover {
    background-color: ${({ theme }) => theme.palette.action.hover};
  }
`;

const StyledMenu = styled(Menu)<{ minWidth: number }>`
  .MuiPaper-root {
    max-height: 160px;
    width: ${({ minWidth }) => minWidth}px;
    border: 2px solid ${({ theme }) => theme.palette.primary.main};
    border-radius: 6px;
    padding: 4px;
  }
`;

const StyledMenuItem = styled(MenuItem)`
  padding: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
`;

const LANGUAGE_OPTIONS = [
  { code: 'en', name: 'English', flag: '🇺🇸' },
  { code: 'ch', name: '中文', flag: '🇨🇳' },
];

interface LanguageToggleProps {
  currentLanguage: string;
  onChange: (code: string) => void;
}

const LanguageToggle: React.FC<LanguageToggleProps> = ({
  currentLanguage,
  onChange,
}) => {
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);

  const theme = useTheme();
  const buttonMinWidth = theme.additions.layout.buttonMinWidth;

  useEffect(() => {
    const savedLanguage = localStorage.getItem('selectedLanguage');
    if (savedLanguage && savedLanguage !== currentLanguage) {
      onChange(savedLanguage);
    }
  }, [currentLanguage, onChange]);

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleLanguageChange = (code: string) => {
    onChange(code);
    localStorage.setItem('selectedLanguage', code);
    handleClose();
  };

  const currentLanguageOption =
    LANGUAGE_OPTIONS.find((lang) => lang.code === currentLanguage) ||
    LANGUAGE_OPTIONS[0];

  return (
    <LanguageMenuContainer>
      <LanguageButton onClick={handleClick} minWidth={buttonMinWidth}>
        <IconWrapper>{currentLanguageOption.flag}</IconWrapper>
        <Typography variant='body2'>{currentLanguageOption.name}</Typography>
        <ArrowDropDownIcon fontSize='small' />
      </LanguageButton>
      <StyledMenu
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        minWidth={buttonMinWidth}
      >
        {LANGUAGE_OPTIONS.map((lang) => (
          <StyledMenuItem
            key={lang.code}
            onClick={() => handleLanguageChange(lang.code)}
          >
            <IconWrapper>{lang.flag}</IconWrapper>
            <Typography variant='body2'>{lang.name}</Typography>
          </StyledMenuItem>
        ))}
      </StyledMenu>
    </LanguageMenuContainer>
  );
};

export default LanguageToggle;
