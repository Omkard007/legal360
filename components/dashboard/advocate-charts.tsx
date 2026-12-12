"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: "#FF5C55",
  PENDING: "#D97706",
  DRAFT: "#77756F",
  ON_HOLD: "#2D5A88",
  CLOSED: "#393939",
  ARCHIVED: "#A8A29E",
};

export function AdvocateDashboardCharts({
  statusDistribution,
  monthlyActivity,
}: {
  statusDistribution: Array<{ status: string; label: string; count: number }>;
  monthlyActivity: Array<{ month: string; cases: number }>;
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Case Status Distribution</CardTitle>
        </CardHeader>
        <CardContent className="h-[260px]">
          {statusDistribution.every((d) => d.count === 0) ? (
            <div className="h-full flex items-center justify-center text-sm text-ink-muted">
              Create your first case to view status distribution.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={statusDistribution}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#DCD8CF" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#57554F", fontSize: 12 }}
                  axisLine={{ stroke: "#DCD8CF" }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: "#57554F", fontSize: 12 }}
                  axisLine={{ stroke: "#DCD8CF" }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderColor: "#DCD8CF",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="count" name="Cases" radius={[6, 6, 0, 0]}>
                  {statusDistribution.map((entry) => (
                    <Cell
                      key={entry.status}
                      fill={STATUS_COLORS[entry.status] ?? "#393939"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Monthly Case Activity</CardTitle>
        </CardHeader>
        <CardContent className="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={monthlyActivity}
              margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#DCD8CF" />
              <XAxis
                dataKey="month"
                tick={{ fill: "#57554F", fontSize: 12 }}
                axisLine={{ stroke: "#DCD8CF" }}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: "#57554F", fontSize: 12 }}
                axisLine={{ stroke: "#DCD8CF" }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#FFFFFF",
                  borderColor: "#DCD8CF",
                  borderRadius: "10px",
                  fontSize: "12px",
                }}
              />
              <Bar
                dataKey="cases"
                name="Cases Opened"
                fill="#393939"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
