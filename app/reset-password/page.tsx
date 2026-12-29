import { EntryFrame } from "@/components/onboarding/entry-frame";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata = {
  title: "New password",
  description: "Choose a new Ordra password.",
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return (
    <EntryFrame kind="password">
      <ResetPasswordForm />
    </EntryFrame>
  );
}
