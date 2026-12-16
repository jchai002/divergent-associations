// pages/student/login.tsx
import Login from '~/components/common/Login';
import { ROLES } from '~/utils/constants';

const StudentLogin = () => <Login role={ROLES.STUDENT} />;
export default StudentLogin;
