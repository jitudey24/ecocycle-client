import React from "react";
import Link from "next/link";
import Navbar from "@/app/home/Navbar";
import { AuthSessionGate } from "./AuthSessionGate";
import { CheckCircleIcon, LeafIcon } from "./AuthIcons";

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  panelBadge: string;
  panelHeading: string;
  panelDescription: string;
  panelPoints: string[];
  children: React.ReactNode;
}

/**
 * Shared responsive split-screen layout for EcoCycle authentication pages.
 */
export function AuthLayout({
  title,
  subtitle,
  panelBadge,
  panelHeading,
  panelDescription,
  panelPoints,
  children,
}: AuthLayoutProps) {
  return (
    <div className="min-h-screen bg-[#ECFDF5] text-[#064E3B]">
      <Navbar />

      <main className="mx-auto flex min-h-[calc(100vh-4.5rem)] max-w-7xl items-center justify-center px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="animate-hero-fade-up grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-3xl border border-[#064E3B]/10 bg-white shadow-xl shadow-[#064E3B]/10 lg:grid-cols-12">
          {/* Left Side: Auth Form */}
          <div className="flex flex-col justify-center p-6 sm:p-10 lg:col-span-7 lg:p-12">
            <div className="mb-7">
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#047857] ring-1 ring-[#047857]/20 transition-colors hover:bg-[#064E3B] hover:text-white"
              >
                <LeafIcon className="h-3.5 w-3.5" />
                <span>EcoCycle Smart Waste</span>
              </Link>

              <h1 className="mt-4 text-2xl font-bold tracking-tight text-[#064E3B] sm:text-3xl">
                {title}
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-[#065F46]/80">
                {subtitle}
              </p>
            </div>

            {/* Sends already-authenticated visitors to their role dashboard
                instead of leaving them on Login/Register. */}
            <AuthSessionGate>{children}</AuthSessionGate>
          </div>

          {/* Right Side: Eco-Themed Visual Panel */}
          <aside
            style={{ backgroundImage: "url('/hero-banner-bg.jpg')" }}
            className="relative hidden flex-col justify-between overflow-hidden bg-[#064E3B] bg-cover bg-center p-10 text-white lg:col-span-5 lg:flex"
          >
            {/* Dark Emerald Gradient Overlay */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-br from-[#064E3B]/95 via-[#065F46]/90 to-[#047857]/80"
            />

            <div className="relative z-10">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-medium tracking-wide text-[#ECFDF5] backdrop-blur-xs">
                <span className="h-2 w-2 rounded-full bg-[#B8E368]" />
                {panelBadge}
              </span>

              <h2 className="mt-6 font-serif text-3xl leading-tight font-semibold text-white">
                {panelHeading}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#ECFDF5]/80">
                {panelDescription}
              </p>
            </div>

            <div className="relative z-10 space-y-3 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm">
              {panelPoints.map((point) => (
                <div key={point} className="flex items-start gap-2.5 text-sm">
                  <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#B8E368]" />
                  <span className="text-[#ECFDF5]/95">{point}</span>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
