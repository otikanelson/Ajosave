// Nigerian phone numbers reach us as +2348012345678, 2348012345678 or 08012345678.
// We store the +234 form and look accounts up by every form, because older
// accounts may have been saved in any of them.

const localDigits = (value) => {
  const digits = String(value || '').replace(/\D/g, '');
  if (digits.startsWith('234')) return digits.slice(3);
  if (digits.startsWith('0')) return digits.slice(1);
  return digits;
};

const toE164 = (value) => `+234${localDigits(value)}`;

const phoneVariants = (value) => {
  const local = localDigits(value);
  return [`+234${local}`, `234${local}`, `0${local}`];
};

module.exports = { toE164, phoneVariants };
