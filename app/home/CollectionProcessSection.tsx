"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Check,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Leaf,
  MapPin,
  Recycle,
  Scale,
  ShieldCheck,
  Truck,
  UserCheck,
} from "lucide-react";

import { Badge } from "@/app/components/ui/card";

function SubmitRequestIllustration({ reduced }: { reduced: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="relative flex h-36 w-full items-center justify-center overflow-hidden rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/70 p-4"
    >
      <motion.div
        initial={reduced ? false : { y: 8, opacity: 0.85 }}
        whileInView={{ y: 0, opacity: 1 }}
        viewport={{ once: true }}
        className="w-full max-w-[220px] rounded-xl border border-[#064E3B]/10 bg-white p-3 shadow-sm"
      >
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-[#064E3B]">
            <ClipboardList className="h-3.5 w-3.5 text-[#047857]" />
            Pickup Request
          </span>
          <motion.span
            animate={reduced ? undefined : { scale: [1, 1.12, 1] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
            className="h-2 w-2 rounded-full bg-[#B8E368] ring-2 ring-[#064E3B]/20"
          />
        </div>

        <div className="mt-2.5 flex gap-1.5">
          {["Plastic", "Paper"].map((tag, i) => (
            <motion.span
              key={tag}
              animate={
                reduced
                  ? undefined
                  : {
                      backgroundColor: ["#ECFDF5", "#064E3B", "#ECFDF5"],
                      color: ["#064E3B", "#B8E368", "#064E3B"],
                    }
              }
              transition={{
                duration: 3,
                delay: i * 0.7,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="rounded-md border border-[#064E3B]/15 px-2 py-0.5 text-[10px] font-semibold"
            >
              {tag}
            </motion.span>
          ))}
        </div>

        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#ECFDF5]">
          <motion.div
            animate={reduced ? undefined : { width: ["25%", "100%", "25%"] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
            className="h-full rounded-full bg-[#047857]"
          />
        </div>
      </motion.div>

      <motion.div
        animate={reduced ? undefined : { y: [-3, 3, -3] }}
        transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
        className="absolute right-3 bottom-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#064E3B] text-[#B8E368] shadow-md"
      >
        <Check className="h-3.5 w-3.5 stroke-[2.5]" />
      </motion.div>
    </div>
  );
}

function AdminApprovalIllustration({ reduced }: { reduced: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="relative flex h-36 w-full items-center justify-center overflow-hidden rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/70 p-4"
    >
      <div className="w-full max-w-[225px] space-y-2 rounded-xl border border-[#064E3B]/10 bg-white p-3 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-[#064E3B]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#047857]" />
            Admin Review
          </span>
          <motion.span
            animate={
              reduced
                ? undefined
                : {
                    scale: [0.95, 1.04, 0.95],
                    backgroundColor: ["#ECFDF5", "#B8E368", "#ECFDF5"],
                  }
            }
            transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
            className="rounded-full px-2 py-0.5 text-[9px] font-bold tracking-wide text-[#064E3B] uppercase"
          >
            Approved
          </motion.span>
        </div>

        <motion.div
          animate={reduced ? undefined : { x: [0, 4, 0] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
          className="flex items-center gap-2 rounded-lg border border-[#064E3B]/10 bg-[#ECFDF5]/60 px-2.5 py-2"
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#064E3B] text-[#B8E368]">
            <UserCheck className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="h-2 w-20 rounded-full bg-[#064E3B]/80" />
            <div className="mt-1 h-1.5 w-14 rounded-full bg-[#065F46]/40" />
          </div>
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#047857]" />
        </motion.div>
      </div>
    </div>
  );
}

function OperatorCollectsIllustration({ reduced }: { reduced: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="relative flex h-36 w-full flex-col justify-between overflow-hidden rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/70 p-4"
    >
      <div className="flex items-center justify-between text-[10px] font-semibold text-[#065F46]">
        <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 shadow-2xs ring-1 ring-[#064E3B]/10">
          <MapPin className="h-3 w-3 text-[#047857]" />
          Pickup Zone
        </span>
        <motion.span
          animate={reduced ? undefined : { scale: [1, 1.06, 1] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
          className="inline-flex items-center gap-1 rounded-full bg-[#064E3B] px-2 py-0.5 text-[#B8E368]"
        >
          <Scale className="h-3 w-3" />
          Weighed
        </motion.span>
      </div>

      {/* Road & Moving Collection Truck */}
      <div className="relative mx-auto mt-2 flex h-12 w-full max-w-[240px] items-center">
        <div className="h-0.5 w-full border-t-2 border-dashed border-[#047857]/40" />
        <motion.div
          animate={
            reduced
              ? undefined
              : { left: ["0%", "calc(100% - 2.75rem)", "0%"] }
          }
          transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
          className="absolute left-0 flex h-9 w-11 items-center justify-center rounded-xl bg-[#064E3B] text-[#B8E368] shadow-md"
        >
          <Truck className="h-5 w-5" />
        </motion.div>
      </div>

      <div className="flex items-center justify-between text-[10px] font-medium text-[#065F46]/80">
        <span>Scheduled arrival</span>
        <span className="font-semibold text-[#047857]">Collected</span>
      </div>
    </div>
  );
}

function CustomerPaymentIllustration({ reduced }: { reduced: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="relative flex h-36 w-full items-center justify-center overflow-hidden rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/70 p-4"
    >
      <div className="relative w-full max-w-[260px] rounded-xl border border-[#064E3B]/10 bg-white p-3.5 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#064E3B] text-[#B8E368]">
              <CreditCard className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[10px] font-bold text-[#064E3B]">
                Final Collection Fee
              </p>
              <p className="text-[9px] text-[#065F46]/70">
                Actual weight calculation
              </p>
            </div>
          </div>

          <motion.span
            animate={
              reduced
                ? undefined
                : { scale: [1, 1.08, 1], opacity: [0.85, 1, 0.85] }
            }
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
            className="rounded-full bg-[#B8E368] px-2.5 py-0.5 text-[10px] font-extrabold text-[#064E3B]"
          >
            PAID
          </motion.span>
        </div>

        <div className="mt-3 space-y-1.5">
          <div className="flex items-center justify-between text-[10px] text-[#065F46]/75">
            <span>Verified weight × saved rate</span>
            <span className="font-bold text-[#064E3B]">USD</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#ECFDF5]">
            <motion.div
              animate={reduced ? undefined : { x: ["-100%", "100%"] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: "linear" }}
              className="h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-[#047857] to-transparent"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function SortedAndRecycledIllustration({ reduced }: { reduced: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="relative flex h-36 w-full items-center justify-between gap-3 overflow-hidden rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/70 px-4 py-3"
    >
      {/* Rotating Recycle Hub */}
      <div className="flex shrink-0 flex-col items-center">
        <motion.div
          animate={reduced ? undefined : { rotate: 360 }}
          transition={{ duration: 9, repeat: Infinity, ease: "linear" }}
          className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#064E3B] text-[#B8E368] shadow-md"
        >
          <Recycle className="h-7 w-7" />
        </motion.div>
        <span className="mt-1.5 text-[10px] font-bold text-[#064E3B]">
          Sorted
        </span>
      </div>

      {/* Dual Sorting Bars */}
      <div className="flex-1 space-y-2.5 rounded-xl border border-[#064E3B]/10 bg-white p-3 shadow-sm">
        <div>
          <div className="flex items-center justify-between text-[10px] font-semibold text-[#064E3B]">
            <span className="inline-flex items-center gap-1">
              <Leaf className="h-3 w-3 text-[#047857]" />
              Recyclable
            </span>
            <span className="text-[#047857]">Recovered</span>
          </div>
          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#ECFDF5]">
            <motion.div
              animate={reduced ? undefined : { width: ["45%", "78%", "45%"] }}
              transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
              className="h-full rounded-full bg-[#047857]"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-[10px] font-semibold text-[#065F46]/80">
            <span>Non-recyclable</span>
            <span>Disposed</span>
          </div>
          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#ECFDF5]">
            <motion.div
              animate={reduced ? undefined : { width: ["30%", "22%", "30%"] }}
              transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
              className="h-full rounded-full bg-[#064E3B]/35"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

const processSteps = [
  {
    step: "01",
    role: "Customer",
    title: "Submit a collection request.",
    description:
      "Choose active waste categories, enter estimated weights, select your service area, and pick a convenient time slot.",
    Illustration: SubmitRequestIllustration,
  },
  {
    step: "02",
    role: "Admin",
    title: "Admin approves the request.",
    description:
      "An administrator verifies the submitted request details and assigns an active field operator to handle pickup.",
    Illustration: AdminApprovalIllustration,
  },
  {
    step: "03",
    role: "Operator",
    title: "Operator collects the waste.",
    description:
      "The assigned operator confirms the pickup schedule, collects the materials, and records actual weights per category.",
    Illustration: OperatorCollectsIllustration,
  },
  {
    step: "04",
    role: "Payment",
    title: "Customer pays the collection fee.",
    description:
      "The backend calculates the final fee from actual collected weights and saved category rates for secure online checkout.",
    Illustration: CustomerPaymentIllustration,
  },
  {
    step: "05",
    role: "Recycling",
    title: "Waste is sorted and recycled.",
    description:
      "After payment confirmation, collected waste is separated into recyclable and non-recyclable quantities through completion.",
    Illustration: SortedAndRecycledIllustration,
  },
];

export default function CollectionProcessSection() {
  const prefersReducedMotion = useReducedMotion() ?? false;

  return (
    <section
      aria-labelledby="collection-process-heading"
      className="border-t border-[#064E3B]/10 bg-[#ECFDF5] py-16 text-[#064E3B] sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="mx-auto max-w-2xl text-center"
        >
          <Badge>
            <Recycle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>How EcoCycle Works</span>
          </Badge>

          <h2
            id="collection-process-heading"
            className="mt-3 text-2xl font-bold tracking-tight text-[#064E3B] sm:text-3xl"
          >
            Complete Collection Process
          </h2>

          <p className="mt-2.5 text-sm leading-relaxed text-[#065F46]/85 sm:text-base">
            From scheduling a doorstep pickup to sorting and recycling every
            collected category, follow the five-step EcoCycle workflow.
          </p>
        </motion.div>

        {/* 5 Illustrated Process Cards (3 top + 2 bottom on desktop) */}
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-6">
          {processSteps.map((item, idx) => {
            const { Illustration } = item;
            const colSpanClass =
              idx < 3
                ? "lg:col-span-2"
                : idx === 3
                ? "lg:col-span-3"
                : "md:col-span-2 lg:col-span-3";

            return (
              <motion.article
                key={item.step}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.45,
                  delay: prefersReducedMotion ? 0 : idx * 0.08,
                  ease: "easeOut",
                }}
                whileHover={prefersReducedMotion ? undefined : { y: -4 }}
                className={`flex flex-col rounded-2xl border border-[#064E3B]/12 bg-white p-5 shadow-sm shadow-[#064E3B]/5 transition-shadow duration-300 hover:border-[#047857]/30 hover:shadow-lg hover:shadow-[#064E3B]/10 sm:p-6 ${colSpanClass}`}
              >
                <div className="mb-4 flex items-center justify-between gap-2">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#064E3B] text-xs font-bold text-[#B8E368]">
                    {item.step}
                  </span>
                  <span className="rounded-full bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-semibold text-[#047857] ring-1 ring-[#047857]/20">
                    {item.role}
                  </span>
                </div>

                <Illustration reduced={prefersReducedMotion} />

                <h3 className="mt-4 text-base font-bold tracking-tight text-[#064E3B] sm:text-lg">
                  {item.title}
                </h3>

                <p className="mt-1.5 text-sm leading-relaxed text-[#065F46]/85">
                  {item.description}
                </p>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
