/**
 * Sign in
 * Phone OTP sign-in. Registers this browser's ticket key right after.
 */
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { LoginCard, useAuth } from '@fairseat/ui';

export function LoginPage() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const next = params.get('next') ?? '/';
  if (user) return <Navigate to={next} replace />;
  return (
    <div className="px-4 py-14">
      <LoginCard
        title="Sign in to FairSeat"
        subtitle="Use your mobile number — no passwords. Your tickets will be secured to this device."
        demoHint={<>Demo: any 10-digit number starting 6–9 creates a fan account. The OTP is shown on screen.</>}
        onDone={() => navigate(next, { replace: true })}
      />
    </div>
  );
}
