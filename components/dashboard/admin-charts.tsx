"use client";

import {
  Area,
  AreaChart,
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

const ROLE_COLORS: Record<string, string> = {
  ADVOCATE: "#FF5C55",
  CLIENT: "#393939",
  ADMIN: "#2D5A88",
};

export function AdminDashboardCharts({
  registrationTrends,
  roleDistribution,
}: {
  registrationTrends: Array<{ month: string; users: number }>;
  roleDistribution: Array<{ role: string; count: number }>;
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">User Registration Trends</CardTitle>
        </CardHeader>
        <CardContent className="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={registrationTrends}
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
              <Area
                type="monotone"
                dataKey="users"
                name="Registrations"
                stroke="#FF5C55"
                fill="rgba(255, 92, 85, 0.18)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">User Role Distribution</CardTitle>
        </CardHeader>
        <CardContent className="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={roleDistribution}
              margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#DCD8CF" />
              <XAxis
                dataKey="role"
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
              <Bar dataKey="count" name="Users" radius={[6, 6, 0, 0]}>
                {roleDistribution.map((entry) => (
                  <Cell
                    key={entry.role}
                    fill={ROLE_COLORS[entry.role] ?? "#393939"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
