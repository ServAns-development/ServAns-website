"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { GrowthPoint } from "@/lib/player-insights";
import { useSitePreferences } from "./site-preferences";

function dayLabel(day: string): string {
  const date = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return day;
  }
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

export function PlayerGrowthChart({
  points,
  accent,
}: {
  points: GrowthPoint[];
  accent: string;
}) {
  const { chartType, chartGrid, smoothCurves, chartColor } = useSitePreferences();
  const primary = chartColor || accent;
  const secondary = "#60a5fa";
  const curve = smoothCurves ? "monotone" : "linear";
  const margin = { top: 4, right: 4, bottom: 0, left: -18 };
  const totals = points.reduce(
    (sum, point) => ({
      returning: sum.returning + point.returning,
      newPlayers: sum.newPlayers + point.newPlayers,
    }),
    { returning: 0, newPlayers: 0 },
  );
  const donutData = [
    { name: "Returning", value: totals.returning, color: primary },
    { name: "New", value: totals.newPlayers, color: secondary },
  ];
  const radarData = points.slice(-6).map((point) => ({
    day: dayLabel(point.day),
    returning: point.returning,
    newPlayers: point.newPlayers,
  }));

  const grid = chartGrid ? <CartesianGrid stroke="var(--chart-grid)" vertical={false} /> : null;
  const xAxis = (
    <XAxis
      dataKey="day"
      tickFormatter={dayLabel}
      tick={{ fill: "var(--chart-tick)", fontSize: 10 }}
      axisLine={false}
      tickLine={false}
      minTickGap={24}
    />
  );
  const yAxis = (
    <YAxis
      allowDecimals={false}
      tick={{ fill: "var(--chart-tick)", fontSize: 10 }}
      axisLine={false}
      tickLine={false}
      width={40}
    />
  );
  const tooltipStyle = {
    background: "var(--chart-tooltip-bg)",
    border: "1px solid var(--chart-tooltip-border)",
    borderRadius: 8,
    fontSize: 12,
    color: "var(--chart-tooltip-text)",
  };
  const labelStyle = { color: "var(--chart-tooltip-label)", marginBottom: 4 };
  const playerName = (name: unknown) =>
    name === "newPlayers" ? "New" : name === "returning" ? "Returning" : String(name);
  const tooltip = (
    <Tooltip
      cursor={
        chartType === "bar"
          ? { fill: "var(--chart-cursor-fill)" }
          : { stroke: "var(--chart-cursor-stroke)" }
      }
      contentStyle={tooltipStyle}
      labelStyle={labelStyle}
      labelFormatter={(value) => dayLabel(String(value))}
      formatter={(value, name) => [Number(value), playerName(name)]}
    />
  );
  const bucketTooltip = (
    <Tooltip
      contentStyle={tooltipStyle}
      labelStyle={labelStyle}
      formatter={(value, name) => [Number(value), playerName(name)]}
    />
  );

  return (
    <div className="h-[220px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        {chartType === "bar" ? (
          <BarChart data={points} margin={margin}>
            {grid}
            {xAxis}
            {yAxis}
            {tooltip}
            <Bar
              dataKey="returning"
              stackId="players"
              fill={primary}
              fillOpacity={0.85}
              isAnimationActive={false}
            />
            <Bar
              dataKey="newPlayers"
              stackId="players"
              fill={secondary}
              fillOpacity={0.85}
              radius={[2, 2, 0, 0]}
              isAnimationActive={false}
            />
          </BarChart>
        ) : chartType === "line" ? (
          <LineChart data={points} margin={margin}>
            {grid}
            {xAxis}
            {yAxis}
            {tooltip}
            <Line
              type={curve}
              dataKey="returning"
              stroke={primary}
              strokeWidth={1.8}
              dot={false}
              isAnimationActive={false}
            />
            <Line
              type={curve}
              dataKey="newPlayers"
              stroke={secondary}
              strokeWidth={1.8}
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        ) : chartType === "donut" ? (
          <PieChart>
            {bucketTooltip}
            <Pie
              data={donutData}
              dataKey="value"
              nameKey="name"
              innerRadius={48}
              outerRadius={82}
              paddingAngle={2}
              stroke="none"
              isAnimationActive={false}
            >
              {donutData.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
          </PieChart>
        ) : chartType === "radar" ? (
          <RadarChart data={radarData} outerRadius="72%">
            {chartGrid && <PolarGrid stroke="var(--chart-grid)" />}
            <PolarAngleAxis
              dataKey="day"
              tick={{ fill: "var(--chart-tick)", fontSize: 9 }}
            />
            <PolarRadiusAxis
              allowDecimals={false}
              tick={{ fill: "var(--chart-tick)", fontSize: 8 }}
              axisLine={false}
              tickLine={false}
              width={28}
            />
            {bucketTooltip}
            <Radar
              dataKey="returning"
              name="returning"
              stroke={primary}
              fill={primary}
              fillOpacity={0.28}
              isAnimationActive={false}
            />
            <Radar
              dataKey="newPlayers"
              name="newPlayers"
              stroke={secondary}
              fill={secondary}
              fillOpacity={0.22}
              isAnimationActive={false}
            />
          </RadarChart>
        ) : (
          <AreaChart data={points} margin={margin}>
            <defs>
              <linearGradient id="growth-returning" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={primary} stopOpacity={0.35} />
                <stop offset="100%" stopColor={primary} stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="growth-new" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={secondary} stopOpacity={0.35} />
                <stop offset="100%" stopColor={secondary} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            {grid}
            {xAxis}
            {yAxis}
            {tooltip}
            <Area
              type={curve}
              dataKey="returning"
              stackId="players"
              stroke={primary}
              strokeWidth={1.6}
              fill="url(#growth-returning)"
              dot={false}
              isAnimationActive={false}
            />
            <Area
              type={curve}
              dataKey="newPlayers"
              stackId="players"
              stroke={secondary}
              strokeWidth={1.6}
              fill="url(#growth-new)"
              dot={false}
              isAnimationActive={false}
            />
          </AreaChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
