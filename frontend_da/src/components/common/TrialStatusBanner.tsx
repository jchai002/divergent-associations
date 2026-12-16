import { Alert } from '@mui/material';

// interface TrialStatusBannerProps {
//   User: {
//     is_trial_instructor: boolean;
//     is_trial_student: boolean;
//   };
// }

export const TrialStatusBanner = ({is_trial_instructor, is_trial_student}: {is_trial_instructor: boolean, is_trial_student: boolean}) => {
  if (!is_trial_instructor && !is_trial_student) return null;

  return (
    <Alert variant="filled" severity="info" sx={{ mb: 5 }}>
      This is a trial account for demo purposes only.
    </Alert>
  );
};
