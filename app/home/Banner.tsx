"use client";

import React from "react";
import Link from "next/link";
import { MotionConfig, motion, useReducedMotion, type Variants } from "framer-motion";

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const heroContainerVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.08,
    },
  },
};

const heroItemVariants: Variants = {
  hidden: { opacity: 0, y: 26 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, ease: EASE_OUT },
  },
};

const ctaVariants: Variants = {
  rest: { y: 0, scale: 1 },
  hover: { y: -3, scale: 1.03 },
  tap: { y: 0, scale: 0.97 },
};

const ctaArrowVariants: Variants = {
  rest: { x: 0 },
  hover: { x: 5 },
  tap: { x: 2 },
};

function ArrowRightIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}

function ArrowDownRightIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="m7 7 10 10" />
      <path d="M17 7v10H7" />
    </svg>
  );
}

function RecycleIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M7 19H4.815a1.83 1.83 0 0 1-1.57-.881 1.785 1.785 0 0 1-.004-1.784L7.196 9.5" />
      <path d="M11 19h8.203a1.83 1.83 0 0 0 1.556-.89 1.784 1.784 0 0 0 0-1.775l-1.226-2.12" />
      <path d="m14 16-3 3 3 3" />
      <path d="M8.293 13.596 7.196 9.5 3.1 10.598" />
      <path d="m9.344 5.811 1.093-1.892A1.83 1.83 0 0 1 11.985 3a1.784 1.784 0 0 1 1.546.888l3.943 6.843" />
      <path d="m13.378 9.633 4.096 1.098 1.097-4.096" />
    </svg>
  );
}

