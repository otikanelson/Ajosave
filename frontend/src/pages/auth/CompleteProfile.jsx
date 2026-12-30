import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/common/Toast';
import OtpVerification from '../../components/auth/OtpVerification';
import AuthFrame, { PasswordInput } from '../../components/auth/AuthFrame';
import { ActionButton } from '../../components/ui/Button';
import Input from '../../components/ui/Input';

/**
 * Complete Profile Screen - Final Step
 * 
 * Collects name and password, then submits complete registration
 */
const CompleteProfile = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { signup, completeOtpLogin } = useAuth();
  const toast = useToast();
  
  const { email, phoneNumber, userId, dateOfBirth } = location.state || {};

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    password: '',
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [otpState, setOtpState] = useState(null);

  // Redirect if no required data
  useEffect(() => {
    if (!email || !phoneNumber || !userId || !dateOfBirth) {
      navigate('/auth/signup', { replace: true });
    }
  }, [email, phoneNumber, userId, dateOfBirth, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[name];
      return newErrors;
    });
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.firstName.trim()) {
      newErrors.firstName = 'First name is required';
    } else if (formData.firstName.trim().length < 2) {
      newErrors.firstName = 'First name must be at least 2 characters';
    }
    if (!formData.lastName.trim()) {
      newErrors.lastName = 'Last name is required';
    } else if (formData.lastName.trim().length < 2) {
      newErrors.lastName = 'Last name must be at least 2 characters';
    }
    if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])/.test(formData.password)) {
      newErrors.password = 'Add a capital, a small letter, a number and a symbol like ! or @';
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
      const result = await signup({
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email,
        phoneNumber,
        password: formData.password,
        dateOfBirth,
      });

      if (result?.requiresOtp) {
        setOtpState({
          userId: result.userId,
          email: result.email,
          phoneNumber: result.phoneNumber,
        });
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (error) {
      toast.error(error.message || 'Failed to create account');
      if (error.errors) {
        const fieldErrors = {};
        error.errors.forEach(err => {
          fieldErrors[err.field] = err.message;
        });
        setErrors(fieldErrors);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpSuccess = ({ user, token }) => {
    completeOtpLogin(user, token);
    navigate('/dashboard', { replace: true });
  };

  if (otpState) {
    return (
      <AuthFrame title="Enter your code" subtitle={`We sent 6 digits to ${otpState.email}.`} icon={Mail} onBack={() => setOtpState(null)}>
        <OtpVerification userId={otpState.userId} phoneNumber={otpState.phoneNumber} email={otpState.email} framed onSuccess={handleOtpSuccess} onBack={() => setOtpState(null)} />
      </AuthFrame>
    );
  }

  const problems = validate();

  return (
    <AuthFrame
      title="Almost there" subtitle="Step 4 of 4: Use your real name. Your group will see it." step={4} steps={4} onBack={() => navigate(-1)} onSubmit={handleSubmit}
      footer={<ActionButton type="submit" busy={isLoading} ready={!Object.keys(problems).length}>{isLoading ? 'Creating account' : 'Create account'}</ActionButton>}
    >
      <Input label="First name" name="firstName" autoComplete="given-name" placeholder="Your name" value={formData.firstName} onChange={handleChange} error={errors.firstName} valid={!problems.firstName} disabled={isLoading} />
      <Input label="Last name" name="lastName" autoComplete="family-name" placeholder="Your surname" value={formData.lastName} onChange={handleChange} error={errors.lastName} valid={!problems.lastName} disabled={isLoading} />
      <PasswordInput label="Password" name="password" autoComplete="new-password" placeholder="Create a strong password" value={formData.password} onChange={handleChange} error={errors.password} hint="8 characters or more, with a capital, a small letter, a number and a symbol" disabled={isLoading} />
    </AuthFrame>
  );
};

export default CompleteProfile;
