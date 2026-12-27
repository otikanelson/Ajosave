import React from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';

const SessionTimeoutWarning = ({
  show,
  timeLeft,
  onExtend,
  onDismiss
}) => (
  <Modal
    open={show}
    title="Are you still there?"
    onClose={onDismiss}
    footer={
      <>
        <Button variant="secondary" onClick={onDismiss}>Dismiss</Button>
        <Button onClick={onExtend}>Stay logged in</Button>
      </>
    }
  >
    <p className="text-ink-soft">
      To keep your account safe, you’ll be logged out in <strong className="text-ink">{timeLeft}</strong>.
    </p>
  </Modal>
);

export default SessionTimeoutWarning;
