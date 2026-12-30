import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { useToast } from '../../components/common/Toast';
import authService from '../../services/authServices';
import AuthFrame, { PhoneInput } from '../../components/auth/AuthFrame';
import { ActionButton } from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { TextLink } from '../../components/ui/Page';

/**
 * Forgot Password Screen - Step 1
 * User enters phone number and email to receive OTP
 */
const ForgotPassword = () => {
  const navigate = useNavigate();
  const toast = useToast();

  const [formData, setFormData] = useState({
    localPhone: '',
    email: '',
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  const fullPhone = formData.localPhone ? `+234${formData.localPhone}` : '';

  const handleChange = (e) => {
    const { name, value } = e.target;
    let processed = value;

    if (name === 'localPhone') {
      processed = value.replace(/\D/g, '').slice(0, 10);
    }

    setFormData(prev => ({ ...prev, [name]: processed }));
    setErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[name];
      return newErrors;
    });
  };

  const validate = () => {
    const newErrors = {};
    
    if (!formData.localPhone.trim()) {
      newErrors.localPhone = 'Phone number is required';
    } else if (formData.localPhone.length < 10) {
      newErrors.localPhone = 'Enter a valid 10-digit number';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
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
      const response = await authService.forgotPassword(fullPhone, formData.email.trim());

      // Navigate to reset password screen with userId and email
      navigate('/auth/reset-password', {
        state: {
          userId: response.data?.userId || response.userId || '',
          email: response.data?.email || response.email || formData.email,
          phoneNumber: response.data?.phoneNumber || response.phoneNumber || fullPhone,
          method: response.data?.method || response.method || 'email',
        },
      });
    } catch (error) {
      toast.error(error.message || 'Failed to send verification code. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthFrame
      title="Reset your password" subtitle="We will email a code to the address on your account." icon={KeyRound} onBack={() => navigate('/auth/signin')} onSubmit={handleSubmit}
      footer={
        <>
          <ActionButton type="submit" busy={isLoading} ready={!Object.keys(validate()).length}>{isLoading ? 'Sending' : 'Email me a code'}</ActionButton>
          <p className="mt-4 text-center text-ink-soft">Remember your password? <TextLink to="/auth/signin">Sign in</TextLink></p>
        </>
      }
    >
      <PhoneInput name="localPhone" value={formData.localPhone} onChange={handleChange} error={errors.localPhone} valid={formData.localPhone.length === 10} disabled={isLoading} />
      <Input label="Email address" type="email" name="email" autoComplete="email" placeholder="Enter your email address" value={formData.email} onChange={handleChange} error={errors.email} valid={/\S+@\S+\.\S+/.test(formData.email)} disabled={isLoading} />
    </AuthFrame>
  );
};

export default ForgotPassword;
