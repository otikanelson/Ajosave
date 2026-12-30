import React from 'react';
import { useNavigate } from 'react-router-dom';
import art from '../assets/images/art-intro.svg';
import Button from '../components/ui/Button';

/** The first screen of the introduction in the mobile app */
const Onboarding = () => {
  const navigate = useNavigate();
  return (
    <div className="app-shell font-brand min-h-dvh flex flex-col items-center justify-center gap-6 bg-white px-6 py-10 text-center">
      <img src={art} alt="" width="366" height="300" className="w-full max-w-[380px] h-auto" />
      <div>
        <h1 className="text-[30px] md:text-4xl leading-tight font-bold text-primary-600">Saving Together,<br />Growing Together</h1>
        <p className="mt-3 text-[15px] italic text-ink">Inspired by Ajo. Designed for you.</p>
      </div>
      <Button size="lg" block className="mt-8 max-w-md" onClick={() => navigate('/welcome')}>Get Started</Button>
    </div>
  );
};

export default Onboarding;
