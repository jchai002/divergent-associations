import React, { useState } from 'react';

import { Box, Button, Divider } from '@mui/material';
import { useTranslation } from 'react-i18next';

import FacilitatorSetup from './FacilitatorSetup';
import RoleChoice from './RoleChoice';
import TeamMemberInstructions from './TeamMemberInstructions';
import TeamMemberJoin from './TeamMemberJoin';
import TeamMembersList from './TeamMembersList';

import { ExerciseProps } from '~/interfaces/ExerciseInterfaces';

const ROLES = {
  FACILITATOR: 'facilitator' as const,
  TEAM_MEMBER: 'teamMember' as const,
};

const STEPS = {
  CHOOSE_ROLE: 1,
  SETUP: 2,
  TEAM_MEMBERS: 3,
  EXERCISE_CONTENT: 4,
};

interface TeamExerciseWizardProps extends ExerciseProps {
  exerciseContent: React.ReactNode;
  isHumanBotCollab: boolean;
}

const TeamExerciseWizard: React.FC<TeamExerciseWizardProps> = ({
  id,
  exerciseContent,
  isHumanBotCollab,
}) => {
  const { t } = useTranslation();
  const [role, setRole] = useState<'facilitator' | 'teamMember' | null>(null);
  const [step, setStep] = useState(STEPS.CHOOSE_ROLE);
  const [joinedSuccessfully, setJoinedSuccessfully] = useState(false);
  const [facilitatorName, setFacilitatorName] = useState<string | null>(null);

  const handleJoinSuccess = (facilitatorName: string) => {
    setJoinedSuccessfully(true);
    setFacilitatorName(facilitatorName);
    setStep(STEPS.TEAM_MEMBERS);
  };

  const handleRoleSelect = (selectedRole: 'facilitator' | 'teamMember') => {
    setRole(selectedRole);
    setStep(STEPS.SETUP);
  };

  const nextStep = () => setStep((prevStep) => prevStep + 1);

  const prevStep = () => {
    setStep((prevStep) => {
      if (prevStep === STEPS.SETUP) {
        setRole(null); // Reset role when going back to CHOOSE_ROLE
      }
      return prevStep - 1;
    });
  };

  const getNextButtonLabel = () => {
    if (role === ROLES.FACILITATOR) {
      switch (step) {
      case STEPS.SETUP:
        return t('team_exercise_wizard.view_team_members');
      case STEPS.TEAM_MEMBERS:
        return t('team_exercise_wizard.start_exercise');
      default:
        return t('team_exercise_wizard.next');
      }
    }
    return t('team_exercise_wizard.next');
  };

  return (
    <Box sx={{ maxWidth: '800px', mx: 'auto', mt: 4 }}>
      {/* Step 1: Choose Role */}
      {step === STEPS.CHOOSE_ROLE && (
        <RoleChoice
          exerciseId={id}
          onRoleSelect={handleRoleSelect}
          role={role}
          isHumanBotCollab={isHumanBotCollab}
        />
      )}

      {/* Step 2 for Facilitator: Generate Invite Link */}
      {role === ROLES.FACILITATOR && step === STEPS.SETUP && (
        <FacilitatorSetup exerciseId={id} onSetupComplete={nextStep} />
      )}

      {/* Step 3 for Facilitator: Show Team Members */}
      {role === ROLES.FACILITATOR && step === STEPS.TEAM_MEMBERS && (
        <TeamMembersList exerciseId={id} />
      )}

      {/* Step 4: Show Facilitator Content */}
      {step === STEPS.EXERCISE_CONTENT &&
        role === ROLES.FACILITATOR &&
        exerciseContent}

      {/* Team Member Flow */}
      {role === ROLES.TEAM_MEMBER &&
        step === STEPS.SETUP &&
        !joinedSuccessfully && (
        <TeamMemberJoin onJoinSuccess={handleJoinSuccess} />
      )}
      {role === ROLES.TEAM_MEMBER &&
        step === STEPS.TEAM_MEMBERS &&
        joinedSuccessfully && (
        <TeamMemberInstructions
          facilitatorName={facilitatorName || 'Facilitator'}
        />
      )}

      {step !== STEPS.CHOOSE_ROLE && step !== STEPS.EXERCISE_CONTENT && (
        <Divider sx={{ my: 6 }} />
      )}

      {/* Navigation Buttons */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          mt: 3,
        }}
      >
        {/* Only show Back button if:
              - User is not a team member who has already joined successfully.
              - User is not a facilitator who has started the exercise. */}
        {step > STEPS.CHOOSE_ROLE &&
          (!joinedSuccessfully || role !== ROLES.TEAM_MEMBER) &&
          (role !== ROLES.FACILITATOR || step < STEPS.EXERCISE_CONTENT) && (
          <Button variant='outlined' onClick={prevStep}>
            {t('team_exercise_wizard.back')}
          </Button>
        )}

        {role === ROLES.FACILITATOR &&
          step > STEPS.CHOOSE_ROLE &&
          step < STEPS.EXERCISE_CONTENT && (
          <Button variant='contained' color='primary' onClick={nextStep}>
            {getNextButtonLabel()}
          </Button>
        )}
      </Box>
    </Box>
  );
};

export default TeamExerciseWizard;
