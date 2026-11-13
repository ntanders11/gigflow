// Rules for choosing a new password on the reset page.
export const MIN_PASSWORD_LENGTH = 8;

// Returns a plain-language problem, or null when the password is fine.
export function passwordProblem(password: string, confirm: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  if (password !== confirm) return "The two passwords don't match.";
  return null;
}
