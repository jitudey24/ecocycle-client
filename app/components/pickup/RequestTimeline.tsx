import React from "react";
import { Check, X } from "lucide-react";
import type { PickupRequestRecord } from "@/lib/pickup-requests-api";

interface TimelineStep {
  key: string;
  label: string;
  sublabel: string;
  state: "completed" | "in_progress" | "upcoming" | "rejected";
}

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function buildTimelineSteps(request: PickupRequestRecord): TimelineStep[] {
  const submittedDate = formatShortDate(request.createdAt);
  const { status, paymentStatus } = request;

  if (status === "REJECTED" || status === "CANCELLED") {
    const endDate =
      status === "REJECTED" && request.rejectedBy?.at
        ? formatShortDate(request.rejectedBy.at)
        : status === "CANCELLED" && request.cancelledAt
          ? formatShortDate(request.cancelledAt)
          : formatShortDate(request.updatedAt);

    return [
      {
        key: "requested",
        label: "Requested",
        sublabel: submittedDate ? `Submitted ${submittedDate}` : "Completed",
        state: "completed",
      },
      {
        key: status.toLowerCase(),
        label: status === "REJECTED" ? "Rejected" : "Cancelled",
        sublabel: endDate ? `${status === "REJECTED" ? "Rejected" : "Cancelled"} ${endDate}` : "Closed",
        state: "rejected",
      },
      { key: "scheduled", label: "Scheduled", sublabel: "Skipped", state: "upcoming" },
      { key: "collected", label: "Collected", sublabel: "Skipped", state: "upcoming" },
      { key: "payment_due", label: "Payment due", sublabel: "Skipped", state: "upcoming" },
      { key: "paid", label: "Paid", sublabel: "Skipped", state: "upcoming" },
      { key: "completed", label: "Completed", sublabel: "Closed", state: "upcoming" },
    ];
  }

  // Determine highest lifecycle stage index (0..6)
  // 0: Requested, 1: Approved, 2: Scheduled, 3: Collected, 4: Payment due, 5: Paid, 6: Completed
  let currentStepIndex = 1; // When REQUESTED, Requested is done and Approved is next (in progress)
  if (status === "APPROVED" || status === "ASSIGNED") {
    currentStepIndex = 2; // Approved done, Scheduled in progress
  } else if (status === "SCHEDULED") {
    currentStepIndex = 3; // Scheduled done, Collected in progress
  } else if (status === "COLLECTED" || status === "AWAITING_PAYMENT") {
    currentStepIndex = paymentStatus === "PAID" ? 5 : 4; // Collected done; Payment due in progress (or Paid if already paid)
  } else if (status === "PAID" || status === "RECYCLING") {
    currentStepIndex = 5; // Stops at Paid until Operator completes recycling
  } else if (status === "COMPLETED") {
    currentStepIndex = 7; // All 7 steps completed
  }

  const definitions = [
    {
      key: "requested",
      label: "Requested",
      doneLabel: submittedDate ? `Submitted ${submittedDate}` : "Completed",
    },
    { key: "approved", label: "Approved", doneLabel: "Completed" },
    { key: "scheduled", label: "Scheduled", doneLabel: "Completed" },
    { key: "collected", label: "Collected", doneLabel: "Completed" },
    { key: "payment_due", label: "Payment due", doneLabel: "Completed" },
    { key: "paid", label: "Paid", doneLabel: "Completed" },
    { key: "completed", label: "Completed", doneLabel: "Completed" },
  ];

  return definitions.map((def, idx) => {
    if (def.key === "paid" && paymentStatus === "PAID" && status !== "COMPLETED") {
      return {
        key: def.key,
        label: def.label,
        sublabel: "Completed",
        state: "completed" as const,
      };
    }

    if (idx < currentStepIndex) {
      return {
        key: def.key,
        label: def.label,
        sublabel: def.doneLabel,
        state: "completed" as const,
      };
    }

    if (idx === currentStepIndex) {
      return {
        key: def.key,
        label: def.label,
        sublabel: "In progress",
        state: "in_progress" as const,
      };
    }

    return {
      key: def.key,
      label: def.label,
      sublabel: "Upcoming",
      state: "upcoming" as const,
    };
  });
}

export function RequestTimeline({ request }: { request: PickupRequestRecord }) {
  const steps = buildTimelineSteps(request);

  return (
    <div className="rounded-2xl border border-[#064E3B]/10 bg-white p-5 shadow-xs">
      <div>
        <h4 className="text-sm font-bold text-[#064E3B]">Request timeline</h4>
        <p className="mt-0.5 text-xs text-[#065F46]/75">
          Follow each step of the collection
        </p>
      </div>

      <div className="mt-5 overflow-x-auto pb-1">
        <div className="grid min-w-[640px] grid-cols-7">
          {steps.map((step, index) => {
            const isLast = index === steps.length - 1;
            const nextStep = !isLast ? steps[index + 1] : null;
            const isConnectorActive =
              step.state === "completed" &&
              nextStep !== null &&
              nextStep.state !== "upcoming";

            return (
              <div key={step.key} className="relative flex flex-col items-start pr-2">
                {/* Connector Line */}
                {!isLast && (
                  <div
                    className={`absolute top-3 left-6 right-0 h-[1.5px] ${
                      isConnectorActive
                        ? "bg-[#047857]/60"
                        : "bg-[#064E3B]/15"
                    }`}
                  />
                )}

                {/* Step Circle */}
                <div className="relative z-10 flex h-6 w-6 items-center justify-center">
                  {step.state === "completed" && (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#047857] text-white shadow-xs">
                      <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                    </span>
                  )}

                  {step.state === "in_progress" && (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#047857]/20">
                      <span className="h-3.5 w-3.5 rounded-full bg-[#047857]" />
                    </span>
                  )}

                  {step.state === "rejected" && (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-white shadow-xs">
                      <X className="h-3.5 w-3.5 stroke-[2.5]" />
                    </span>
                  )}

                  {step.state === "upcoming" && (
                    <span className="h-6 w-6 rounded-full border border-[#064E3B]/20 bg-white" />
                  )}
                </div>

                {/* Labels */}
                <p
                  className={`mt-2.5 text-xs font-semibold ${
                    step.state === "upcoming"
                      ? "text-[#065F46]/60"
                      : step.state === "rejected"
                      ? "text-red-700"
                      : "text-[#064E3B]"
                  }`}
                >
                  {step.label}
                </p>
                <p className="mt-0.5 text-[11px] text-[#065F46]/70">
                  {step.sublabel}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
