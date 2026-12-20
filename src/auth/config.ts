import type { StandardSchemaV1 } from "../schema/standard-schema";

export type AuthMode = "sign-in" | "sign-up" | "reset";
export type Identifier = "email" | "username";
export type FieldName = Identifier | "password" | "confirmPassword" | "rememberMe";

export interface AuthValues {
  email?: string;
  username?: string;
  password?: string;
  confirmPassword?: string;
  rememberMe?: boolean;
}

export interface SubmitResult {
  error?: string;
  fieldErrors?: Partial<Record<FieldName, string>>;
}

export interface AuthLabels {
  email: string;
  username: string;
  password: string;
  confirmPassword: string;
  rememberMe: string;
  submit: string;
  submitting: string;
  forgotPassword: string;
  signUp: string;
  signIn: string;
}

export interface AuthMessages {
  required: (label: string) => string;
  invalidEmail: string;
  tooShort: (label: string, minLength: number) => string;
  mismatch: string;
  submitFailed: string;
}

export interface AuthConfig {
  mode: AuthMode;
  /** What the user identifies with. Default "email". */
  identifier?: Identifier;
  /** Password rules. minLength defaults to 8 in sign-up mode and is not checked on sign-in. */
  password?: { minLength?: number };
  /** Show a confirm-password field. Sign-up only. Default true. */
  confirmPassword?: boolean;
  /** Show a "remember me" checkbox. Sign-in only. Default false. */
  rememberMe?: boolean;
  /** Links rendered under the form. Each is omitted unless given. */
  links?: { forgotPassword?: string; signUp?: string; signIn?: string };
  labels?: Partial<AuthLabels>;
  messages?: Partial<AuthMessages>;
  /** Extra validation over all values, run after the built-in rules pass. Any Standard Schema. */
  schema?: StandardSchemaV1;
  /**
   * Called with valid values. Return (or resolve) a SubmitResult to show errors; throwing shows
   * the generic submitFailed message.
   */
  onSubmit: (values: AuthValues) => void | SubmitResult | Promise<void | SubmitResult>;
}

export function defineAuth(config: AuthConfig): AuthConfig {
  return config;
}

const submitLabels: Record<AuthMode, string> = {
  "sign-in": "Sign in",
  "sign-up": "Create account",
  reset: "Send reset link",
};

export function resolveLabels(config: AuthConfig): AuthLabels {
  return {
    email: "Email",
    username: "Username",
    password: "Password",
    confirmPassword: "Confirm password",
    rememberMe: "Remember me",
    submit: submitLabels[config.mode],
    submitting: "Please wait…",
    forgotPassword: "Forgot password?",
    signUp: "Create an account",
    signIn: "Already have an account? Sign in",
    ...config.labels,
  };
}

export function resolveMessages(config: AuthConfig): AuthMessages {
  return {
    required: (label) => `${label} is required.`,
    invalidEmail: "Enter a valid email address.",
    tooShort: (label, min) => `${label} must be at least ${min} characters.`,
    mismatch: "Passwords do not match.",
    submitFailed: "Something went wrong. Please try again.",
    ...config.messages,
  };
}
