import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/common/Toast';
import OtpVerification from '../../components/auth/OtpVerification';
import AuthFrame, { PasswordInput } from '../../components/auth/AuthFrame';
import { ActionButton } from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { TextLink } from '../../components/ui/Page';
import { parseContact } from '../../utils/rotation';

const RETURNING = 'ajosave.returning';
const seenBefore = () => { try { return localStorage.getItem(RETURNING) === '1'; } catch { return false; } };

/** Sign in with a phone number or an email, then the emailed code. */
const SignIn = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, completeOtpLogin } = useAuth();
  const toast = useToast();

  const [who, setWho] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [otpState, setOtpState] = useState(null);
  const [returning] = useState(seenBefore);
  const contact = parseContact(who);

  // Show success message if coming from password reset
  useEffect(() => {
    if (location.state?.resetSuccess) {
      toast.success('Password reset successfully! Please sign in with your new password.');
    }
  }, [location.state, toast]);

  const enter = (user) => {
    try { localStorage.setItem(RETURNING, '1'); } catch { /* private window: the greeting just stays "Hello!" */ }
    navigate(user?.role === 'admin' || user?.role === 'moderator' ? '/admin/dashboard' : '/dashboard', { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({
      who: contact ? undefined : 'Enter your phone number or email address',
      password: password ? undefined : 'Enter your password',
    });
    if (!contact || !password) return;

    try {
      setIsLoading(true);
      const result = await login({ ...contact, password });
      if (result?.requiresOtp) {
        setOtpState({ userId: result.userId, phoneNumber: result.phoneNumber, email: result.email });
      } else {
        enter(result?.user);
      }
    } catch (error) {
      toast.error(error.message || 'That phone, email or password is not right.');
      setPassword('');
    } finally {
      setIsLoading(false);
    }
  };

  if (otpState) {
    return (
      <AuthFrame title="Enter your code" subtitle={`We sent 6 digits to ${otpState.email?.replace(/(.{2})(.*)(@.*)/, '$1***$3') || 'your email'}.`} icon={Mail} onBack={() => setOtpState(null)}>
        <OtpVerification
          userId={otpState.userId} phoneNumber={otpState.phoneNumber} email={otpState.email} framed
          onSuccess={({ user, token }) => { completeOtpLogin(user, token); enter(user); }}
          onBack={() => setOtpState(null)}
        />
      </AuthFrame>
    );
  }

  return (
    <AuthFrame
      title={returning ? 'Welcome back' : 'Hello!'} subtitle={returning ? 'Sign in to see your groups and your turn.' : 'Welcome to AjoSave'}
      onBack={() => navigate('/welcome')} onSubmit={handleSubmit}
      footer={
        <>
          <ActionButton type="submit" busy={isLoading} ready={!!contact && !!password}>{isLoading ? 'Signing in' : 'Sign in'}</ActionButton>
          <p className="mt-4 text-center text-ink-soft">New to AjoSave? <TextLink to="/auth/signup">Create an account</TextLink></p>
        </>
      }
    >
      <Input
        label="Phone number or email" name="who" type="text" autoComplete="username" autoCapitalize="none" placeholder="Enter your phone number" value={who} error={errors.who} valid={!!contact}
        onChange={(e) => { setWho(e.target.value); setErrors((p) => ({ ...p, who: undefined })); }} disabled={isLoading}
      />
      <div>
        <PasswordInput
          label="Password" name="password" autoComplete="current-password" placeholder="Enter password" value={password} error={errors.password}
          onChange={(e) => { setPassword(e.target.value); setErrors((p) => ({ ...p, password: undefined })); }} disabled={isLoading}
        />
        <p className="mt-3 ml-3.5"><TextLink to="/auth/forgot-password">Forgot password?</TextLink></p>
      </div>
    </AuthFrame>
  );
};

export default SignIn;
