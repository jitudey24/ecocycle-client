import type { Metadata } from "next";
import React from "react";
import Link from "next/link";
import { FileText } from "lucide-react";

import Navbar from "@/app/home/Navbar";
import Footer from "@/app/home/Footer";
import { Badge } from "@/app/components/ui/card";

export const metadata: Metadata = {
  title: "Terms and Conditions | EcoCycle",
  description:
    "Terms governing waste pickup requests, collection weighing, fees, and recycling workflows on EcoCycle.",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#ECFDF5] text-[#064E3B]">
      <Navbar />

      <main className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-[#064E3B]/12 bg-white p-7 shadow-sm sm:p-10">
          <Badge>
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Legal</span>
          </Badge>

          <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#064E3B]">
            Terms and Conditions
          </h1>
          <p className="mt-2 text-sm text-[#065F46]/80">
            EcoCycle Smart Waste Collection &amp; Recycling Platform
          </p>

          <div className="mt-8 space-y-6 text-sm leading-relaxed text-[#065F46]/90">
            <section>
              <h2 className="text-base font-bold text-[#064E3B]">
                1. Collection Requests &amp; Eligibility
              </h2>
              <p className="mt-2">
                Pickup requests may only be submitted for active waste
                categories and active service areas listed on the platform.
                Requests are subject to administrator review and operator
                scheduling.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-[#064E3B]">
                2. Weight Verification &amp; Collection Fees
              </h2>
              <p className="mt-2">
                Initial fees shown during request creation are estimates based on
                customer-provided weights. Final collection fees are calculated
                using the actual weights recorded at collection multiplied by
                the category unit price saved with the request.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-[#064E3B]">
                3. Payments &amp; Recycling Completion
              </h2>
              <p className="mt-2">
                Once the final fee is confirmed, payment is completed online via
                Stripe Checkout. After payment verification, operators record
                recyclable and non-recyclable sorting quantities and mark the
                request completed.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-[#064E3B]">
                4. Questions &amp; Support
              </h2>
              <p className="mt-2">
                For billing or service questions, reach our team at{" "}
                <a
                  href="mailto:support@ecocycle.com"
                  className="font-semibold text-[#047857] underline"
                >
                  support@ecocycle.com
                </a>{" "}
                or call +1 (555) 234-8910.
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
