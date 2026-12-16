import { useState, useEffect } from 'react';
import { jwtDecode } from 'jwt-decode';
import { getToken } from '~/utils/api'; // Adjust path if needed

interface User {
  email: string;
  firstName: string;
  lastName: string;
  role: string;
}

export const useUser = () => {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const token = getToken(); // Get the JWT token from local storage
    if (token) {
      try {
        const decodedToken = jwtDecode<User>(token); // Decode the token with type annotation
        setUser({
          email: decodedToken.email,
          firstName: decodedToken.firstName,
          lastName: decodedToken.lastName,
          role: decodedToken.role,
        });
      } catch (error) {
        console.error('Failed to decode token:', error);
      }
    }
  }, []);

  return user;
};
