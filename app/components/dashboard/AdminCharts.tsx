"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { AdminAnalyticsData } from "@/lib/analytics-api";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/app/components/ui/card";
import { ChartCard } from "./ChartCard";

const CATEGORY_COLORS = ["#064E3B", "#065F46", "#047857", "#10B981", "#6EE7B7"];
const RECYCLED_COLORS = ["#047857", "#A7F3D0"];

interface AdminChartsProps {
  charts: AdminAnalyticsData["charts"];
}

export function AdminCharts({ charts }: AdminChartsProps) {
  return (
    <div className="space-y-6">
      <section
        aria-label="Admin analytics charts"
        className="grid grid-cols-1 gap-6 lg:grid-cols-2"
      >
        {/* 1. Monthly Collection Requests */}
        <ChartCard
          title="Monthly Collection Requests"
          description="Total and completed pickup requests grouped by month"
          isEmpty={charts.monthlyCollectionRequests.length === 0}
          emptyMessage="No monthly collection requests recorded yet."
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={charts.monthlyCollectionRequests}>
              <CartesianGrid strokeDasharray="3 3" stroke="#064E3B1A" />
              <XAxis dataKey="month" stroke="#065F46" fontSize={12} />
              <YAxis stroke="#065F46" fontSize={12} allowDecimals={false} />
              <Tooltip />
              <Legend />
              <Bar
                dataKey="totalRequests"
                name="Total Requests"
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

        {/* 2. Monthly Revenue */}
        <ChartCard
          title="Monthly Revenue"
          description="Completed payment revenue grouped by month ($)"
          isEmpty={charts.monthlyRevenue.length === 0}
          emptyMessage="No completed payment transactions recorded yet."
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={charts.monthlyRevenue}>
              <CartesianGrid strokeDasharray="3 3" stroke="#064E3B1A" />
              <XAxis dataKey="month" stroke="#065F46" fontSize={12} />
              <YAxis stroke="#065F46" fontSize={12} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="revenue"
                name="Revenue ($)"
                stroke="#047857"
                strokeWidth={2.5}
                dot={{ r: 4, fill: "#064E3B" }}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 3. Waste Category Distribution */}
        <ChartCard
          title="Waste Category Distribution"
          description="Total collected waste weight (kg) by category"
          isEmpty={charts.wasteCategoryDistribution.length === 0}
          emptyMessage="No collected waste category data recorded yet."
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
                    fill={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 4. Recycled vs Non-Recycled Waste */}
        <ChartCard
          title="Recycled vs Non-Recycled Waste"
          description="Total recycled vs. non-recycled weight (kg)"
          isEmpty={charts.recycledVsNonRecycled.length === 0}
          emptyMessage="No recycling records logged yet."
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={charts.recycledVsNonRecycled}
                dataKey="weightKg"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={52}
                outerRadius={82}
                paddingAngle={3}
              >
                {charts.recycledVsNonRecycled.map((entry, idx) => (
                  <Cell
                    key={entry.name}
                    fill={RECYCLED_COLORS[idx % RECYCLED_COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 5. Collection Request Status Distribution */}
        <ChartCard
          title="Collection Request Status Distribution"
          description="Current request counts across workflow stages"
          isEmpty={charts.statusDistribution.length === 0}
          emptyMessage="No collection requests submitted yet."
          className="lg:col-span-2"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={charts.statusDistribution}>
              <CartesianGrid strokeDasharray="3 3" stroke="#064E3B1A" />
              <XAxis dataKey="status" stroke="#065F46" fontSize={12} />
              <YAxis stroke="#065F46" fontSize={12} allowDecimals={false} />
              <Tooltip />
              <Bar
                dataKey="count"
                name="Requests"
                fill="#047857"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </section>

      {/* Area-Wise Statistics & Recycling Center Performance */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div>
              <CardTitle>Area-Wise Collection Statistics</CardTitle>
              <CardDescription>
                Requests and collected weight aggregated by service area
              </CardDescription>
            </div>
            <Badge variant="outline">Live DB</Badge>
          </CardHeader>
          <CardContent>
            {charts.areaStats.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#064E3B]/15 bg-[#ECFDF5]/40 p-6 text-center text-xs text-[#065F46]/80">
                No area-wise collection records available yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#064E3B]/10 text-[#065F46]/75 uppercase">
                      <th className="py-2 pr-3">Area</th>
                      <th className="py-2 pr-3">Requests</th>
                      <th className="py-2 pr-3">Completed</th>
                      <th className="py-2 text-right">Weight (kg)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#064E3B]/10">
                    {charts.areaStats.map((area) => (
                      <tr key={area.areaName}>
                        <td className="py-2.5 pr-3 font-semibold text-[#064E3B]">
                          {area.areaName}
                        </td>
                        <td className="py-2.5 pr-3">{area.totalRequests}</td>
                        <td className="py-2.5 pr-3 text-[#047857]">
                          {area.completedRequests}
                        </td>
                        <td className="py-2.5 text-right font-semibold">
                          {area.totalWeightKg} kg
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div>
              <CardTitle>Recycling Center Performance</CardTitle>
              <CardDescription>
                Processed recycled vs. residual waste and recovery rate
              </CardDescription>
            </div>
            <Badge variant="outline">Live DB</Badge>
          </CardHeader>
          <CardContent>
            {charts.recyclingCenterPerformance.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#064E3B]/15 bg-[#ECFDF5]/40 p-6 text-center text-xs text-[#065F46]/80">
                No recycling center batches logged yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#064E3B]/10 text-[#065F46]/75 uppercase">
                      <th className="py-2 pr-3">Center</th>
                      <th className="py-2 pr-3">Batches</th>
                      <th className="py-2 pr-3">Recycled (kg)</th>
                      <th className="py-2 text-right">Recovery</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#064E3B]/10">
                    {charts.recyclingCenterPerformance.map((center) => (
                      <tr key={center.centerName}>
                        <td className="py-2.5 pr-3 font-semibold text-[#064E3B]">
                          {center.centerName}
                        </td>
                        <td className="py-2.5 pr-3">{center.batchCount}</td>
                        <td className="py-2.5 pr-3 text-[#047857]">
                          {center.recycledWeightKg} kg
                        </td>
                        <td className="py-2.5 text-right font-semibold">
                          {center.recoveryRate}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
