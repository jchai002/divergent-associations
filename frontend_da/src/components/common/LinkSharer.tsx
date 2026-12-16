import React from 'react';
import { Box, TextField, InputAdornment, IconButton } from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import { useNotification } from '~/contexts/NotificationContext';
import { useTranslation } from 'react-i18next';

interface LinkSharerProps {
  link: string;
  fullWidth?: boolean;
}

const LinkSharer: React.FC<LinkSharerProps> = ({ link, fullWidth = true }) => {
  const { notify } = useNotification();
  const { t } = useTranslation();

  const handleCopyLink = async () => {
    try {
      if (!navigator.clipboard) {
        // Fallback for unsupported environments
        const textArea = document.createElement('textarea');
        textArea.value = link;
        textArea.style.position = 'fixed'; // Avoid scrolling to bottom
        textArea.style.opacity = '0';
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        notify(t('link_sharer.copy_success'), 'success');
        return;
      }
      // Use Clipboard API
      await navigator.clipboard.writeText(link);
      notify(t('link_sharer.copy_success'), 'success');
    } catch (error) {
      console.error('Error copying link:', error);
      notify(t('link_sharer.copy_failure'), 'error');
    }
  };

  return (
    <Box width={fullWidth ? '100%' : 'auto'} mt={2}>
      <TextField
        value={link}
        variant='outlined'
        fullWidth
        slotProps={{
          input: {
            readOnly: true,
            endAdornment: (
              <InputAdornment position='end'>
                <IconButton onClick={handleCopyLink} edge='end' color='primary'>
                  <ContentCopyIcon />
                </IconButton>
              </InputAdornment>
            ),
          },
        }}
        sx={{
          backgroundColor: 'background.paper',
          '& .MuiOutlinedInput-root': {
            borderRadius: '4px',
          },
        }}
      />
    </Box>
  );
};

export default LinkSharer;
