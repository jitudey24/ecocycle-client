import type { Metadata } from "next";
import React from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";

import Navbar from "@/app/home/Navbar";
import Footer from "@/app/home/Footer";
import { Badge } from "@/app/components/ui/card";

export const metadata: Metadata = {
  title: "Privacy Policy | EcoCycle",
  description:
    "How EcoCycle collects, uses, and protects your account, pickup request, and payment information.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#ECFDF5] text-[#064E3B]">
      <Navbar />

      <main className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-[#064E3B]/12 bg-white p-7 shadow-sm sm:p-10">
          <Badge>
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Legal</span>
          </Badge>

          <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#064E3B]">
            Privacy Policy
          </h1>
          <p className="mt-2 text-sm text-[#065F46]/80">
            EcoCycle Smart Waste Collection &amp; Recycling Platform
          </p>

          <div className="mt-8 space-y-6 text-sm leading-relaxed text-[#065F46]/90">
            <section>
              <h2 className="text-base font-bold text-[#064E3B]">
                1. Information We Collect
              </h2>
              <p className="mt-2">
                When you register or submit a pickup request on EcoCycle, we
                collect your name, email address, phone number, pickup address,
                service area, selected waste categories, and collection
                scheduling details.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-[#064E3B]">
                2. How We Use Your Information
              </h2>
              <p className="mt-2">
                Your details are used strictly to schedule and fulfill waste
                collections, assign operators, calculate verified weight-based
                fees, process online payments securely, and maintain accurate
                recycling records.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-[#064E3B]">
                3. Payments &amp; Data Protection
              </h2>
              <p className="mt-2">
                Online collection fee payments are processed through Stripe
                Checkout. EcoCycle does not store sensitive payment card
                numbers on platform servers and restricts request access by user
                role.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-[#064E3B]">
                4. Contact Regarding Privacy
              </h2>
              <p className="mt-2">
                If you have questions about your account data or this policy,
                contact us at{" "}
                <a
                  href="mailto:support@ecocycle.com"
                  className="font-semibold text-[#047857] underline"
                >
                  support@ecocycle.com
                </a>
                .
              </p>
            </section>
          </div>

          <div className="mt-8 border-t border-[#064E3B]/10 pt-6">
            <Link
              href="/"
              className="text-sm font-semibold text-[#047857] hover:text-[#064E3B]"
            >
              &larr; Back to Home
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
