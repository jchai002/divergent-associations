// pages/instructor/login.tsx
import Login from '~/components/common/Login';
import { ROLES } from '~/utils/constants';

const InstructorLogin = () => <Login role={ROLES.INSTRUCTOR} />;
export default InstructorLogin;
