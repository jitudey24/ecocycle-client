import type { Metadata } from "next";
import { AuthLayout } from "@/app/components/auth/AuthLayout";
import { SignInForm } from "@/app/components/auth/SignInForm";

export const metadata: Metadata = {
  title: "Sign In | EcoCycle",
  description:
    "Sign in to your EcoCycle account to manage smart waste pickups and recycling.",
};

export default function SignInPage() {
  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to schedule pickups, track collections, and manage your EcoCycle account."
      panelBadge="EcoCycle Member Portal"
      panelHeading="Every sorted bin moves your city closer to zero waste."
      panelDescription="Access your pickup calendar, collection status, and verified recycling summary in one place."
      panelPoints={[
        "Schedule and manage doorstep waste pickups",
        "Track real-time collection status updates",
        "Role-verified access for customers, operators, and admins",
      ]}
    >
      <SignInForm />
    </AuthLayout>
  );
}
