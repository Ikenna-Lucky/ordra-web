import { EntryFrame } from "@/components/onboarding/entry-frame";
import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata = {
  title: "Forgot password",
  description: "Get a link to choose a new Ordra password.",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <EntryFrame kind="password">
      <ForgotPasswordForm />
    </EntryFrame>
  );
}
