import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../../components/common/Toast';
import { AuthService } from '../../services/authServices';
import AuthFrame, { PhoneInput } from '../../components/auth/AuthFrame';
import { ActionButton } from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { TextLink } from '../../components/ui/Page';

/**
 * Create Account Screen - Step 1 of 3
 * 
 * Collects email and phone number for initial verification
 */
const CreateAccount = () => {
  const navigate = useNavigate();
  const toast = useToast();

  const [formData, setFormData] = useState({
    email: '',
    localPhone: '',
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
    
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }
    
    if (!formData.localPhone.trim()) {
      newErrors.localPhone = 'Phone number is required';
    } else if (formData.localPhone.length < 10) {
      newErrors.localPhone = 'Enter a valid 10-digit number';
    }
    
    return newErrors;
  };

  const handleContinue = async () => {
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsLoading(true);
    try {
      // Check if user has incomplete registration
      const status = await AuthService.checkRegistrationStatus(formData.email, fullPhone);
      
      if (status.exists && !status.canContinue) {
        // Complete registration exists
        toast.error('An account with this email or phone number already exists. Please sign in.');
        setTimeout(() => navigate('/auth/signin'), 2000);
        return;
      }

      if (status.canContinue && status.isIncomplete) {
        // Incomplete registration - ask if they want to continue
        const shouldContinue = window.confirm(
          'You have an incomplete registration. Would you like to continue where you left off?'
        );
        
        if (shouldContinue) {
          // Route to appropriate step
          if (status.currentStep === 'email-verification') {
            navigate('/auth/verify-contact', {
              state: { 
                email: status.email, 
                phoneNumber: status.phoneNumber 
              }
            });
          } else if (status.isEmailVerified) {
            navigate('/auth/kyc-verify', {
              state: { 
                email: status.email, 
                phoneNumber: status.phoneNumber,
                userId: status.userId,
              }
            });
          }
          return;
        }
      }

      // No existing registration - proceed normally
      navigate('/auth/verify-contact', {
        state: { 
          email: formData.email, 
          phoneNumber: fullPhone 
        }
      });
    } catch (error) {
      toast.error(error.message || 'An error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const ready = !Object.keys(validate()).length;

  return (
    <AuthFrame
      title="Create account" subtitle="Step 1 of 4: How do we reach you?" step={1} steps={4} onBack={() => navigate('/welcome')}
      onSubmit={(e) => { e.preventDefault(); handleContinue(); }}
      footer={
        <>
          <ActionButton type="submit" busy={isLoading} ready={ready}>{isLoading ? 'Checking' : 'Continue'}</ActionButton>
          <p className="mt-4 text-center text-ink-soft">Already have an account? <TextLink to="/auth/signin">Sign in</TextLink></p>
        </>
      }
    >
      <Input label="Email address" type="email" name="email" autoComplete="email" placeholder="Enter your email address" value={formData.email} onChange={handleChange} error={errors.email} valid={/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(formData.email)} hint="We will send a code to this address." disabled={isLoading} />
      <PhoneInput name="localPhone" value={formData.localPhone} onChange={handleChange} error={errors.localPhone} valid={formData.localPhone.length === 10} disabled={isLoading} />
    </AuthFrame>
  );
};

export default CreateAccount;
