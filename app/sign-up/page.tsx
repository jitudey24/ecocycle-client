import type { Metadata } from "next";
import { AuthLayout } from "@/app/components/auth/AuthLayout";
import { SignUpForm } from "@/app/components/auth/SignUpForm";

export const metadata: Metadata = {
  title: "Create Account | EcoCycle",
  description:
    "Create your EcoCycle customer account to request smart waste pickups and start recycling.",
};

export default function SignUpPage() {
  return (
    <AuthLayout
      title="Create your EcoCycle account"
      subtitle="Join thousands of households scheduling smart doorstep waste collection and verified recycling."
      panelBadge="Customer Registration"
      panelHeading="Start sorting smarter and earning greener neighborhoods."
      panelDescription="Set up your customer profile in seconds to schedule pickups and track recycled waste from your home."
      panelPoints={[
        "Fast doorstep pickup requests anytime",
        "Clear sorting guides for every waste category",
        "Customer accounts only — secured by EcoCycle",
      ]}
    >
      <SignUpForm />
    </AuthLayout>
  );
}
