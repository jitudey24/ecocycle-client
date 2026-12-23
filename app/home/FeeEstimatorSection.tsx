"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Calculator,
  Check,
  Loader2,
  Minus,
  Plus,
  ReceiptText,
  Sparkles,
} from "lucide-react";

import { Badge } from "@/app/components/ui/card";
import {
  fetchActiveCategories,
  type WasteCategory,
} from "@/lib/categories-api";

export default function FeeEstimatorSection() {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [categories, setCategories] = useState<WasteCategory[]>([]);
  const [weights, setWeights] = useState<Record<string, number>>({});
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isCancelled = false;

    fetchActiveCategories()
      .then((data) => {
        if (isCancelled) return;
        const active = data.filter((item) => item.status === "active");
        setCategories(active);

        // Pre-select up to 2 active categories with sensible starting weights
        const initialWeights: Record<string, number> = {};
        active.slice(0, 2).forEach((cat, index) => {
          initialWeights[cat.id] = index === 0 ? 5 : 3;
        });
        setWeights(initialWeights);
      })
      .catch(() => {
        if (!isCancelled) {
          setCategories([]);
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, []);

  const toggleCategory = (categoryId: string) => {
    setWeights((prev) => {
      const next = { ...prev };
      if (next[categoryId] !== undefined) {
        delete next[categoryId];
      } else {
        next[categoryId] = 4;
      }
      return next;
    });
  };

  const updateWeight = (categoryId: string, nextValue: number) => {
    const clamped = Math.max(1, Math.min(50, Math.round(nextValue)));
    setWeights((prev) => ({ ...prev, [categoryId]: clamped }));
  };

  const selectedItems = categories
    .filter((cat) => weights[cat.id] !== undefined)
    .map((cat) => {
      const kg = weights[cat.id] ?? 0;
      const subtotal = Number((kg * cat.pricePerKg).toFixed(2));
      return { category: cat, kg, subtotal };
    });

  const totalWeight = selectedItems.reduce((sum, item) => sum + item.kg, 0);
  const totalEstimate = selectedItems.reduce(
    (sum, item) => sum + item.subtotal,
    0
  );

  return (
    <section
      aria-labelledby="fee-estimator-heading"
      className="border-t border-[#064E3B]/10 bg-[#ECFDF5] py-16 text-[#064E3B] sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="mx-auto max-w-2xl text-center"
        >
          <Badge>
            <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Interactive Estimator</span>
          </Badge>

          <h2
            id="fee-estimator-heading"
            className="mt-3 text-2xl font-bold tracking-tight text-[#064E3B] sm:text-3xl"
          >
            Estimate Your Pickup Fee
          </h2>

          <p className="mt-2.5 text-sm leading-relaxed text-[#065F46]/85 sm:text-base">
            Select active waste categories and adjust estimated weights to
            preview your collection fee using live category rates.
          </p>
        </motion.div>

        <div className="mt-10">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-[#064E3B]/10 bg-white py-14 text-sm text-[#065F46]/80 shadow-sm">
              <Loader2 className="h-7 w-7 animate-spin text-[#047857]" />
              <p className="mt-3 font-medium">Loading live category rates...</p>
            </div>
          ) : categories.length === 0 ? (
            <div className="mx-auto max-w-xl rounded-3xl border border-dashed border-[#064E3B]/20 bg-white p-8 text-center shadow-sm">
              <p className="text-sm font-semibold text-[#064E3B]">
                Live category rates are currently unavailable.
              </p>
              <Link
                href="/pricing"
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#065F46]"
              >
                <span>Open Pricing Page</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Left Controls: Category Picker & Weight Sliders */}
              <div className="rounded-3xl border border-[#064E3B]/12 bg-white p-6 shadow-sm shadow-[#064E3B]/5 lg:col-span-7">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-[#064E3B]">
                    1. Choose Categories &amp; Weights
                  </h3>
                  <span className="rounded-full bg-[#ECFDF5] px-2.5 py-1 text-xs font-semibold text-[#047857]">
                    {selectedItems.length} selected
                  </span>
                </div>

                {/* Category Toggle Chips */}
                <div className="mt-4 flex flex-wrap gap-2">
                  {categories.map((category) => {
                    const isSelected = weights[category.id] !== undefined;
                    return (
                      <motion.button
                        key={category.id}
                        type="button"
                        whileTap={
                          prefersReducedMotion ? undefined : { scale: 0.96 }
                        }
                        onClick={() => toggleCategory(category.id)}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                          isSelected
                            ? "border-[#064E3B] bg-[#064E3B] text-white shadow-xs"
                            : "border-[#064E3B]/15 bg-[#ECFDF5]/60 text-[#064E3B] hover:border-[#047857]/40 hover:bg-[#ECFDF5]"
                        }`}
                      >
                        {isSelected && (
                          <Check className="h-3.5 w-3.5 text-[#B8E368]" />
                        )}
                        <span>{category.name}</span>
                        <span
                          className={`text-[11px] ${
                            isSelected ? "text-[#B8E368]" : "text-[#047857]"
                          }`}
                        >
                          (${Number(category.pricePerKg).toFixed(2)}/kg)
                        </span>
                      </motion.button>
                    );
                  })}
                </div>

                {/* Selected Category Weight Controls */}
                <div className="mt-6 space-y-3">
                  <AnimatePresence initial={false}>
                    {selectedItems.length === 0 ? (
                      <motion.div
                        key="empty-estimator"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="rounded-2xl border border-dashed border-[#064E3B]/20 bg-[#ECFDF5]/40 p-6 text-center text-sm text-[#065F46]/80"
                      >
                        Select at least one category above to estimate your
                        collection fee.
                      </motion.div>
                    ) : (
                      selectedItems.map(({ category, kg, subtotal }) => (
                        <motion.div
                          key={category.id}
                          layout
                          initial={
                            prefersReducedMotion
                              ? false
                              : { opacity: 0, y: 10 }
                          }
                          animate={{ opacity: 1, y: 0 }}
                          exit={
                            prefersReducedMotion
                              ? undefined
                              : { opacity: 0, y: -8 }
                          }
                          transition={{ duration: 0.22 }}
                          className="rounded-2xl border border-[#064E3B]/10 bg-[#ECFDF5]/45 p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <p className="text-sm font-bold text-[#064E3B]">
                                {category.name}
                              </p>
                              <p className="text-xs text-[#065F46]/75">
                                ${Number(category.pricePerKg).toFixed(2)} / kg •
                                Subtotal:{" "}
                                <span className="font-bold text-[#047857]">
                                  ${subtotal.toFixed(2)}
                                </span>
                              </p>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                aria-label={`Decrease ${category.name} weight`}
                                onClick={() =>
                                  updateWeight(category.id, kg - 1)
                                }
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#064E3B]/15 bg-white text-[#064E3B] transition-colors hover:bg-[#ECFDF5]"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="w-14 text-center text-sm font-bold tabular-nums text-[#064E3B]">
                                {kg} kg
                              </span>
                              <button
                                type="button"
                                aria-label={`Increase ${category.name} weight`}
                                onClick={() =>
                                  updateWeight(category.id, kg + 1)
                                }
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#064E3B]/15 bg-white text-[#064E3B] transition-colors hover:bg-[#ECFDF5]"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          <input
                            type="range"
                            min={1}
                            max={50}
                            value={kg}
                            aria-label={`${category.name} weight in kilograms`}
                            onChange={(e) =>
                              updateWeight(category.id, Number(e.target.value))
                            }
                            className="mt-3 h-2 w-full cursor-pointer accent-[#047857]"
                          />
                        </motion.div>
                      ))
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Right Summary Card */}
              <div className="flex flex-col justify-between rounded-3xl bg-[#064E3B] p-6 text-white shadow-xl shadow-[#064E3B]/15 lg:col-span-5 sm:p-7">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#B8E368]">
                      <ReceiptText className="h-3.5 w-3.5" />
                      Live Estimate
                    </span>
                    <Sparkles className="h-5 w-5 text-[#B8E368]" />
                  </div>

                  <p className="mt-5 text-xs font-semibold tracking-wider text-white/70 uppercase">
                    Estimated Total Fee
                  </p>
                  <motion.p
                    key={totalEstimate.toFixed(2)}
                    initial={
                      prefersReducedMotion ? false : { scale: 0.96, opacity: 0.7 }
                    }
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.2 }}
                    className="mt-1 text-4xl font-extrabold tabular-nums text-[#B8E368]"
                  >
                    ${totalEstimate.toFixed(2)}
                  </motion.p>
                  <p className="mt-1 text-xs text-white/75">
                    Total estimated weight:{" "}
                    <strong className="font-semibold text-white">
                      {totalWeight} kg
                    </strong>{" "}
                    across {selectedItems.length}{" "}
                    {selectedItems.length === 1 ? "category" : "categories"}
                  </p>

                  {/* Breakdown bars */}
                  <div className="mt-6 space-y-3 border-t border-white/15 pt-5">
                    {selectedItems.length === 0 ? (
                      <p className="text-xs text-white/70">
                        Select categories on the left to see an itemized fee
                        breakdown.
                      </p>
                    ) : (
                      selectedItems.map(({ category, kg, subtotal }) => {
                        const share =
                          totalWeight > 0 ? (kg / totalWeight) * 100 : 0;
                        return (
                          <div key={category.id}>
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-medium text-white/90">
                                {category.name} ({kg} kg)
                              </span>
                              <span className="font-bold tabular-nums text-[#B8E368]">
                                ${subtotal.toFixed(2)}
                              </span>
                            </div>
                            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                              <motion.div
                                initial={false}
                                animate={{ width: `${share}%` }}
                                transition={{ duration: 0.35, ease: "easeOut" }}
                                className="h-full rounded-full bg-[#B8E368]"
                              />
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                <div className="mt-7 border-t border-white/15 pt-5">
                  <p className="text-[11px] leading-relaxed text-white/70">
                    Estimate only. Final collection fees are calculated by the
                    backend from actual collected weights recorded by your
                    assigned operator.
                  </p>

                  <div className="mt-4">
                    <Link
                      href="/dashboard/request-pickup"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#B8E368] px-4 py-3 text-xs font-bold text-[#064E3B] transition-colors hover:bg-[#c6eb7e]"
                    >
                      <span>Schedule Pickup</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
