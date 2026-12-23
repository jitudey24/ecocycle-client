"use client";

import React, { useState } from "react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
} from "framer-motion";
import {
  CheckCircle2,
  ChevronDown,
  Cpu,
  HelpCircle,
  Leaf,
  Package,
  Recycle,
  Wine,
  XCircle,
  type LucideIcon,
} from "lucide-react";

import { Badge } from "@/app/components/ui/card";

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

interface SortingGuideItem {
  id: string;
  label: string;
  icon: LucideIcon;
  summary: string;
  prepareTips: string[];
  avoidItems: string[];
}

const sortingGuides: SortingGuideItem[] = [
  {
    id: "plastics",
    label: "Plastics",
    icon: Package,
    summary:
      "Clean bottles, containers, and rigid packaging can be sorted and recovered efficiently.",
    prepareTips: [
      "Empty and lightly rinse beverage bottles and food tubs",
      "Flatten jugs or containers to save pickup storage space",
      "Keep caps secured or grouped with clean rigid plastics",
    ],
    avoidItems: [
      "Unrinsed containers with leftover food or grease",
      "Chemical, paint, or hazardous fluid containers",
    ],
  },
  {
    id: "paper",
    label: "Paper & Cardboard",
    icon: Leaf,
    summary:
      "Dry paper products stay recyclable when kept separate from moisture and kitchen waste.",
    prepareTips: [
      "Flatten delivery boxes and bundle clean cartons together",
      "Stack newspapers, office paper, and clean notebooks dry",
      "Remove plastic shipping tape or foam inserts where possible",
    ],
    avoidItems: [
      "Oil-soaked pizza boxes or wet food-stained paper",
      "Used tissues, napkins, or laminated wax paper",
    ],
  },
  {
    id: "metals-glass",
    label: "Glass & Metals",
    icon: Wine,
    summary:
      "Aluminum cans, tin containers, and intact glass jars hold high recovery potential.",
    prepareTips: [
      "Rinse aluminum beverage cans and food tins before bagging",
      "Pack intact glass bottles safely to prevent breakage",
      "Keep scrap metal pieces bundled and safe to handle",
    ],
    avoidItems: [
      "Pressurized aerosol cans that are not empty",
      "Loose broken glass shards without protective wrapping",
    ],
  },
  {
    id: "electronics",
    label: "E-Waste",
    icon: Cpu,
    summary:
      "Small electronics, chargers, and accessories need dedicated sorting away from general trash.",
    prepareTips: [
      "Group unused cables, adapters, keyboards, and small devices",
      "Wipe personal data from phones or storage devices beforehand",
      "Store damaged batteries separately from standard waste bags",
    ],
    avoidItems: [
      "Mixing electronics into wet organic or general waste bags",
      "Crushed or punctured lithium batteries",
    ],
  },
];

interface FaqItem {
  question: string;
  answer: string;
}

const faqItems: FaqItem[] = [
  {
    question: "How is the final collection fee calculated?",
    answer:
      "When you submit a pickup request, EcoCycle saves the current per-kilogram price of each selected category. After collection, your assigned operator records the actual weight for each category, and the final USD fee is calculated using Actual Weight multiplied by the saved price per kg.",
  },
  {
    question: "When do I pay for my waste collection?",
    answer:
      "Payment takes place only after your waste has been collected and the final fee is confirmed. Once your request status becomes Awaiting Payment, you can pay securely online through Stripe Checkout.",
  },
  {
    question: "What happens after my payment is verified?",
    answer:
      "After verified payment, your assigned operator records recyclable and non-recyclable weights for each collected category, optionally links an active recycling center, and marks the collection as Completed.",
  },
  {
    question: "Can I include multiple waste categories in one pickup?",
    answer:
      "Yes. You can select multiple active waste categories in a single request, enter estimated weights for each, and track itemized subtotals and sorting details in your request timeline.",
  },
];

