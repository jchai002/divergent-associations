import { useCallback } from 'react';
import { useApi } from './useApi';
import {
  getFeedbackQuestionsAPI,
  submitFeedbackResponseAPI,
} from '~/utils/api';

export const useFeedback = () => {
  const { callApi, loading } = useApi();

  /**
   * Fetch feedback questions
   */
  const fetchFeedbackQuestions = useCallback(async () => {
    return await callApi(
      () => getFeedbackQuestionsAPI(),
      'Feedback questions fetched successfully'
    );
  }, [callApi]);

  /**
   * Submit feedback responses
   */
  const submitFeedbackResponse = useCallback(
    async (params: {
      most_favorite_exercise: string;
      most_favorite_reason?: string;
      least_favorite_exercise: string;
      least_favorite_reason?: string;
      ai_liking: string;
      ai_liking_reason?: string;
      satisfaction: string;
      relevance: string;
      interest: string;
      recommendation: string;
      instruction_clarity: string;
      platform_simplicity: string;
      platform_smoothness: string;
      platform_speed: string;
      sitting_with_friends?: boolean;
      additional_comments?: string;
    }) => {
      return await callApi(
        () => submitFeedbackResponseAPI(params),
        'Feedback response submitted successfully'
      );
    },
    [callApi]
  );



  return {
    fetchFeedbackQuestions,
    submitFeedbackResponse,
    loading,
  };
};
