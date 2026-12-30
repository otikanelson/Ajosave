import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Construction, IdCard } from 'lucide-react';
import AuthFrame from '../../components/auth/AuthFrame';
import { ActionButton } from '../../components/ui/Button';
import Input from '../../components/ui/Input';

/**
 * PROTOTYPE. Shows how the BVN and NIN step would look, the same as in the
 * mobile app (components/KycDemo.tsx).
 *
 * The numbers are made up and cannot be edited. Nothing is sent and nothing is
 * saved. There is no box for a real number, so nobody can enter theirs by
 * mistake. To make it real, connect a licensed identity provider on the backend.
 *
 * The date of birth is real: the account needs it.
 */
const SAMPLES = [
  { label: 'BVN (Bank Verification Number)', number: '000 0000 0000' },
  { label: 'NIN (National Identification Number)', number: '000 0000 0001' },
];

const isAdult = (iso) => {
  const born = new Date(iso);
  if (Number.isNaN(born.getTime()) || born.getFullYear() < 1900) return false;
  return new Date(born.getFullYear() + 18, born.getMonth(), born.getDate()) <= new Date();
};

const KYCVerify = () => {
  const navigate = useNavigate();
  const { email, phoneNumber, userId } = useLocation().state || {};
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [error, setError] = useState(null);

  // Redirect if no required data
  useEffect(() => {
    if (!email || !phoneNumber || !userId) navigate('/auth/signup', { replace: true });
  }, [email, phoneNumber, userId, navigate]);

  const ready = isAdult(dateOfBirth);
  const handleContinue = (e) => {
    e.preventDefault();
    if (!dateOfBirth) { setError('Enter your date of birth'); return; }
    if (!ready) { setError('You need to be 18 or older to use AjoSave'); return; }
    navigate('/auth/complete-profile', { state: { email, phoneNumber, userId, dateOfBirth } });
  };

  return (
    <AuthFrame
      title="Complete KYC" subtitle="Step 3 of 4: Your date of birth, and a demo" step={3} steps={4} icon={IdCard}
      onBack={() => navigate(-1)} onSubmit={handleContinue} footer={<ActionButton type="submit" ready={ready}>Continue</ActionButton>}
    >
      <Input label="Date of birth" type="date" name="dateOfBirth" autoComplete="bday" value={dateOfBirth} error={error} hint="You need to be 18 or older." plain onChange={(e) => { setDateOfBirth(e.target.value); setError(null); }} />

      <section className="rounded-[14px] border border-due bg-white overflow-hidden">
        <div className="h-3 bg-[repeating-linear-gradient(135deg,#F5B941_0_12px,#17191C_12px_24px)]" aria-hidden="true" />
        <div className="p-4">
          <p className="inline-flex items-center gap-1.5 rounded-md bg-due px-2.5 py-1 text-[13px] font-medium text-white"><Construction className="w-[15px] h-[15px]" aria-hidden="true" />Prototype</p>
          <h2 className="mt-2 text-base font-semibold text-ink">This does not check anything</h2>
          <p className="mt-1 text-ink-soft">It uses made-up numbers, sends nothing and saves nothing. We never ask for your real BVN or NIN here.</p>
        </div>
      </section>

      {SAMPLES.map(({ label, number }) => (
        <div key={label}>
          <p className="ml-3.5 mb-1 text-[13px] font-medium text-ink-soft">{label}</p>
          <p className="flex items-center justify-between h-12 px-3.5 rounded-[10px] border border-dashed border-line-strong bg-white">
            <span className="tracking-[0.1em]">{number}</span>
            <span className="rounded-md border border-due px-1.5 text-xs font-medium text-due">Sample</span>
          </p>
        </div>
      ))}
    </AuthFrame>
  );
};

export default KYCVerify;
