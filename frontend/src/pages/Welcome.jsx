import React from 'react';
import { ActionButton } from '../components/ui/Button';
import { TextLink } from '../components/ui/Page';

/** The brand in a blue circle, then the two ways in. The same screen as in the mobile app. */
const Welcome = () => (
  <div className="app-shell font-brand min-h-dvh flex flex-col bg-white overflow-hidden">
    <div className="relative h-[52dvh] flex items-center justify-center">
      {/* Two circles, one a little lower, cut off by the top of the page */}
      <span className="absolute left-1/2 -translate-x-1/2 -bottom-[7dvh] w-[max(148vw,64dvh)] md:w-[120vw] aspect-square rounded-full bg-primary-100" aria-hidden="true" />
      <span className="absolute left-1/2 -translate-x-1/2 bottom-0 w-[max(148vw,64dvh)] md:w-[120vw] aspect-square rounded-full bg-primary-600 bg-[linear-gradient(to_top,transparent_36dvh,#82A9FF_52dvh)]" aria-hidden="true" />
      <h1 className="relative text-[38px] md:text-5xl font-semibold text-white">AjoSave</h1>
    </div>
    <div className="mt-auto md:my-auto md:pt-[7dvh] mx-auto w-full max-w-lg px-6 pb-8 space-y-3.5 text-center">
      <ActionButton to="/auth/signin">Sign in</ActionButton>
      <ActionButton to="/auth/signup" pale>Sign up</ActionButton>
      <p className="pt-2"><TextLink to="/how-it-works">See how it works</TextLink></p>
    </div>
  </div>
);

export default Welcome;
