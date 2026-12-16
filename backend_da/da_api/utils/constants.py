# User role constants
ROLE_STUDENT = 'student'
ROLE_INSTRUCTOR = 'instructor'
ROLE_ADMIN = 'admin'

# List of all roles (can be useful for validation or iteration)
USER_ROLES = [
    (ROLE_STUDENT, 'Student'),
    (ROLE_INSTRUCTOR, 'Instructor'),
    (ROLE_ADMIN, 'Admin'),
]

EXERCISE_TYPES = [
    ('individual', 'Individual'),
    ('ai', 'AI'),
    ('coached_ai', 'Coached AI'),
    ('augmented_pair', 'Augmented Pair'),
    ('team', 'Team'),
    ('augmented_team', 'Augmented Team'),
]

EXERCISE_TYPES_WITH_FEEDBACK = EXERCISE_TYPES + [("feedback", "Feedback")]

DEFAULT_EXERCISE_TYPE = None
