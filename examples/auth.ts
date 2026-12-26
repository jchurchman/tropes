import { defineAuth, defineAuthElement, type AuthValues, type TropeAuthElement } from "../src/auth";

defineAuthElement();

const log = document.querySelector("#log")!;
const write = (line: string) => (log.textContent = `${line}\n${log.textContent}`);
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const redact = ({ password, confirmPassword, ...rest }: AuthValues) => ({
  ...rest,
  ...(password !== undefined && { password: "•••" }),
  ...(confirmPassword !== undefined && { confirmPassword: "•••" }),
});

document.querySelector<TropeAuthElement>("#sign-in")!.config = defineAuth({
  mode: "sign-in",
  rememberMe: true,
  links: { forgotPassword: "#reset", signUp: "#sign-up" },
  providers: [
    { id: "github", label: "GitHub" },
    { id: "google", label: "Google" },
  ],
  onProvider: (id) => {
    write(`sign-in provider → ${id}`);
  },
  onSubmit: async (values) => {
    write(`sign-in onSubmit ${JSON.stringify(redact(values))}`);
    await wait(600);
    if (values.email === "fail@example.com") throw new Error("network down");
  },
});

document.querySelector<TropeAuthElement>("#sign-up")!.config = defineAuth({
  mode: "sign-up",
  password: { minLength: 12 },
  links: { signIn: "#sign-in" },
  onSubmit: async (values) => {
    write(`sign-up onSubmit ${JSON.stringify(redact(values))}`);
    await wait(600);
    if (values.email === "taken@example.com") {
      return { fieldErrors: { email: "An account with this email already exists." } };
    }
  },
});

document.querySelector<TropeAuthElement>("#reset")!.config = defineAuth({
  mode: "reset",
  initialValues: { email: "ana@example.com" },
  links: { signIn: "#sign-in" },
  onSubmit: async (values) => {
    write(`reset onSubmit ${JSON.stringify(values)}`);
    await wait(600);
  },
});

document.querySelector<TropeAuthElement>("#new-password")!.config = defineAuth({
  mode: "new-password",
  password: { minLength: 12 },
  links: { signIn: "#sign-in" },
  onSubmit: async (values) => {
    write(`new-password onSubmit ${JSON.stringify(redact(values))}`);
    await wait(600);
  },
});

for (const type of ["trope-auth:success", "trope-auth:error"]) {
  document.addEventListener(type, (e) => write(`${(e.target as HTMLElement).id} → ${type}`));
}
