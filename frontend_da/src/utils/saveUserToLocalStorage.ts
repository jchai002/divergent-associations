// utils/auth.ts
import { User } from '~/interfaces/UserInterface';

const saveUserToLocalStorage = (
  userDetails: any,
  setUser: (user: User | null) => void,
  storage: Storage = localStorage
) => {
  const flattenedUser: User = {
    email: userDetails.details.email,
    firstName: userDetails.details.first_name,
    lastName: userDetails.details.last_name,
    role: userDetails.role,
    sessions:
      userDetails.role === 'student'
        ? userDetails.details.sessions || []
        : undefined,
    studentSessionLimit:
      userDetails.role === 'instructor'
        ? userDetails.details.student_session_limit
        : undefined,
    is_trial_instructor: userDetails.is_trial_instructor || false,
    is_trial_student: userDetails.is_trial_student || false,
  };

  // Check if the user details include survey completion info
  if (userDetails.details.has_survey_response !== undefined) {
    const completionStatus = userDetails.details.has_survey_response
      ? 'true'
      : 'false';

    // Store survey completion status in the specified storage and cookies for redundancy
    try {
      storage.setItem('surveyCompleted', completionStatus);
      // Also store in cookies for additional redundancy
      document.cookie = `surveyCompleted=${completionStatus}; path=/; max-age=31536000`;
    } catch (e) {
      console.error('Error storing survey completion status', e);
      // If the specified storage fails, try cookies as fallback
      try {
        document.cookie = `surveyCompleted=${completionStatus}; path=/; max-age=31536000`;
      } catch (innerError) {
        console.error('All storage mechanisms failed', innerError);
      }
    }
  }

  storage.setItem('storedUser', JSON.stringify(flattenedUser)); // Save to specified storage
  setUser(flattenedUser); // Set the user globally
};

export default saveUserToLocalStorage;