export function Banner() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-label="EcoCycle hero banner"
        className="relative flex min-h-[600px] w-full items-center overflow-hidden bg-[#14532D] sm:min-h-[680px] lg:min-h-[750px]"
      >
        {/* Background image with smooth Ken Burns entrance */}
        <motion.div
          aria-hidden="true"
          style={{ backgroundImage: "url('/hero-banner-bg.jpg')" }}
          initial={shouldReduceMotion ? false : { scale: 1.08, opacity: 0.85 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.6, ease: EASE_OUT }}
          className="absolute inset-0 bg-cover bg-[72%_center] bg-no-repeat md:bg-[65%_center] lg:bg-center"
        />

        {/* Ambient breathing lime/emerald accent glow */}
        {!shouldReduceMotion && (
          <motion.div
            aria-hidden="true"
            animate={{
              scale: [1, 1.12, 1],
              opacity: [0.16, 0.28, 0.16],
              x: [0, 18, 0],
              y: [0, -12, 0],
            }}
            transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none absolute -top-20 -left-20 h-96 w-96 rounded-full bg-[#B8E368]/25 blur-3xl"
          />
        )}

        {/* Dark forest-green horizontal gradient overlay */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(90deg,rgba(15,41,26,0.95)_0%,rgba(20,54,34,0.86)_44%,rgba(20,54,34,0.45)_74%,rgba(20,54,34,0.20)_100%)]"
        />

        {/* Subtle top/bottom vignette */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0F291A]/65 via-transparent to-[#0F291A]/30"
        />

        {/* Left Content */}
        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <motion.div
            variants={heroContainerVariants}
            initial="hidden"
            animate="visible"
            className="max-w-xl"
          >
            <motion.div
              variants={heroItemVariants}
              className="inline-flex items-center gap-2.5 rounded-md border border-white/20 bg-white/5 px-3.5 py-1.5 backdrop-blur-xs"
            >
              <motion.span
                animate={
                  shouldReduceMotion
                    ? undefined
                    : { scale: [1, 1.4, 1], opacity: [0.75, 1, 0.75] }
                }
                transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                className="h-2 w-2 rounded-full bg-[#B8E368] shadow-[0_0_8px_rgba(184,227,104,0.85)]"
              />
              <span className="text-[11px] font-medium tracking-[0.14em] text-white/90 uppercase">
                Cleaner Cities. Greener Habits.
              </span>
            </motion.div>

            <motion.h1
              variants={heroItemVariants}
              className="mt-6 font-serif text-5xl font-semibold tracking-tight text-white sm:text-6xl lg:text-[4.5rem] lg:leading-[1.06]"
            >
              Smart pickups.
              <br />
              Cleaner{" "}
              <span className="relative inline-block text-[#B8E368] italic">
                tomorrow.
                <motion.span
                  aria-hidden="true"
                  initial={shouldReduceMotion ? { scaleX: 1 } : { scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.7, delay: 0.45, ease: EASE_OUT }}
                  style={{ originX: 0 }}
                  className="absolute right-0 -bottom-1 left-0 h-[3px] rounded-full bg-[#B8E368]/75"
                />
              </span>
            </motion.h1>

            <motion.p
              variants={heroItemVariants}
              className="mt-5 max-w-md text-base leading-relaxed text-white/80 sm:text-[17px]"
            >
              EcoCycle connects households with reliable doorstep collection,
              guided waste sorting, and verified recycling across your city.
            </motion.p>

            <motion.div
              variants={heroItemVariants}
              className="mt-8 flex flex-wrap items-center gap-5"
            >
              <motion.div
                initial="rest"
                animate="rest"
                whileHover="hover"
                whileTap="tap"
                variants={ctaVariants}
                transition={{ type: "spring", stiffness: 360, damping: 22 }}
                className="inline-flex"
              >
                <Link
                  href="/sign-in"
                  className="inline-flex items-center gap-2.5 rounded-xl bg-[#B8E368] px-6 py-3.5 text-sm font-semibold text-[#14532D] shadow-lg shadow-black/20 transition-colors duration-200 hover:bg-[#c6eb7e]"
                >
                  <span>Request a Pickup</span>
                  <motion.span
                    variants={ctaArrowVariants}
                    transition={{ type: "spring", stiffness: 360, damping: 22 }}
                    className="inline-flex"
                  >
                    <ArrowRightIcon className="h-4 w-4" />
                  </motion.span>
                </Link>
              </motion.div>

              <motion.div
                whileHover={shouldReduceMotion ? undefined : { x: 3 }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                transition={{ type: "spring", stiffness: 350, damping: 24 }}
                className="inline-flex"
              >
                <Link
                  href="/services"
                  className="group inline-flex items-center gap-1.5 text-sm font-medium text-white/90 transition-colors hover:text-[#B8E368]"
                >
                  <span>Explore Services</span>
                  <ArrowDownRightIcon className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:translate-y-0.5 motion-reduce:transform-none" />
                </Link>
              </motion.div>
            </motion.div>

            {/* <div
              style={{ animationDelay: "330ms" }}
              className="animate-hero-fade-up mt-10 flex items-center gap-3.5"
            >
              <div className="flex items-center -space-x-2">
                {neighborAvatars.map((avatar) => (
                  <span
                    key={avatar.initials}
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-bold text-[#14532D] ring-2 ring-[#143922] ${avatar.bgColor}`}
                  >
                    {avatar.initials}
                  </span>
                ))}
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-xs font-bold text-[#14532D] ring-2 ring-[#143922]">
                  +
                </span>
              </div>

              <p className="text-sm text-white/75">
                <strong className="font-semibold text-white">2,400+</strong>{" "}
                households recycling with EcoCycle
              </p>
            </div> */}
          </motion.div>
        </div>

        {/* Bottom-Right Accent */}
        <motion.div
          initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, x: 24, y: 10 }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          transition={{ duration: 0.7, delay: 0.45, ease: EASE_OUT }}
          className="pointer-events-none absolute right-6 bottom-6 z-10 hidden flex-col items-end gap-3 sm:flex lg:right-10 lg:bottom-8"
        >
          <motion.div
            animate={shouldReduceMotion ? undefined : { y: [0, -6, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            className="flex items-center gap-2.5 rounded-md border border-white/15 bg-[#143922]/75 px-3.5 py-2 backdrop-blur-sm"
          >
            <motion.span
              animate={shouldReduceMotion ? undefined : { rotate: 360 }}
              transition={{ duration: 16, repeat: Infinity, ease: "linear" }}
              className="inline-flex"
            >
              <RecycleIcon className="h-5 w-5 text-[#B8E368]" />
            </motion.span>
            <span className="text-[10px] leading-tight font-semibold tracking-[0.12em] text-white/90 uppercase">
              EcoCycle
              <br />
              Verified Recycling
            </span>
          </motion.div>
          <p className="text-right text-[10px] leading-snug tracking-[0.14em] text-white/70 uppercase">
            Doorstep Pickup
            <br />
            Sustainable Sorting
          </p>
        </motion.div>
      </section>
    </MotionConfig>
  );
}

export default Banner;
