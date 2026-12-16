import axios, {
  AxiosError,
  AxiosRequestConfig,
  InternalAxiosRequestConfig,
} from 'axios';

import config from '~/config';

// Set up the base URL for Axios
axios.defaults.baseURL = config.NEXT_PUBLIC_DA_API_BASE_URL;
axios.defaults.withCredentials = true;

// Helper functions to get tokens from storage
export const getToken = () => {
  // Check sessionStorage first for trial users, then localStorage
  const sessionToken = sessionStorage.getItem('token');
  if (sessionToken) {
    return sessionToken;
  }
  return localStorage.getItem('token');
};

const getRefreshToken = () => {
  // Check sessionStorage first for trial users, then localStorage
  const sessionRefreshToken = sessionStorage.getItem('refreshToken');
  if (sessionRefreshToken) {
    return sessionRefreshToken;
  }
  return localStorage.getItem('refreshToken');
};

export { getRefreshToken };

// Helper function to store tokens
export const storeAuth = (access: string, refresh: string, storage: Storage = localStorage) => {
  storage.setItem('token', access);
  storage.setItem('refreshToken', refresh);
  axios.defaults.headers.common['Authorization'] = `Bearer ${access}`;
};

const clearAuth = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('refreshToken');
  sessionStorage.removeItem('token');
  sessionStorage.removeItem('refreshToken');
  delete axios.defaults.headers.common['Authorization'];
};

const getSelectedLanguage = (): string => {
  // Assume a function or context exists that retrieves the selected language
  // Example: return 'en' or 'ch'
  return localStorage.getItem('selectedLanguage') || 'en'; // Fallback to 'en' if not set
};

const getCsrfToken = () => {
  const cookies = document.cookie.split('; ');
  const csrfCookie = cookies.find((cookie) => cookie.startsWith('csrftoken='));
  return csrfCookie ? csrfCookie.split('=')[1] : null;
};

// Custom Axios config interface with `requiresAuth`
interface CustomAxiosRequestConfig extends AxiosRequestConfig {
  requiresAuth?: boolean;
}
axios.interceptors.request.use(
  (request: CustomAxiosRequestConfig) => {
    const token = getToken();
    if (request.requiresAuth && token) {
      const req = request as InternalAxiosRequestConfig<any>;
      req.headers = req.headers || {};
      req.headers.Authorization = `Bearer ${token}`;
    }
    return request as InternalAxiosRequestConfig<any>;
  },
  (error) => Promise.reject(error)
);

axios.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as CustomAxiosRequestConfig & {
      _retry?: boolean;
    };

    if (
      error.response?.status === 401 &&
      originalRequest.requiresAuth &&
      !originalRequest._retry
    ) {
      const refreshToken = getRefreshToken();
      originalRequest._retry = true;

      if (refreshToken) {
        try {
          const { data } = await axios.post('/auth/token/refresh/', {
            refresh: refreshToken,
          });
          storeAuth(data.access, refreshToken);

          const retryRequest =
            originalRequest as InternalAxiosRequestConfig<any>;
          retryRequest.headers = retryRequest.headers || {};
          retryRequest.headers.Authorization = `Bearer ${data.access}`;

          return axios(retryRequest);
        } catch (refreshError: any) {
          if (refreshError.response?.status === 401) {
            clearAuth();
          }
          return Promise.reject(refreshError);
        }
      } else {
        clearAuth();
      }
    }
    return Promise.reject(error);
  }
);

// Non-Authenticated API Calls
export const registerInstructorAPI = async (params: {
  authorizationCode: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}) => {
  try {
    const response = await axios.post(
      '/instructor-sign-up/',
      {
        authorization_code: params.authorizationCode,
        instructor: {
          first_name: params.firstName,
          last_name: params.lastName,
          email: params.email,
        },
        password: params.password,
      },
      { headers: { Authorization: '' } }
    );
    return response.data;
  } catch (error: any) {
    if (error.response && error.response.data && error.response.data.error) {
      throw new Error(error.response.data.error); // Preserve server error message
    }
    throw new Error('An unexpected error occurred.'); // Fallback error message
  }
};