export default function InteractiveGuideSection() {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [activeGuideId, setActiveGuideId] = useState<string>(
    sortingGuides[0].id
  );
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const activeGuide =
    sortingGuides.find((item) => item.id === activeGuideId) ?? sortingGuides[0];

  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-labelledby="interactive-guide-heading"
        className="border-t border-[#064E3B]/10 bg-white py-16 text-[#064E3B] sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.55, ease: EASE_OUT }}
            className="mx-auto max-w-2xl text-center"
          >
            <Badge>
              <motion.span
                animate={prefersReducedMotion ? undefined : { rotate: 360 }}
                transition={{ duration: 14, repeat: Infinity, ease: "linear" }}
                className="inline-flex"
              >
                <Recycle className="h-3.5 w-3.5" aria-hidden="true" />
              </motion.span>
              <span>Interactive Preparation &amp; Help</span>
            </Badge>

            <h2
              id="interactive-guide-heading"
              className="mt-3 text-2xl font-bold tracking-tight text-[#064E3B] sm:text-3xl"
            >
              Sorting Guide &amp; Common Questions
            </h2>

            <p className="mt-2.5 text-sm leading-relaxed text-[#065F46]/85 sm:text-base">
              Switch between material types to see how to prepare items for
              pickup, or expand any question about how EcoCycle works.
            </p>
          </motion.div>

          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Left: Interactive Material Preparation Switcher */}
            <motion.div
              initial={
                prefersReducedMotion ? false : { opacity: 0, x: -24, y: 12 }
              }
              whileInView={{ opacity: 1, x: 0, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.55, ease: EASE_OUT }}
              className="rounded-3xl border border-[#064E3B]/12 bg-[#ECFDF5]/55 p-6 shadow-sm shadow-[#064E3B]/5 lg:col-span-7"
            >
              <h3 className="text-base font-bold text-[#064E3B]">
                Material Preparation Checker
              </h3>

              {/* Animated Pill Tabs */}
              <div
                role="tablist"
                aria-label="Waste material sorting guides"
                className="mt-4 flex flex-wrap gap-2"
              >
                {sortingGuides.map((guide) => {
                  const Icon = guide.icon;
                  const isActive = guide.id === activeGuide.id;

                  return (
                    <motion.button
                      key={guide.id}
                      role="tab"
                      type="button"
                      aria-selected={isActive}
                      onClick={() => setActiveGuideId(guide.id)}
                      whileHover={
                        prefersReducedMotion
                          ? undefined
                          : { y: -2, scale: 1.03 }
                      }
                      whileTap={
                        prefersReducedMotion ? undefined : { scale: 0.96 }
                      }
                      className={`relative inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                        isActive
                          ? "text-white"
                          : "border border-[#064E3B]/15 bg-white text-[#064E3B] hover:bg-[#ECFDF5]"
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="sorting-guide-pill"
                          transition={{
                            type: "spring",
                            stiffness: 380,
                            damping: 30,
                          }}
                          className="absolute inset-0 rounded-xl bg-[#064E3B]"
                        />
                      )}
                      <Icon
                        className={`relative z-10 h-3.5 w-3.5 ${
                          isActive ? "text-[#B8E368]" : "text-[#047857]"
                        }`}
                        aria-hidden="true"
                      />
                      <span className="relative z-10">{guide.label}</span>
                    </motion.button>
                  );
                })}
              </div>

              {/* Animated Panel Content */}
              <div className="mt-5">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeGuide.id}
                    initial={
                      prefersReducedMotion
                        ? false
                        : { opacity: 0, y: 14, scale: 0.98 }
                    }
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={
                      prefersReducedMotion
                        ? undefined
                        : { opacity: 0, y: -10, scale: 0.98 }
                    }
                    transition={{ duration: 0.28, ease: EASE_OUT }}
                    className="rounded-2xl border border-[#064E3B]/10 bg-white p-5 shadow-xs"
                  >
                    <p className="text-sm leading-relaxed text-[#065F46]">
                      {activeGuide.summary}
                    </p>

                    <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <motion.div
                        whileHover={
                          prefersReducedMotion ? undefined : { y: -3 }
                        }
                        transition={{
                          type: "spring",
                          stiffness: 320,
                          damping: 24,
                        }}
                        className="rounded-xl border border-[#047857]/20 bg-[#ECFDF5]/60 p-4"
                      >
                        <p className="text-xs font-bold tracking-wider text-[#047857] uppercase">
                          Prepare Like This
                        </p>
                        <ul className="mt-2.5 space-y-2">
                          {activeGuide.prepareTips.map((tip, tipIdx) => (
                            <motion.li
                              key={tip}
                              initial={
                                prefersReducedMotion
                                  ? false
                                  : { opacity: 0, x: -8 }
                              }
                              animate={{ opacity: 1, x: 0 }}
                              transition={{
                                duration: 0.25,
                                delay: 0.06 + tipIdx * 0.05,
                                ease: EASE_OUT,
                              }}
                              className="flex items-start gap-2 text-xs leading-relaxed text-[#064E3B]"
                            >
                              <CheckCircle2
                                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#047857]"
                                aria-hidden="true"
                              />
                              <span>{tip}</span>
                            </motion.li>
                          ))}
                        </ul>
                      </motion.div>

                      <motion.div
                        whileHover={
                          prefersReducedMotion ? undefined : { y: -3 }
                        }
                        transition={{
                          type: "spring",
                          stiffness: 320,
                          damping: 24,
                        }}
                        className="rounded-xl border border-amber-200 bg-amber-50/60 p-4"
                      >
                        <p className="text-xs font-bold tracking-wider text-amber-800 uppercase">
                          Keep Out of Bag
                        </p>
                        <ul className="mt-2.5 space-y-2">
                          {activeGuide.avoidItems.map((item, itemIdx) => (
                            <motion.li
                              key={item}
                              initial={
                                prefersReducedMotion
                                  ? false
                                  : { opacity: 0, x: -8 }
                              }
                              animate={{ opacity: 1, x: 0 }}
                              transition={{
                                duration: 0.25,
                                delay: 0.06 + itemIdx * 0.05,
                                ease: EASE_OUT,
                              }}
                              className="flex items-start gap-2 text-xs leading-relaxed text-amber-950"
                            >
                              <XCircle
                                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700"
                                aria-hidden="true"
                              />
                              <span>{item}</span>
                            </motion.li>
                          ))}
                        </ul>
                      </motion.div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </motion.div>

            {/* Right: Interactive FAQ Accordion */}
            <motion.div
              initial={
                prefersReducedMotion ? false : { opacity: 0, x: 24, y: 12 }
              }
              whileInView={{ opacity: 1, x: 0, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.55, delay: 0.1, ease: EASE_OUT }}
              className="rounded-3xl border border-[#064E3B]/12 bg-white p-6 shadow-sm shadow-[#064E3B]/5 lg:col-span-5"
            >
              <div className="flex items-center gap-2">
                <motion.span
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : { scale: [1, 1.12, 1] }
                  }
                  transition={{
                    duration: 2.8,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  className="inline-flex"
                >
                  <HelpCircle
                    className="h-5 w-5 text-[#047857]"
                    aria-hidden="true"
                  />
                </motion.span>
                <h3 className="text-base font-bold text-[#064E3B]">
                  Frequently Asked Questions
                </h3>
              </div>

              <div className="mt-4 space-y-2.5">
                {faqItems.map((faq, idx) => {
                  const isOpen = openFaqIndex === idx;
                  return (
                    <motion.div
                      key={faq.question}
                      initial={
                        prefersReducedMotion ? false : { opacity: 0, y: 12 }
                      }
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.1 }}
                      transition={{
                        duration: 0.35,
                        delay: 0.08 + idx * 0.06,
                        ease: EASE_OUT,
                      }}
                      whileHover={
                        prefersReducedMotion || isOpen ? undefined : { x: 2 }
                      }
                      className={`overflow-hidden rounded-2xl border transition-colors ${
                        isOpen
                          ? "border-[#047857]/35 bg-[#ECFDF5]/60"
                          : "border-[#064E3B]/12 bg-[#ECFDF5]/25 hover:bg-[#ECFDF5]/45"
                      }`}
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-sm font-semibold text-[#064E3B]"
                      >
                        <span>{faq.question}</span>
                        <motion.span
                          animate={{ rotate: isOpen ? 180 : 0 }}
                          transition={{
                            type: "spring",
                            stiffness: 320,
                            damping: 22,
                          }}
                          className="shrink-0 text-[#047857]"
                        >
                          <ChevronDown className="h-4 w-4" aria-hidden="true" />
                        </motion.span>
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={
                              prefersReducedMotion
                                ? false
                                : { height: 0, opacity: 0 }
                            }
                            animate={{ height: "auto", opacity: 1 }}
                            exit={
                              prefersReducedMotion
                                ? undefined
                                : { height: 0, opacity: 0 }
                            }
                            transition={{ duration: 0.26, ease: EASE_OUT }}
                            className="overflow-hidden"
                          >
                            <p className="border-t border-[#064E3B]/10 px-4 py-3 text-xs leading-relaxed text-[#065F46]/90 sm:text-sm">
                              {faq.answer}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
