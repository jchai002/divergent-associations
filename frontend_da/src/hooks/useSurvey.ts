import { useCallback } from 'react';

import { useApi } from './useApi';

import {
  getSurveyQuestionsAPI,
  submitSurveyResponseAPI,
  checkSurveyCompletionAPI, // Import the new API function
} from '~/utils/api';

export const useSurvey = () => {
  const { callApi, loading } = useApi();

  /**
   * Fetch survey questions
   */
  const fetchSurveyQuestions = useCallback(async () => {
    return await callApi(
      () => getSurveyQuestionsAPI(),
      'Survey questions fetched successfully'
    );
  }, [callApi]);

  /**
   * Submit survey responses
   */
  const submitSurveyResponse = useCallback(
    async (params: {
      gender: string;
      race_ethnicity: string;
      age: string;
      english_comfort: string;
      education: string;
      major: string;
      consent: boolean;
    }) => {
      return await callApi(
        () => submitSurveyResponseAPI(params),
        'Survey response submitted successfully'
      );
    },
    [callApi]
  );

  /**
   * Check survey completion
   */
  const checkSurveyCompletion = useCallback(async () => {
    return await callApi(() => checkSurveyCompletionAPI());
  }, [callApi]);

  return {
    fetchSurveyQuestions,
    submitSurveyResponse,
    checkSurveyCompletion, // Add the new function to the returned object
    loading,
  };
};
