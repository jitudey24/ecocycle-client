"use client";

import React from "react";
import { MotionConfig, motion, useReducedMotion, type Variants } from "framer-motion";
import {
  CalendarCheck2,
  CircleDollarSign,
  ClipboardList,
  Leaf,
  Recycle,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

import { Badge } from "@/app/components/ui/card";

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const iconBadgeVariants: Variants = {
  rest: { scale: 1, rotate: 0 },
  hover: {
    scale: 1.1,
    rotate: -6,
    transition: { type: "spring", stiffness: 360, damping: 18 },
  },
};

const pillBadgeVariants: Variants = {
  rest: { scale: 1, y: 0 },
  hover: {
    scale: 1.05,
    y: -1,
    transition: { type: "spring", stiffness: 360, damping: 20 },
  },
};

interface BenefitItem {
  title: string;
  description: string;
  icon: LucideIcon;
  accentLabel: string;
}

const benefits: BenefitItem[] = [
  {
    title: "Easy Waste Collection",
    description:
      "Request waste pickup easily without visiting a collection center.",
    icon: CalendarCheck2,
    accentLabel: "Doorstep Pickup",
  },
  {
    title: "Transparent Pricing",
    description:
      "View category-wise collection rates and understand collection costs.",
    icon: CircleDollarSign,
    accentLabel: "Clear Rates",
  },
  {
    title: "Track Your Requests",
    description:
      "Follow waste collection requests through different stages.",
    icon: ClipboardList,
    accentLabel: "Live Timeline",
  },
  {
    title: "Responsible Recycling",
    description: "Support proper waste sorting and recycling.",
    icon: Recycle,
    accentLabel: "Sorted Recovery",
  },
  {
    title: "Secure Online Payment",
    description:
      "Pay verified collection fees through online payment.",
    icon: ShieldCheck,
    accentLabel: "Verified Fees",
  },
  {
    title: "Eco-Friendly Environment",
    description:
      "Encourage responsible waste management and contribute to a cleaner environment.",
    icon: Leaf,
    accentLabel: "Cleaner Habits",
  },
];

export default function WhyChooseUsSection() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-labelledby="why-choose-us-heading"
        className="border-t border-[#064E3B]/10 bg-white py-16 text-[#064E3B] sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Section Header */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.55, ease: EASE_OUT }}
            className="mx-auto max-w-2xl text-center"
          >
            <Badge>
              <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Why Choose Us</span>
            </Badge>

            <h2
              id="why-choose-us-heading"
              className="mt-3 text-2xl font-bold tracking-tight text-[#064E3B] sm:text-3xl"
            >
              Why Choose EcoCycle?
            </h2>

            <p className="mt-2.5 text-sm leading-relaxed text-[#065F46]/85 sm:text-base">
              A structured waste collection and recycling platform built for clear
              scheduling, fair pricing, and responsible material handling.
            </p>
          </motion.div>

          {/* 6 Benefit Cards */}
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {benefits.map((benefit, index) => {
              const Icon = benefit.icon;

              return (
                <motion.div
                  key={benefit.title}
                  initial={{ opacity: 0, y: 26, scale: 0.97 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.12 }}
                  transition={{
                    duration: 0.5,
                    delay: (index % 3) * 0.08,
                    ease: EASE_OUT,
                  }}
                  className="flex h-full"
                >
                  <motion.article
                    initial="rest"
                    animate="rest"
                    whileHover={shouldReduceMotion ? undefined : "hover"}
                    variants={{
                      rest: { y: 0 },
                      hover: {
                        y: -6,
                        transition: {
                          type: "spring",
                          stiffness: 320,
                          damping: 22,
                        },
                      },
                    }}
                    className="group flex h-full w-full flex-col rounded-2xl border border-[#064E3B]/10 bg-[#ECFDF5]/70 p-6 shadow-sm shadow-[#064E3B]/5 transition-colors duration-300 hover:border-[#047857]/30 hover:bg-[#ECFDF5] hover:shadow-lg hover:shadow-[#064E3B]/10"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <motion.span
                        variants={iconBadgeVariants}
                        className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#064E3B] text-[#B8E368] shadow-xs"
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </motion.span>

                      <motion.span
                        variants={pillBadgeVariants}
                        className="rounded-full bg-[#B8E368]/35 px-2.5 py-1 text-[11px] font-semibold text-[#064E3B] transition-colors group-hover:bg-[#B8E368]/60"
                      >
                        {benefit.accentLabel}
                      </motion.span>
                    </div>

                    <h3 className="mt-5 text-lg font-bold tracking-tight text-[#064E3B]">
                      {benefit.title}
                    </h3>

                    <p className="mt-2 text-sm leading-relaxed text-[#065F46]/85">
                      {benefit.description}
                    </p>
                  </motion.article>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
