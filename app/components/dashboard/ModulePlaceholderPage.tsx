import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/app/components/ui/card";

interface ModulePlaceholderPageProps {
  title: string;
  description: string;
  badge: string;
  backHref: string;
  backLabel: string;
  plannedFeatures: string[];
  icon: React.ComponentType<{ className?: string }>;
}

export function ModulePlaceholderPage({
  title,
  description,
  badge,
  backHref,
  backLabel,
  plannedFeatures,
  icon: Icon,
}: ModulePlaceholderPageProps) {
  return (
    <div className="space-y-6">
      <div>
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857] transition-colors hover:text-[#064E3B]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{backLabel}</span>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#047857] ring-1 ring-[#047857]/20">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-lg sm:text-xl">{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
              </div>
            </div>
            <Badge>{badge}</Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="rounded-xl border border-dashed border-[#064E3B]/20 bg-[#ECFDF5]/60 p-5">
            <p className="text-xs font-semibold tracking-wider text-[#064E3B] uppercase">
              UI Shell Ready — Awaiting Module API Integration
            </p>
            <p className="mt-1.5 text-sm text-[#065F46]/85">
              This view is reserved for the upcoming workflow and will connect
              to the EcoCycle backend endpoints in the next phase.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold tracking-wider text-[#065F46]/75 uppercase">
              Planned Sections
            </h4>
            <ul className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {plannedFeatures.map((feature) => (
                <li
                  key={feature}
                  className="flex items-center gap-2.5 rounded-xl border border-[#064E3B]/10 bg-white px-3.5 py-2.5 text-sm font-medium text-[#064E3B]"
                >
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[#047857]" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