export const registerStudentAPI = async (params: {
  inviteCode: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  isTestAccount?: boolean; // Optional parameter
}) => {
  const response = await axios.post(
    '/student-sign-up/',
    {
      invite_code: params.inviteCode,
      student: {
        first_name: params.firstName,
        last_name: params.lastName,
        email: params.email,
        is_test_account: params.isTestAccount || false, // Default to false if not provided
      },
      password: params.password,
    },
    { headers: { Authorization: '' } } // Clear auth header explicitly
  );
  return response.data;
};

export const loginAPI = async (params: { email: string; password: string }, storage: Storage = localStorage) => {
  const response = await axios.post(
    '/auth/token/',
    {
      username: params.email, // Send email as username
      password: params.password,
    },
    { headers: { Authorization: '' } } // Clear auth header explicitly
  );
  const { access, refresh } = response.data;

  // Initially store in the provided storage (default localStorage)
  storeAuth(access, refresh, storage);

  // If storage is localStorage, we need to check if user is trial and move tokens if needed
  if (storage === localStorage) {
    try {
      // Fetch user details to determine if they are trial user
      const userData = await getUserDetailsAPI();
      const correctStorage = userData.is_trial_instructor || userData.is_trial_student ? sessionStorage : localStorage;

      // If the correct storage is different from current storage, move the tokens
      if (correctStorage !== storage) {
        correctStorage.setItem('token', access);
        correctStorage.setItem('refreshToken', refresh);
        // Remove from localStorage
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
      }
    } catch (error) {
      console.error('Error fetching user details during login:', error);
      // If we can't fetch user details, keep tokens in localStorage as fallback
    }
  }

  return response.data;
};

export const logoutAPI = () => {
  try {
    clearAuth();
    return 'Logged out successfully.';
  } catch (err) {
    return err;
  }
};

export const forgotPasswordAPI = async (params: { email: string }) => {
  const csrfToken = getCsrfToken();
  const formData = new URLSearchParams(); // Create form-encoded data
  formData.append('email', params.email);

  const response = await axios.post('/password_reset/', formData, {
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded', // Send as form data
      'X-CSRFToken': csrfToken,
    },
  });
  return response.data;
};

export const resetPasswordAPI = async (params: {
  uidb64: string;
  token: string;
  newPassword: string;
}) => {
  const csrfToken = getCsrfToken();
  const response = await axios.post(
    `/password_reset_confirm/${params.uidb64}/${params.token}/`,
    {
      new_password: params.newPassword,
    },
    {
      headers: {
        'X-CSRFToken': csrfToken, // Include CSRF token
      },
    }
  );
  return response.data;
};

// Authenticated API Calls
export const getUserDetailsAPI = async () => {
  const response = await axios.get('/user/details/', {
    requiresAuth: true,
  } as CustomAxiosRequestConfig);
  return response.data;
};

export const createClassSessionAPI = async () => {
  const response = await axios.post('/class-session/', {}, {
    requiresAuth: true,
  } as CustomAxiosRequestConfig);
  return response.data;
};

export const getInstructorClassSessionAPI = async (params: {
  inviteCode: string;
}) => {
  const response = await axios.get(`/class-session/${params.inviteCode}/`, {
    requiresAuth: true, // Add this configuration in the correct position
  } as CustomAxiosRequestConfig);
  return response.data;
};

export const listClassSessionsAPI = async () => {
  const response = await axios.get('/class-session/', {
    requiresAuth: true,
  } as CustomAxiosRequestConfig);
  return response.data;
};

export const setActiveExerciseAPI = async (params: {
  inviteCode: string;
  activeExercise: string | null;
}) => {
  const response = await axios.patch(
    `/class-session/${params.inviteCode}/`,
    { active_exercise: params.activeExercise },
    { requiresAuth: true } as CustomAxiosRequestConfig
  );
  return response.data;
};

