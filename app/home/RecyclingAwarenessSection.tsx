"use client";

import React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  Leaf,
  PackageCheck,
  Recycle,
  Trees,
  type LucideIcon,
} from "lucide-react";

import { Badge } from "@/app/components/ui/card";

interface AwarenessTip {
  icon: LucideIcon;
  tag: string;
  title: string;
  description: string;
}

const awarenessTips: AwarenessTip[] = [
  {
    icon: Recycle,
    tag: "Source Sorting",
    title: "Keep Recyclables Clean & Dry",
    description:
      "Rinsing bottles and keeping paper separate from food waste prevents contamination and improves material recovery.",
  },
  {
    icon: PackageCheck,
    tag: "Waste Reduction",
    title: "Cut Down Single-Use Clutter",
    description:
      "Flattening cardboard boxes and grouping clean plastics makes collection faster and reduces unnecessary landfill volume.",
  },
  {
    icon: Cpu,
    tag: "Safe Disposal",
    title: "Isolate Electronics & Metals",
    description:
      "Keep old cables, gadgets, and metal scraps separate from household trash so they can be handled safely.",
  },
  {
    icon: Trees,
    tag: "Local Impact",
    title: "Prevent Mixed Street Dumping",
    description:
      "Using scheduled doorstep pickups helps keep neighborhoods cleaner and reduces unmanaged waste buildup.",
  },
];

const everydayPractices = [
  "Rinse and dry plastic, glass, and metal containers before pickup",
  "Keep paper and cardboard separate from wet or organic waste",
  "Store e-waste separately for safe collection and sorting",
];

export default function RecyclingAwarenessSection() {
  const prefersReducedMotion = useReducedMotion() ?? false;

  return (
    <section
      aria-labelledby="recycling-awareness-heading"
      className="border-t border-[#064E3B]/10 bg-white py-16 text-[#064E3B] sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left: Awareness Narrative & Practical Checklist */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="lg:col-span-5"
          >
            <Badge>
              <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Recycling Awareness</span>
            </Badge>

            <h2
              id="recycling-awareness-heading"
              className="mt-3 text-2xl font-bold tracking-tight text-[#064E3B] sm:text-3xl"
            >
              Small Sorting Habits Make a Lasting Difference
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-[#065F46]/85 sm:text-base">
              Responsible recycling starts before a pickup arrives. Separating
              recyclable materials from general waste protects recoverable
              resources, reduces mixed landfill disposal, and supports cleaner
              communities.
            </p>

            <ul className="mt-6 space-y-3">
              {everydayPractices.map((practice) => (
                <li
                  key={practice}
                  className="flex items-start gap-2.5 text-sm text-[#065F46]"
                >
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]"
                    aria-hidden="true"
                  />
                  <span>{practice}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href="/waste-categories"
                className="inline-flex items-center gap-2 rounded-xl bg-[#064E3B] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#065F46]"
              >
                <span>Explore Waste Categories</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>

              <Link
                href="/about"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#064E3B]/20 bg-white px-5 py-3 text-sm font-semibold text-[#064E3B] transition-colors hover:bg-[#ECFDF5]"
              >
                <span>Our Mission</span>
              </Link>
            </div>
          </motion.div>

          {/* Right: 4 Practical Awareness Cards + Grounded Callout */}
          <div className="space-y-4 lg:col-span-7">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {awarenessTips.map((tip, idx) => {
                const Icon = tip.icon;

                return (
                  <motion.article
                    key={tip.title}
                    initial={
                      prefersReducedMotion ? false : { opacity: 0, y: 18 }
                    }
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{
                      duration: 0.4,
                      delay: prefersReducedMotion ? 0 : idx * 0.08,
                      ease: "easeOut",
                    }}
                    whileHover={prefersReducedMotion ? undefined : { y: -3 }}
                    className="group flex h-full flex-col rounded-2xl border border-[#064E3B]/10 bg-[#ECFDF5]/70 p-5 shadow-sm shadow-[#064E3B]/5 transition-colors duration-200 hover:border-[#047857]/30 hover:bg-[#ECFDF5]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#064E3B] text-[#B8E368] shadow-xs transition-transform duration-200 group-hover:scale-105">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#047857] ring-1 ring-[#047857]/20">
                        {tip.tag}
                      </span>
                    </div>

                    <h3 className="mt-4 text-base font-bold tracking-tight text-[#064E3B]">
                      {tip.title}
                    </h3>

                    <p className="mt-1.5 text-sm leading-relaxed text-[#065F46]/85">
                      {tip.description}
                    </p>
                  </motion.article>
                );
              })}
            </div>

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.45, delay: 0.15, ease: "easeOut" }}
              className="flex flex-col justify-between gap-4 rounded-2xl bg-[#064E3B] p-5 text-white shadow-md shadow-[#064E3B]/15 sm:flex-row sm:items-center sm:px-6"
            >
              <div className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#B8E368]">
                  <Recycle className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-bold text-white">
                    Sort Smarter Before Every Pickup
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-white/80">
                    Check accepted materials in each waste category to prepare
                    your household or business recyclables correctly.
                  </p>
                </div>
              </div>

              <Link
                href="/pricing"
                className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl bg-[#B8E368] px-4 py-2 text-xs font-bold text-[#064E3B] transition-colors hover:bg-[#c6eb7e] sm:self-center"
              >
                <span>View Rates</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
