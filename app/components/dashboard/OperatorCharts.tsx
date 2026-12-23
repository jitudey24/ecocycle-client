"use client";

import React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { OperatorAnalyticsData } from "@/lib/analytics-api";
import { ChartCard } from "./ChartCard";

const PIE_COLORS = ["#064E3B", "#065F46", "#047857", "#10B981", "#6EE7B7"];

interface OperatorChartsProps {
  charts: OperatorAnalyticsData["charts"];
}

export function OperatorCharts({ charts }: OperatorChartsProps) {
  return (
    <section
      aria-label="Operator analytics charts"
      className="grid grid-cols-1 gap-6 lg:grid-cols-2"
    >
      <ChartCard
        title="Collection Statistics"
        description="Assigned vs. completed pickups by month"
        isEmpty={charts.collectionStatistics.length === 0}
        emptyMessage="No assigned pickup statistics available yet."
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={charts.collectionStatistics}>
            <CartesianGrid strokeDasharray="3 3" stroke="#064E3B1A" />
            <XAxis dataKey="month" stroke="#065F46" fontSize={12} />
            <YAxis stroke="#065F46" fontSize={12} allowDecimals={false} />
            <Tooltip />
            <Legend />
            <Bar
              dataKey="totalRequests"
              name="Assigned"
              fill="#064E3B"
              radius={[6, 6, 0, 0]}
            />
            <Bar
              dataKey="completedRequests"
              name="Completed"
              fill="#047857"
              radius={[6, 6, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title="Waste Category Distribution"
        description="Collected waste weight (kg) across your assigned categories"
        isEmpty={charts.wasteCategoryDistribution.length === 0}
        emptyMessage="No collected waste category records available yet."
      >
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={charts.wasteCategoryDistribution}
              dataKey="totalWeightKg"
              nameKey="categoryName"
              cx="50%"
              cy="50%"
              innerRadius={52}
              outerRadius={82}
              paddingAngle={3}
            >
              {charts.wasteCategoryDistribution.map((entry, idx) => (
                <Cell
                  key={entry.categoryName}
                  fill={PIE_COLORS[idx % PIE_COLORS.length]}
                />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title="Total Collected Waste Weight"
        description="Monthly collected waste weight (kg) from your routes"
        isEmpty={charts.collectedWasteWeight.length === 0}
        emptyMessage="No collected waste weight records available yet."
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={charts.collectedWasteWeight}>
            <CartesianGrid strokeDasharray="3 3" stroke="#064E3B1A" />
            <XAxis dataKey="month" stroke="#065F46" fontSize={12} />
            <YAxis stroke="#065F46" fontSize={12} allowDecimals={false} />
            <Tooltip />
            <Area
              type="monotone"
              dataKey="totalWeightKg"
              name="Weight (kg)"
              stroke="#047857"
              fill="#047857"
              fillOpacity={0.2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title="Request Status Distribution"
        description="Breakdown of your assigned requests by current workflow status"
        isEmpty={(charts.statusDistribution ?? []).length === 0}
        emptyMessage="No assigned request status records available yet."
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={charts.statusDistribution ?? []}>
            <CartesianGrid strokeDasharray="3 3" stroke="#064E3B1A" />
            <XAxis dataKey="status" stroke="#065F46" fontSize={11} />
            <YAxis stroke="#065F46" fontSize={12} allowDecimals={false} />
            <Tooltip />
            <Bar
              dataKey="count"
              name="Requests"
              fill="#064E3B"
              radius={[6, 6, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </section>
  );
}
