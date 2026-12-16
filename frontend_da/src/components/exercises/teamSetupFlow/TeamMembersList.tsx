import React, { useEffect, useState, memo } from 'react';

import {
  Box,
  Typography,
  CircularProgress,
  List,
  ListItem,
  ListItemText,
  Divider,
} from '@mui/material';
import { useTranslation } from 'react-i18next';

import { useGetTeamMembers } from '~/hooks/useGetTeamMembers';

interface TeamMembersListProps {
  exerciseId: string;
  pollingInterval?: number;
}

// Memoized list item component to prevent unnecessary re-renders
const MemberListItem = memo(({ member, isLast }: {
  member: { email: string; name: string; },
  isLast: boolean
}) => (
  <React.Fragment>
    <ListItem>
      <ListItemText
        primary={member.email}
        primaryTypographyProps={{ fontWeight: 'bold' }}
        secondaryTypographyProps={{ color: 'text.secondary' }}
      />
    </ListItem>
    {!isLast && <Divider />}
  </React.Fragment>
));

MemberListItem.displayName = 'MemberListItem';

const TeamMembersList: React.FC<TeamMembersListProps> = ({
  exerciseId,
  pollingInterval = 5000
}) => {
  const { t } = useTranslation();
  const { getTeamMembers, loading } = useGetTeamMembers();
  const [teamMembers, setTeamMembers] = useState<
    { name: string; email: string }[]
  >([]);
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  const fetchMembers = async () => {
    const members = await getTeamMembers({ exerciseId });
    if (members) {
      // Only update if there are changes
      if (JSON.stringify(members) !== JSON.stringify(teamMembers)) {
        setTeamMembers(members);
      }
    }
    if (isInitialLoading) {
      setIsInitialLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
    const intervalId = setInterval(fetchMembers, pollingInterval);
    return () => clearInterval(intervalId);
  }, [exerciseId, pollingInterval]);

  return (
    <Box>
      <Box>
        <Typography variant='body1' gutterBottom  sx={{
              color: 'text.secondary',
              marginBottom: 2,
            }}>
          {t('team_members_list.team_members_instructions')}
        </Typography>
        <Typography variant='h6' gutterBottom >
          {t('team_members_list.members_joined')}
        </Typography>
      </Box>
      <Box
        sx={{
          padding: 2,
          borderRadius: 1,
          backgroundColor: 'rgba(0, 0, 0, 0.05)',
          borderLeft: '4px solid',
          borderColor: 'primary.main',
          mx: 'auto',
          mt: 3,
          mb: 6,
        }}
      >
        {isInitialLoading ? (
          <Box display='flex' alignItems='center' justifyContent='center' p={2}>
            <CircularProgress />
          </Box>
        ) : teamMembers.length > 0 ? (
          <List>
            {teamMembers.map((member, index) => (
              <MemberListItem
                key={member.email}
                member={member}
                isLast={index === teamMembers.length - 1}
              />
            ))}
          </List>
        ) : (
          <Box display='flex' alignItems='center' justifyContent='center' p={2}>
            <Typography variant='body1' color='text.secondary'>
              {t('team_members_list.awaiting_members')}
            </Typography>
          </Box>
        )}
      </Box>
    </Box>
  );
};

export default memo(TeamMembersList);
