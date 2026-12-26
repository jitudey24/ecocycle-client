"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  Leaf,
  Mail,
  MapPin,
  Phone,
  Recycle,
} from "lucide-react";

import {
  fetchActiveCategories,
  type WasteCategory,
} from "@/lib/categories-api";

const quickLinks = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about" },
  { label: "Services", href: "/services" },
  { label: "Categories", href: "/waste-categories" },
  { label: "Pricing", href: "/pricing" },
  { label: "Request Pickup", href: "/dashboard/request-pickup" },
];

const socialLinks = [
  {
    name: "Facebook",
    href: "https://facebook.com",
    path: "M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z",
  },
  {
    name: "Instagram",
    href: "https://instagram.com",
    path: "M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z M17.5 6.5h.01 M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5z",
  },
  {
    name: "LinkedIn",
    href: "https://linkedin.com",
    path: "M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z M2 9h4v12H2z M4 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
  },
  {
    name: "X",
    href: "https://x.com",
    path: "M4 4l11.733 16h4.267l-11.733 -16z M4 20l6.768 -6.768m2.46 -2.46l6.772 -6.772",
  },
];

export function Footer() {
  const [categories, setCategories] = useState<WasteCategory[]>([]);

  useEffect(() => {
    let isCancelled = false;

    fetchActiveCategories()
      .then((data) => {
        if (!isCancelled) {
          setCategories(
            data.filter((item) => item.status === "active").slice(0, 5)
          );
        }
      })
      .catch(() => {
        if (!isCancelled) {
          setCategories([]);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, []);

  return (
    <footer className="border-t border-[#047857]/30 bg-[#064E3B] text-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand & Social */}
          <div className="lg:col-span-4">
            <Link href="/" className="group inline-flex items-center gap-2.5">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#065F46] text-[#B8E368] ring-1 ring-[#B8E368]/30 shadow-md transition-transform duration-200 group-hover:scale-105">
                <Leaf className="h-6 w-6" />
              </span>
              <span className="flex flex-col">
                <span className="text-[22px] font-extrabold leading-none tracking-tight text-white">
                  Eco<span className="text-[#B8E368]">Cycle</span>
                </span>
                <span className="mt-1 text-[9px] font-bold tracking-[0.2em] text-white/65 uppercase">
                  Smart Waste Management
                </span>
              </span>
            </Link>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/80">
              EcoCycle is a smart waste collection and recycling platform
              connecting households and businesses with organized pickups,
              transparent per-kilogram pricing, and tracked material recycling.
            </p>

            {/* Social Media Links */}
            <div className="mt-6 flex items-center gap-2.5">
              {socialLinks.map((social) => (
                <a
                  key={social.name}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`EcoCycle on ${social.name}`}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white/80 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B8E368]/50 hover:bg-[#B8E368] hover:text-[#064E3B]"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.9}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-4 w-4"
                    aria-hidden="true"
                  >
                    <path d={social.path} />
                  </svg>
                </a>
              ))}
            </div>
          </div>

          {/* Quick Navigation Links */}
          <div className="lg:col-span-2">
            <h2 className="text-xs font-bold tracking-wider text-[#B8E368] uppercase">
              Quick Links
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {quickLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-white/80 transition-colors hover:text-[#B8E368]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Waste Category Links */}
          <div className="lg:col-span-3">
            <h2 className="text-xs font-bold tracking-wider text-[#B8E368] uppercase">
              Waste Categories
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {categories.length > 0 ? (
                categories.map((category) => (
                  <li key={category.id}>
                    <Link
                      href={`/waste-categories#${category.id}`}
                      className="inline-flex items-center gap-2 text-white/80 transition-colors hover:text-[#B8E368]"
                    >
                      <Recycle
                        className="h-3.5 w-3.5 shrink-0 text-[#B8E368]/80"
                        aria-hidden="true"
                      />
                      <span className="truncate">{category.name}</span>
                    </Link>
                  </li>
                ))
              ) : (
                <>
                  <li>
                    <Link
                      href="/waste-categories"
                      className="text-white/80 transition-colors hover:text-[#B8E368]"
                    >
                      Active Waste Categories
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/pricing"
                      className="text-white/80 transition-colors hover:text-[#B8E368]"
                    >
                      Category Pricing Rates
                    </Link>
                  </li>
                </>
              )}

              <li className="pt-1">
                <Link
                  href="/waste-categories"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B8E368] transition-colors hover:text-white"
                >
                  <span>Browse all categories</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Information */}
          <div className="lg:col-span-3">
            <h2 className="text-xs font-bold tracking-wider text-[#B8E368] uppercase">
              Contact Us
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-white/80">
              <li className="flex items-start gap-2.5">
                <Mail
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#B8E368]"
                  aria-hidden="true"
                />
                <a
                  href="mailto:support@ecocycle.com"
                  className="transition-colors hover:text-[#B8E368]"
                >
                  support@ecocycle.com
                </a>
              </li>

              <li className="flex items-start gap-2.5">
                <Phone
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#B8E368]"
                  aria-hidden="true"
                />
                <a
                  href="tel:+15552348910"
                  className="transition-colors hover:text-[#B8E368]"
                >
                  +1 (555) 234-8910
                </a>
              </li>

              <li className="flex items-start gap-2.5">
                <MapPin
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#B8E368]"
                  aria-hidden="true"
                />
                <span>Available across active EcoCycle service areas</span>
              </li>

              <li className="flex items-start gap-2.5">
                <Clock
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#B8E368]"
                  aria-hidden="true"
                />
                <span>Mon – Sat: 8:00 AM – 6:00 PM</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright & Legal Bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/15 pt-6 text-xs text-white/70 sm:flex-row">
          <p>&copy; 2026 EcoCycle. All rights reserved.</p>

          <div className="flex flex-wrap items-center gap-5">
            <Link
              href="/privacy-policy"
              className="transition-colors hover:text-[#B8E368]"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="transition-colors hover:text-[#B8E368]"
            >
              Terms and Conditions
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