export const getCurrentExerciseAPI = async (params: {
  classSessionId?: string; // Optional classSessionId parameter
  inviteCode?: string; // Optional inviteCode parameter
}) => {
  // Determine the endpoint based on the provided parameter
  let endpoint: string;

  if (params.classSessionId) {
    endpoint = `/current-exercise/${params.classSessionId}/`;
  } else if (params.inviteCode) {
    endpoint = `/current-exercise/invite-code/${params.inviteCode}/`;
  } else {
    throw new Error('Either classSessionId or inviteCode must be provided');
  }

  // Make the API call
  const response = await axios.get(endpoint, {
    requiresAuth: true,
  } as CustomAxiosRequestConfig);

  return response.data;
};

export const listExercisesAPI = async (params: {
  studentSessionId: string;
}) => {
  const response = await axios.get(
    `/student-session/${params.studentSessionId}/exercises/`,
    { requiresAuth: true } as CustomAxiosRequestConfig
  );
  return response.data;
};

export const getExerciseDetailAPI = async (params: { exerciseId: string }) => {
  const response = await axios.get(`/exercises/${params.exerciseId}/`, {
    requiresAuth: true,
  } as CustomAxiosRequestConfig);
  return response.data;
};

export const submitExerciseAPI = async (params: {
  exerciseId: string;
  words: string[];
  timer: number;
}) => {
  try {
    // Submit the exercise
    await axios.post(
      `/exercises/${params.exerciseId}/submit/`,
      {
        words: params.words,
        language: /[\u4e00-\u9fa5]/.test(params.words.join('')) ? 'ch' : 'en',
        timer: params.timer,
      },
      { requiresAuth: true } as CustomAxiosRequestConfig
    );

    // Poll for grading result
    let retries = 0;
    const maxRetries = 10; // Polling will stop after 10 attempts
    const intervalMs = Math.floor(Math.random() * (5000 - 2000 + 1)) + 2000;

    while (retries < maxRetries) {
      await new Promise((resolve) => setTimeout(resolve, intervalMs)); // Wait before the next attempt

      try {
        const response = await axios.get(`/exercises/${params.exerciseId}/`, {
          requiresAuth: true,
        } as CustomAxiosRequestConfig);

        if (response.data.score !== null && response.data.matrix !== null) {
          return response.data; // Return the result once grading is available
        }
      } catch (error) {
        console.error('Error fetching exercise details:', error);
        break;
      }

      retries++;
    }

    console.warn('Max polling attempts reached. Score not available yet.');
    throw new Error(
      'Max polling attempts reached. The exercise is still being graded. Please check back later.'
    );
  } catch (error) {
    console.error('Error submitting exercise:', error);
    throw error;
  }
};

export const getMachineDataWordsAPI = async (params: {
  modelName?: string;
  temperature?: number;
  promptName?: string;
  promptTask?: string;
  exerciseId: string; // Add exerciseId as a required parameter
}) => {
  const queryParams: { [key: string]: any } = {};

  if (params.modelName) queryParams.model_name = params.modelName;
  if (params.temperature !== undefined)
    queryParams.temperature = params.temperature;
  if (params.promptName) queryParams.prompt_name = params.promptName;
  if (params.promptTask) queryParams.prompt_task = params.promptTask;

  // Add exerciseId to query params
  queryParams.exercise_id = params.exerciseId;

  // Add selectedLanguage to query params
  queryParams.language = getSelectedLanguage();

  const response = await axios.get('/machine-data/words/', {
    params: queryParams,
    requiresAuth: true,
  } as CustomAxiosRequestConfig);

  return response.data.words;
};

export const getMachineDataOptionsAPI = async () => {
  const queryParams = { language: getSelectedLanguage() };

  const response = await axios.get('/machine-data/options/', {
    params: queryParams,
    requiresAuth: true,
  } as CustomAxiosRequestConfig);
  return response.data;
};

export const generateInviteCodeAPI = async (params: { exerciseId: string }) => {
  const response = await axios.post(
    `/exercise/${params.exerciseId}/generate-invite-code/`,
    {},
    { requiresAuth: true } as CustomAxiosRequestConfig
  );
  return response.data;
};

