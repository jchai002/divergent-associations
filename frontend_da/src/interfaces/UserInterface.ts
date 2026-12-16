interface Session {
    student_session: {
      id: string;
      created_at: string;
    };
    class_session: {
      id: string;
      instructor_name: string;
      invite_code: string;
    };
}

export interface User {
    email: string; // Common for both roles
    firstName: string;
    lastName: string;
    role: string; // Either "student" or "instructor"
    sessions?: Session[]; // Specific to students
    studentSessionLimit?: string; // Specific to instructors
    is_trial_instructor?: boolean;
    is_trial_student?: boolean;
}
