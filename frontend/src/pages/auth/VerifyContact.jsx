import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { useToast } from '../../components/common/Toast';
import { AuthService } from '../../services/authServices';
import AuthFrame, { CodeBoxes } from '../../components/auth/AuthFrame';
import { ActionButton } from '../../components/ui/Button';
import { TextLink } from '../../components/ui/Page';
import { Notice } from '../../components/ui/States';

/**
 * Verify Contact Screen - Step 2 of 3
 * 
 * Sends OTP to email and verifies it before proceeding to identity verification
 */
const VerifyContact = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  
  const { email, phoneNumber } = location.state || {};

  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [timer, setTimer] = useState(30);
  const [canResend, setCanResend] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [userId, setUserId] = useState('');
  const inputRefs = useRef([]);

  // Redirect if no email/phone
  useEffect(() => {
    if (!email || !phoneNumber) {
      navigate('/auth/signup', { replace: true });
    }
  }, [email, phoneNumber, navigate]);

  // Send initial OTP on mount
  useEffect(() => {
    if (email && phoneNumber) {
      sendInitialOtp();
    }
  }, [email, phoneNumber]);

  // Timer countdown
  useEffect(() => {
    if (timer > 0) {
      const interval = setInterval(() => setTimer(prev => prev - 1), 1000);
      return () => clearInterval(interval);
    } else {
      setCanResend(true);
    }
  }, [timer]);

  const sendInitialOtp = async () => {
    setIsSending(true);
    try {
      const response = await AuthService.sendOtpToEmail(email, phoneNumber);
      setUserId(response.userId);
    } catch (error) {
      toast.error(error.message || 'Failed to send verification code');
      navigate('/auth/signup');
    } finally {
      setIsSending(false);
    }
  };

  const handleOtpChange = (value, index) => {
    if (value && !/^\d+$/.test(value)) return;
    
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (e, index) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleResend = async () => {
    if (!canResend || !userId || isResending) return;
    
    setIsResending(true);
    try {
      const result = await AuthService.sendOtp(userId);
      setTimer(30);
      setCanResend(false);
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
      toast.success(`Verification code sent to ${result.email || email}`);
    } catch (error) {
      toast.error(error.message || 'Failed to resend code');
    } finally {
      setIsResending(false);
    }
  };

  const handleVerify = async () => {
    const otpCode = otp.join('');
    if (otpCode.length !== 6) return;

    if (!userId) {
      toast.error('Session expired. Please start over.');
      navigate('/auth/signup');
      return;
    }

    setIsLoading(true);
    try {
      await AuthService.verifyContactOtp(userId, otpCode);
      
      // Navigate to KYC verification
      navigate('/auth/kyc-verify', {
        state: { 
          email, 
          phoneNumber,
          userId 
        }
      });
    } catch (error) {
      toast.error(error.message || 'Verification failed');
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } finally {
      setIsLoading(false);
    }
  };

  const isOtpComplete = otp.every(d => d !== '');
  const maskedEmail = email ? email.replace(/(.{2})(.*)(@.*)/, '$1***$3') : 'your email';
  
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };


  return (
    <AuthFrame
      title="Verify your email" subtitle={isSending ? 'Step 2 of 4: Sending a code' : `Step 2 of 4: Enter the code sent to ${maskedEmail}`} icon={Mail} step={2} steps={4}
      onBack={() => navigate('/auth/signup')} onSubmit={(e) => { e.preventDefault(); handleVerify(); }}
      footer={<ActionButton type="submit" busy={isLoading} disabled={!isOtpComplete || isSending}>{isLoading ? 'Verifying' : 'Continue'}</ActionButton>}
    >
      <Notice tone="warn"><strong className="font-medium">Check your spam folder.</strong> Our code emails often land in Spam or Promotions.</Notice>
      <CodeBoxes digits={otp} onDigit={handleOtpChange} onKey={handleKeyDown} refs={inputRefs} disabled={isLoading || isSending} />
      <p className="text-center text-ink-soft" role="status">
        {isSending ? 'Sending the code' : isResending ? 'Sending a new code' : canResend ? <TextLink onClick={handleResend}>Send a new code</TextLink> : `You can ask for a new code in ${formatTime(timer)}`}
      </p>
    </AuthFrame>
  );
};

export default VerifyContact;
