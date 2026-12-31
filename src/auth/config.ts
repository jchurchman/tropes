import type { FormMessages } from "../form/config";
import type { StandardSchemaV1 } from "../schema/standard-schema";

export type AuthMode = "sign-in" | "sign-up" | "reset" | "new-password";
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

export interface Provider {
  /** Passed to onProvider, e.g. "github". */
  id: string;
  /** The provider's name, e.g. "GitHub". The button reads "Continue with GitHub". */
  label: string;
}

export interface AuthLabels {
  email: string;
  username: string;
  password: string;
  newPassword: string;
  confirmPassword: string;
  rememberMe: string;
  submit: string;
  submitting: string;
  forgotPassword: string;
  signUp: string;
  signIn: string;
  /** Before each provider's name: "Continue with GitHub". */
  continueWith: string;
  /** Between the provider buttons and the form. */
  or: string;
  /** Names the list of links under the form. */
  links: string;
}

export interface AuthMessages extends FormMessages {
  mismatch: string;
}

export interface AuthConfig {
  /**
   * - "sign-in": identifier, password, optional remember me
   * - "sign-up": identifier, new password, confirm
   * - "reset": identifier only (asks for a reset link)
   * - "new-password": new password and confirm (the page a reset link opens)
   */
  mode: AuthMode;
  /** What the user identifies with. Default "email". */
  identifier?: Identifier;
  /** New-password rules (sign-up and new-password). minLength defaults to 8. Not checked on sign-in. */
  password?: { minLength?: number };
  /** Show a confirm-password field on sign-up and new-password. Default true. */
  confirmPassword?: boolean;
  /** Show a "remember me" checkbox on sign-in. Default false. */
  rememberMe?: boolean;
  /** Links under the form, shown only in modes where they make sense. */
  links?: { forgotPassword?: string; signUp?: string; signIn?: string };
  /** Third-party sign-in buttons, shown above the form on sign-in and sign-up. */
  providers?: Provider[];
  /** Called with a provider's id when its button is pressed. Start your OAuth flow here. */
  onProvider?: (id: string) => void | Promise<void>;
  /** What the fields start with. Those the mode doesn't show are ignored. Passwords can't be prefilled. */
  initialValues?: Omit<AuthValues, "password" | "confirmPassword">;
  labels?: Partial<AuthLabels>;
  messages?: Partial<AuthMessages>;
  /** Extra validation over all values, after the built-in rules pass. Any Standard Schema. */
  schema?: StandardSchemaV1;
  /** Called with valid values. Return a SubmitResult to show errors; throwing shows a generic message. */
  onSubmit: (values: AuthValues) => void | SubmitResult | Promise<void | SubmitResult>;
}

/** What `onSubmit` gets in a mode. A mode or option only known at runtime makes its values optional. */
export type AuthValuesOf<Mode extends AuthMode, Id extends Identifier, Confirm extends boolean, Remember extends boolean> = AuthMode extends Mode
  ? AuthValues
  : Mode extends AuthMode
    ? Resolve<
        (Mode extends "new-password" ? {} : Identifier extends Id ? Pick<AuthValues, Identifier> : Record<Id, string>) &
          (Mode extends "reset" ? {} : { password: string }) &
          (Mode extends "sign-up" | "new-password" ? When<Confirm, { confirmPassword: string }> : {}) &
          (Mode extends "sign-in" ? When<Remember, { rememberMe: boolean }> : {})
      >
    : never;

type When<Shown extends boolean, Values> = boolean extends Shown ? Partial<Values> : Shown extends true ? Values : {};
type Resolve<T> = { [K in keyof T]: T[K] };

/** An auth config whose `onSubmit` gets exactly the values its mode and options ask for. */
export function defineAuth<
  const Mode extends AuthMode,
  const Id extends Identifier = "email",
  const Confirm extends boolean = true,
  const Remember extends boolean = false,
>(
  config: Omit<AuthConfig, "mode" | "identifier" | "confirmPassword" | "rememberMe" | "onSubmit"> & {
    mode: Mode;
    identifier?: Id;
    confirmPassword?: Confirm;
    rememberMe?: Remember;
    onSubmit: (values: AuthValuesOf<Mode, Id, Confirm, Remember>) => ReturnType<AuthConfig["onSubmit"]>;
  },
): AuthConfig {
  return config as unknown as AuthConfig;
}

const submitLabels: Record<AuthMode, string> = {
  "sign-in": "Sign in",
  "sign-up": "Create account",
  reset: "Send reset link",
  "new-password": "Set new password",
};

export function resolveLabels(config: AuthConfig): AuthLabels {
  return {
    email: "Email",
    username: "Username",
    password: "Password",
    newPassword: "New password",
    confirmPassword: "Confirm password",
    rememberMe: "Remember me",
    submit: submitLabels[config.mode],
    submitting: "Please wait…",
    forgotPassword: "Forgot password?",
    signUp: "Create an account",
    signIn: config.mode === "sign-up" ? "Already have an account? Sign in" : "Back to sign in",
    continueWith: "Continue with",
    or: "or",
    links: "More options",
    ...config.labels,
  };
}
