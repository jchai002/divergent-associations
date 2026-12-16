// src/contexts/NotificationContext.tsx
import React, {
  createContext,
  useContext,
  useState,
  ReactNode,
  useCallback,
} from 'react';
import { AlertColor } from '@mui/material';
import { SUCCESS, ERROR } from '~/utils/constants';

interface NotificationContextType {
  notify: (message: string, type?: string) => void;
  notification: { message: string; type: AlertColor } | null;
  clearNotification: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(
  undefined
);

const typeToAlertColor = (type: string): AlertColor => {
  switch (type) {
    case SUCCESS:
      return 'success';
    case ERROR:
      return 'error';
    default:
      return 'info'; // Default to 'info' if type is not recognized
  }
};

export const NotificationProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [notification, setNotification] = useState<{
    message: string;
    type: AlertColor;
  } | null>(null);

  const notify = useCallback((message: string, type: string = 'info') => {
    setNotification({ message, type: typeToAlertColor(type) });
  }, []);

  const clearNotification = () => {
    setNotification(null);
  };

  return (
    <NotificationContext.Provider
      value={{ notify, notification, clearNotification }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error(
      'useNotification must be used within a NotificationProvider'
    );
  }
  return context;
};
