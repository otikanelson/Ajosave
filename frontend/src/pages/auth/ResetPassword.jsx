import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { useToast } from '../../components/common/Toast';
import authService from '../../services/authServices';
import AuthFrame, { CodeBoxes, PasswordInput } from '../../components/auth/AuthFrame';
import { ActionButton } from '../../components/ui/Button';
import { TextLink } from '../../components/ui/Page';

/**
 * Reset Password Screen - Step 2
 * User enters OTP and new password
 */
const ResetPassword = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  // Get data passed from ForgotPassword screen
  const { userId, email, phoneNumber } = location.state || {};

  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [errors, setErrors] = useState({});
  const inputRefs = useRef([]);

  useEffect(() => {
    // Redirect if no userId
    if (!userId) {
      navigate('/auth/forgot-password', { replace: true });
    }
  }, [userId, navigate]);

  useEffect(() => {
    if (timer > 0) {
      const interval = setInterval(() => setTimer(prev => prev - 1), 1000);
      return () => clearInterval(interval);
    } else {
      setCanResend(true);
    }
  }, [timer]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  const handleOtpChange = (value, index) => {
    if (value && !/^\d$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    if (value && index < 5) inputRefs.current[index + 1]?.focus();
    setErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors.otp;
      return newErrors;
    });
  };

  const handleKeyDown = (e, index) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      setOtp(pasted.split(''));
      inputRefs.current[5]?.focus();
    }
  };

  const handleResend = async () => {
    if (!canResend || isResending || !userId) return;

    setIsResending(true);
    try {
      await authService.forgotPassword(phoneNumber, email);
      setOtp(['', '', '', '', '', '']);
      setTimer(60);
      setCanResend(false);
      inputRefs.current[0]?.focus();
      toast.success('New verification code sent!');
    } catch (error) {
      toast.error('Failed to resend code. Please try again.');
    } finally {
      setIsResending(false);
    }
  };

  const validate = () => {
    const newErrors = {};

    if (otp.join('').length !== 6) {
      newErrors.otp = 'Please enter the 6-digit code';
    }

    if (!newPassword) {
      newErrors.newPassword = 'Password is required';
    } else if (newPassword.length < 8) {
      newErrors.newPassword = 'Password must be at least 8 characters';
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])/.test(newPassword)) {
      newErrors.newPassword = 'Add a capital, a small letter, a number and a symbol like ! or @';
    }

    if (newPassword !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    try {
      setIsLoading(true);
      await authService.resetPassword(userId, otp.join(''), newPassword);

      toast.success('Password reset successfully!');
      
      // Redirect to signin with success message
      navigate('/auth/signin', {
        state: { resetSuccess: true },
      });
    } catch (error) {
      toast.error(error.message || 'Invalid or expired code. Please try again.');
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } finally {
      setIsLoading(false);
    }
  };

  const maskedEmail = email
    ? email.replace(/(.{2})(.*)(@.*)/, '$1***$3')
    : 'your email';

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const isOtpComplete = otp.every(d => d !== '');

  const change = (set, field) => (e) => {
    set(e.target.value);
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  return (
    <AuthFrame
      title="Set a new password" subtitle={`Enter the code we sent to ${maskedEmail}.`} icon={KeyRound} onBack={() => navigate('/auth/forgot-password')} onSubmit={handleSubmit}
      footer={<ActionButton type="submit" busy={isLoading} disabled={!isOtpComplete} ready={!!newPassword && newPassword === confirmPassword}>{isLoading ? 'Changing password' : 'Change password'}</ActionButton>}
    >
      <CodeBoxes digits={otp} onDigit={handleOtpChange} onKey={handleKeyDown} onPaste={handlePaste} refs={inputRefs} disabled={isLoading} error={errors.otp} />
      <p className="text-center text-ink-soft" role="status">
        {errors.otp ? <span className="text-bad">{errors.otp}</span> : isResending ? 'Sending a new code' : canResend ? <TextLink onClick={handleResend}>Send a new code</TextLink> : `You can ask for a new code in ${formatTime(timer)}`}
      </p>
      <PasswordInput label="New password" hint="8 characters or more, with a capital, a small letter, a number and a symbol" autoComplete="new-password" placeholder="Create a strong password" value={newPassword} onChange={change(setNewPassword, 'newPassword')} error={errors.newPassword} disabled={isLoading} />
      <PasswordInput label="Confirm password" autoComplete="new-password" placeholder="Type it again" value={confirmPassword} onChange={change(setConfirmPassword, 'confirmPassword')} error={errors.confirmPassword} disabled={isLoading} />
    </AuthFrame>
  );
};

export default ResetPassword;