export const joinTeamExerciseAPI = async (params: {
  inviteCode: string;
  classSessionId: string;
}) => {
  const response = await axios.post(
    '/exercise/join-team/',
    {
      exercise_invite_code: params.inviteCode,
      class_session_id: params.classSessionId, // Include the class session ID
    },
    { requiresAuth: true } as CustomAxiosRequestConfig
  );
  return response.data;
};

export const getTeamMembersAPI = async (params: { exerciseId: string }) => {
  const response = await axios.get(
    `/exercise/${params.exerciseId}/team-members/`,
    {
      requiresAuth: true,
    } as CustomAxiosRequestConfig
  );
  return response.data;
};

export const validateWordAPI = async (params: { word: string }) => {
  try {
    const response = await axios.post(
      '/validate-word/',
      {
        word: params.word,
        language: /[\u4e00-\u9fa5]/.test(params.word) ? 'ch' : 'en',
      },
      {
        requiresAuth: true,
      } as CustomAxiosRequestConfig
    );

    return response.data;
  } catch (error) {
    console.error('Error validating word:', error);
    throw error;
  }
};

export const getSurveyQuestionsAPI = async () => {
  try {
    const response = await axios.get('/survey/', {
      requiresAuth: true,
    } as CustomAxiosRequestConfig);
    return response.data;
  } catch (error) {
    console.error('Error fetching survey questions:', error);
    throw error;
  }
};

export const submitSurveyResponseAPI = async (params: {
  gender: string;
  race_ethnicity: string;
  age: string;
  english_comfort: string;
  education: string;
  major: string;
  consent: boolean;
}) => {
  try {
    const response = await axios.post(
      '/survey/',
      {
        ...params,
        language: getSelectedLanguage(), // Include language in the payload
      },
      {
        requiresAuth: true,
      } as CustomAxiosRequestConfig
    );
    return response.data;
  } catch (error) {
    console.error('Error submitting survey response:', error);
    throw error;
  }
};

export const checkSurveyCompletionAPI = async () => {
  try {
    const response = await axios.get('/survey/completion-check/', {
      requiresAuth: true,
    } as CustomAxiosRequestConfig);
    return response.data; // Returns an object like { has_survey: true/false }
  } catch (error) {
    console.error('Error checking survey completion:', error);
    throw error;
  }
};

// Fetch feedback questions
export const getFeedbackQuestionsAPI = async () => {
  try {
    const response = await axios.get('/feedback/', {
      requiresAuth: true,
    } as CustomAxiosRequestConfig);
    return response.data;
  } catch (error) {
    console.error('Error fetching feedback questions:', error);
    throw error;
  }
};

// Submit feedback response
export const submitFeedbackResponseAPI = async (params: {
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
  try {
    const response = await axios.post(
      '/feedback/',
      {
        ...params,
        language: getSelectedLanguage(), // Include language in the payload
      },
      {
        requiresAuth: true,
      } as CustomAxiosRequestConfig
    );
    return response.data;
  } catch (error) {
    console.error('Error submitting feedback response:', error);
    throw error;
  }
};

export const getScoresAPI = async ({
  global = false,
  classSessionId,
}: {
  global?: boolean;
  classSessionId: string;
}) => {
  try {
    const response = await axios.get(`/scores/${classSessionId}/`, {
      params: {
        global: global.toString(),
      },
      requiresAuth: true,
    } as CustomAxiosRequestConfig);
    return response.data;
  } catch (error) {
    console.error('Error fetching classmate scores:', error);
    throw error;
  }
};

export const getTopIndividualScoresAPI = async () => {
  const response = await axios.get('/top-individual-scores/');
  return response.data;
};

export const getUserScoresAPI = async ({
  classSessionId,
}: {
  classSessionId: string;
}) => {
  try {
    const response = await axios.get(`/user-scores/${classSessionId}/`, {
      requiresAuth: true,
    } as CustomAxiosRequestConfig);
    return response.data;
  } catch (error) {
    console.error('Error fetching user scores:', error);
    throw error;
  }
};
