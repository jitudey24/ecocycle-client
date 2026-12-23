"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
} from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Leaf,
  Loader2,
  Search,
  Tags,
  X,
} from "lucide-react";
import Navbar from "@/app/home/Navbar";
import Footer from "@/app/home/Footer";
import { Badge, Card, CardContent } from "@/app/components/ui/card";
import { RequestPickupModal } from "@/app/components/pickup/RequestPickupModal";
import { authClient } from "@/lib/auth-client";
import {
  fetchActiveCategories,
  resolveCategoryImageUrl,
  type WasteCategory,
} from "@/lib/categories-api";
import { getRole, ROLE_DASHBOARD_MAP } from "@/lib/roles";

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export default function WasteCategoriesPage() {
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();
  const { data: session } = authClient.useSession();
  const [categories, setCategories] = useState<WasteCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] =
    useState<WasteCategory | null>(null);
  const [pickupModalCategoryId, setPickupModalCategoryId] = useState<
    string | undefined
  >(undefined);
  const [isPickupModalOpen, setIsPickupModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const loadCategories = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await fetchActiveCategories();
      setCategories(data.filter((item) => item.status === "active"));
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to load waste categories right now."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isCancelled = false;

    fetchActiveCategories()
      .then((data) => {
        if (!isCancelled) {
          setCategories(data.filter((item) => item.status === "active"));
          setErrorMessage(null);
        }
      })
      .catch((error: unknown) => {
        if (!isCancelled) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Unable to load waste categories right now."
          );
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

  const handleRequestPickup = (categoryId?: string) => {
    if (!session?.user) {
      router.push("/sign-in");
      return;
    }

    const role = getRole(session.user);
    if (role === "customer") {
      setSelectedCategory(null);
      setPickupModalCategoryId(categoryId);
      setIsPickupModalOpen(true);
      return;
    }

    router.push(ROLE_DASHBOARD_MAP[role]);
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredCategories = normalizedQuery
    ? categories.filter((category) => {
        const inName = category.name.toLowerCase().includes(normalizedQuery);
        const inDescription = category.description
          .toLowerCase()
          .includes(normalizedQuery);
        const inExamples = Array.isArray(category.examples)
          ? category.examples.some((ex) =>
              ex.toLowerCase().includes(normalizedQuery)
            )
          : false;
        return inName || inDescription || inExamples;
      })
    : categories;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#ECFDF5] text-[#064E3B]">
        <Navbar />

        <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EASE_OUT }}
            className="mx-auto max-w-3xl text-center"
          >
            <Badge>
              <Leaf className="h-3.5 w-3.5" />
              <span>Waste Categories</span>
            </Badge>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#064E3B] sm:text-4xl">
              All Active Waste Categories
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#065F46]/85 sm:text-base">
              Explore accepted materials, transparent per-kilogram collection
              rates, and schedule a verified pickup directly from any category.
            </p>
          </motion.section>

          {!isLoading && !errorMessage && categories.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.12, ease: EASE_OUT }}
              className="mt-8 flex flex-col gap-3 rounded-2xl border border-[#064E3B]/10 bg-white p-3.5 shadow-sm shadow-[#064E3B]/5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-[#064E3B]">
                <motion.span
                  animate={
                    shouldReduceMotion
                      ? undefined
                      : { scale: [1, 1.35, 1], opacity: [0.75, 1, 0.75] }
                  }
                  transition={{
                    duration: 2.2,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  className="inline-flex h-2 w-2 rounded-full bg-[#10B981]"
                />
                <span>
                  Showing {filteredCategories.length} of {categories.length}{" "}
                  active {categories.length === 1 ? "category" : "categories"}
                </span>
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#065F46]/55" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search category or item..."
                  aria-label="Search waste categories"
                  className="w-full rounded-xl border border-[#064E3B]/15 bg-[#ECFDF5]/40 py-2 pr-3 pl-9 text-xs text-[#064E3B] placeholder:text-[#065F46]/55 focus:border-[#047857] focus:bg-white focus:outline-none"
                />
              </div>
            </motion.div>
          )}

        <section className="mt-8 sm:mt-10">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-[#064E3B]/10 bg-white py-16 text-sm text-[#065F46]/80 shadow-sm">
              <Loader2 className="h-7 w-7 animate-spin text-[#047857]" />
              <p className="mt-3 font-medium">Loading waste categories...</p>
            </div>
          ) : errorMessage ? (
            <div className="mx-auto flex max-w-xl flex-col items-center rounded-3xl border border-red-200 bg-white p-8 text-center shadow-sm">
              <AlertCircle className="h-8 w-8 text-red-600" />
              <h2 className="mt-3 text-base font-bold text-[#064E3B]">
                Could Not Load Categories
              </h2>
              <p className="mt-1.5 text-sm text-red-700">{errorMessage}</p>
              <button
                type="button"
                onClick={() => void loadCategories()}
                className="mt-5 rounded-xl bg-[#064E3B] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#065F46]"
              >
                Try Again
              </button>
            </div>
          ) : categories.length === 0 ? (
            <div className="mx-auto flex max-w-xl flex-col items-center rounded-3xl border border-dashed border-[#064E3B]/20 bg-white p-10 text-center shadow-sm">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#047857]">
                <Tags className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-base font-bold text-[#064E3B]">
                No Active Categories Available
              </h2>
              <p className="mt-1.5 text-sm text-[#065F46]/80">
                Active waste categories will appear here once published.
              </p>
            </div>
          ) : filteredCategories.length === 0 ? (
            <div className="mx-auto flex max-w-xl flex-col items-center rounded-3xl border border-dashed border-[#064E3B]/20 bg-white p-10 text-center shadow-sm">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#047857]">
                <Search className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-base font-bold text-[#064E3B]">
                No Matching Categories
              </h2>
              <p className="mt-1.5 text-sm text-[#065F46]/80">
                No waste categories matched &ldquo;{searchQuery.trim()}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="mt-4 rounded-xl border border-[#064E3B]/15 bg-white px-4 py-2 text-xs font-semibold text-[#064E3B] transition-colors hover:bg-[#ECFDF5]"
              >
                Clear Search
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredCategories.map((category, index) => {
                const imgSrc = resolveCategoryImageUrl(category.imageUrl);
                const examples = Array.isArray(category.examples)
                  ? category.examples.filter(
                      (item): item is string =>
                        typeof item === "string" && item.trim().length > 0
                    )
                  : [];
                const visibleExamples = examples.slice(0, 3);
                const hiddenExamplesCount =
                  examples.length > 3 ? examples.length - 3 : 0;

                return (
                  <motion.div
                    key={category.id}
                    layout={!shouldReduceMotion}
                    initial={{ opacity: 0, y: 26, scale: 0.97 }}
                    whileInView={{ opacity: 1, y: 0, scale: 1 }}
                    viewport={{ once: true, amount: 0.12 }}
                    transition={{
                      duration: 0.48,
                      delay: Math.min((index % 3) * 0.08, 0.24),
                      ease: EASE_OUT,
                    }}
                    whileHover={shouldReduceMotion ? undefined : { y: -6 }}
                    className="flex h-full"
                  >
                    <Card className="group flex w-full flex-col overflow-hidden rounded-2xl border border-[#064E3B]/12 bg-white shadow-sm shadow-[#064E3B]/5 transition-colors duration-300 hover:border-[#047857]/30 hover:shadow-xl hover:shadow-[#064E3B]/10">
                    {/* Card Media */}
                    <div
                      id={category.id}
                      className="relative aspect-[16/10] w-full overflow-hidden bg-[#ECFDF5]"
                    >
                      {imgSrc ? (
                        <img
                          src={imgSrc}
                          alt={category.name}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#ECFDF5] to-[#D1FAE5] text-[#047857]/70">
                          <Tags className="h-12 w-12" />
                        </div>
                      )}

                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#064E3B]/35 via-transparent to-transparent" />

                      <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#064E3B] shadow-xs ring-1 ring-[#064E3B]/10 backdrop-blur-xs">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                        <span>Active</span>
                      </div>
                    </div>

                    {/* Structured Card Body */}
                    <CardContent className="flex flex-1 flex-col p-5 pt-5 sm:p-6 sm:pt-5">
                      {/* Title + Rate Header */}
                      <div className="flex items-start justify-between gap-3">
                        <h2 className="text-lg leading-snug font-bold tracking-tight text-[#064E3B]">
                          {category.name}
                        </h2>

                        {category.pricePerKg > 0 && (
                          <div className="shrink-0 rounded-xl border border-[#047857]/20 bg-[#ECFDF5] px-2.5 py-1 text-right">
                            <span className="text-sm font-extrabold tabular-nums text-[#064E3B]">
                              ${Number(category.pricePerKg).toFixed(2)}
                            </span>
                            <span className="text-[11px] font-medium text-[#065F46]/80">
                              {" "}
                              / kg
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Description */}
                      <p className="mt-2.5 min-h-[3.75rem] line-clamp-3 text-sm leading-relaxed text-[#065F46]/85">
                        {category.description}
                      </p>

                      {/* Accepted Materials Inset Panel */}
                      <div className="mt-4 rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/45 p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[#065F46]/80 uppercase">
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#047857]" />
                            <span>Accepted Waste</span>
                          </span>
                          {examples.length > 0 && (
                            <span className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-[#047857] ring-1 ring-[#064E3B]/10">
                              {examples.length} items
                            </span>
                          )}
                        </div>

                        {visibleExamples.length > 0 ? (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {visibleExamples.map((example) => (
                              <span
                                key={example}
                                className="inline-flex items-center rounded-lg border border-[#064E3B]/12 bg-white px-2.5 py-1 text-xs font-medium text-[#064E3B]"
                              >
                                {example}
                              </span>
                            ))}
                            {hiddenExamplesCount > 0 && (
                              <button
                                type="button"
                                onClick={() => setSelectedCategory(category)}
                                className="inline-flex items-center rounded-lg border border-dashed border-[#047857]/35 bg-white/80 px-2.5 py-1 text-xs font-semibold text-[#047857] transition-colors hover:bg-[#ECFDF5]"
                              >
                                +{hiddenExamplesCount} more
                              </button>
                            )}
                          </div>
                        ) : (
                          <p className="mt-2 text-xs leading-relaxed text-[#065F46]/75">
                            All sorted {category.name.toLowerCase()} items
                            accepted for scheduled pickup.
                          </p>
                        )}
                      </div>

                      {/* Pinned Action Footer */}
                      <div className="mt-auto pt-5">
                        <div className="grid grid-cols-2 gap-2.5 border-t border-[#064E3B]/10 pt-4">
                          <motion.button
                            type="button"
                            whileHover={
                              shouldReduceMotion ? undefined : { scale: 1.02 }
                            }
                            whileTap={
                              shouldReduceMotion ? undefined : { scale: 0.97 }
                            }
                            onClick={() => setSelectedCategory(category)}
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#064E3B]/15 bg-white px-3.5 py-2.5 text-xs font-semibold text-[#064E3B] transition-colors hover:border-[#047857]/30 hover:bg-[#ECFDF5]"
                          >
                            <span>Learn More</span>
                          </motion.button>
                          <motion.button
                            type="button"
                            whileHover={
                              shouldReduceMotion ? undefined : { scale: 1.02 }
                            }
                            whileTap={
                              shouldReduceMotion ? undefined : { scale: 0.97 }
                            }
                            onClick={() => handleRequestPickup(category.id)}
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#064E3B] px-3.5 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#065F46]"
                          >
                            <span>Request Pickup</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </motion.button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  </motion.div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Category Details Modal */}
      <AnimatePresence>
        {selectedCategory && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#064E3B]/45 p-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ type: "spring", stiffness: 340, damping: 26 }}
              className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#064E3B]/15 bg-white shadow-2xl"
            >
            <div className="flex items-center justify-between border-b border-[#064E3B]/10 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <Badge>Active Category</Badge>
                <h3 className="text-lg font-bold text-[#064E3B]">
                  {selectedCategory.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCategory(null)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[#065F46] transition-colors hover:bg-[#ECFDF5]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-6">
              {selectedCategory.imageUrl ? (
                <img
                  src={resolveCategoryImageUrl(selectedCategory.imageUrl)}
                  alt={selectedCategory.name}
                  className="aspect-[16/9] w-full rounded-xl object-cover ring-1 ring-[#064E3B]/10"
                />
              ) : (
                <div className="flex aspect-[16/9] w-full items-center justify-center rounded-xl bg-[#ECFDF5] text-[#047857]">
                  <Tags className="h-10 w-10" />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/60 p-3">
                  <p className="text-[11px] font-semibold tracking-wider text-[#065F46]/70 uppercase">
                    Collection Rate
                  </p>
                  <p className="mt-0.5 text-base font-extrabold tabular-nums text-[#064E3B]">
                    ${Number(selectedCategory.pricePerKg).toFixed(2)}{" "}
                    <span className="text-xs font-medium text-[#065F46]/80">
                      / kg
                    </span>
                  </p>
                </div>

                <div className="rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/60 p-3">
                  <p className="text-[11px] font-semibold tracking-wider text-[#065F46]/70 uppercase">
                    Availability
                  </p>
                  <p className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-bold text-[#047857]">
                    <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                    <span>Available for Pickup</span>
                  </p>
                </div>
              </div>

              <div>
                <p className="text-[11px] font-semibold tracking-wider text-[#065F46]/70 uppercase">
                  Category Overview
                </p>
                <p className="mt-1 text-sm leading-relaxed text-[#065F46]/90">
                  {selectedCategory.description}
                </p>
              </div>

              {Array.isArray(selectedCategory.examples) &&
                selectedCategory.examples.length > 0 && (
                  <div className="rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/40 p-3.5">
                    <p className="text-[11px] font-semibold tracking-wider text-[#065F46]/75 uppercase">
                      Accepted Waste Examples
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {selectedCategory.examples.map((example) => (
                        <span
                          key={example}
                          className="inline-flex items-center rounded-lg border border-[#064E3B]/12 bg-white px-2.5 py-1 text-xs font-medium text-[#064E3B]"
                        >
                          {example}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

              <div className="flex items-center justify-end gap-2.5 border-t border-[#064E3B]/10 pt-4">
                <button
                  type="button"
                  onClick={() => setSelectedCategory(null)}
                  className="rounded-xl border border-[#064E3B]/15 px-4 py-2.5 text-xs font-semibold text-[#064E3B] transition-colors hover:bg-[#ECFDF5]"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => handleRequestPickup(selectedCategory.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#064E3B] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#065F46]"
                >
                  <span>Request Pickup</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3-Step Request Pickup Modal */}
      <RequestPickupModal
        isOpen={isPickupModalOpen}
        initialCategoryId={pickupModalCategoryId}
        onClose={() => setIsPickupModalOpen(false)}
      />
      <Footer />
      </div>
    </MotionConfig>
  );
}
