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
import type { HistoryPoint, RangeKey } from "@/lib/servers";
import { formatBytes, formatDateTime, formatNumber, formatTime } from "@/lib/format";
import { useSitePreferences } from "./site-preferences";

type Metric = "players" | "tps" | "mspt" | "ram" | "cpu" | "disk";

const METRICS: Record<
  Metric,
  {
    key: keyof HistoryPoint;
    label: string;
    color: string;
    format: (value: number) => string;
    domain?: [number | "auto", number | "auto"];
  }
> = {
  players: {
    key: "players",
    label: "Players",
    color: "var(--chart-players)",
    format: (value) => formatNumber(value, 0),
    domain: [0, "auto"],
  },
  tps: {
    key: "tps1",
    label: "TPS",
    color: "#34d399",
    format: (value) => formatNumber(value, 2),
    domain: [0, 20],
  },
  mspt: {
    key: "mspt",
    label: "MSPT",
    color: "#fbbf24",
    format: (value) => formatNumber(value, 1),
  },
  ram: {
    key: "ramUsed",
    label: "Memory",
    color: "#60a5fa",
    format: (value) => formatBytes(value),
  },
  cpu: {
    key: "cpu",
    label: "CPU",
    color: "#c084fc",
    format: (value) => `${formatNumber(value, 0)}%`,
    domain: [0, 100],
  },
  disk: {
    key: "diskUsed",
    label: "Disk",
    color: "#f472b6",
    format: (value) => formatBytes(value),
  },
};

type Bucket = { name: string; value: number };

function bucketSeries(
  data: HistoryPoint[],
  key: keyof HistoryPoint,
  range: RangeKey,
  maxBuckets = 4,
): Bucket[] {
  if (data.length === 0) {
    return [];
  }
  const size = Math.ceil(data.length / Math.min(maxBuckets, data.length));
  const buckets: Bucket[] = [];
  for (let index = 0; index < data.length; index += size) {
    const slice = data.slice(index, index + size);
    const total = slice.reduce((sum, point) => sum + (Number(point[key]) || 0), 0);
    const ts = Number(slice[0].ts);
    const name = range === "7d" ? formatDateTime(ts).split(",")[0] : formatTime(ts);
    buckets.push({ name, value: total / slice.length });
  }
  return buckets;
}

export function HistoryChart({
  data,
  metric,
  range,
}: {
  data: HistoryPoint[];
  metric: Metric;
  range: RangeKey;
}) {
  const { chartType, chartGrid, smoothCurves } = useSitePreferences();
  const config = METRICS[metric];
  const gradientId = `gradient-${metric}`;
  const curve = smoothCurves ? "monotone" : "linear";
  const tickFormatter = (value: number) =>
    range === "7d" ? formatDateTime(value).split(",")[0] : formatTime(value);
  const sliceColors = [config.color, "#22d3ee", "#34d399", "#fbbf24", "#fb7185", "#c084fc"];
  const buckets =
    chartType === "donut" || chartType === "radar"
      ? bucketSeries(data, config.key, range, chartType === "donut" ? 4 : 6)
      : [];

  const grid = chartGrid ? <CartesianGrid stroke="var(--chart-grid)" vertical={false} /> : null;
  const xAxis = (
    <XAxis
      dataKey="ts"
      tickFormatter={tickFormatter}
      tick={{ fill: "var(--chart-tick)", fontSize: 10 }}
      axisLine={false}
      tickLine={false}
      minTickGap={28}
    />
  );
  const yAxis = (
    <YAxis
      domain={config.domain}
      tick={{ fill: "var(--chart-tick)", fontSize: 10 }}
      axisLine={false}
      tickLine={false}
      width={48}
      tickFormatter={(value) => config.format(Number(value))}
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
  const tooltip = (
    <Tooltip
      cursor={
        chartType === "bar"
          ? { fill: "var(--chart-cursor-fill)" }
          : { stroke: "var(--chart-cursor-stroke)" }
      }
      contentStyle={tooltipStyle}
      labelStyle={labelStyle}
      labelFormatter={(value) => formatDateTime(Number(value))}
      formatter={(value) => [config.format(Number(value)), config.label]}
    />
  );
  const bucketTooltip = (
    <Tooltip
      contentStyle={tooltipStyle}
      labelStyle={labelStyle}
      formatter={(value, name) => [config.format(Number(value)), String(name)]}
    />
  );

  return (
    <div className="card p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-medium text-ink-200">{config.label}</h3>
        <span className="text-[11px] text-ink-500">avg</span>
      </div>
      {data.length === 0 ? (
        <div className="grid h-[170px] place-items-center rounded-md border border-dashed border-line/10 text-xs text-ink-500">
          No samples in this range
        </div>
      ) : (
        <>
          <div className="h-[170px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              {chartType === "bar" ? (
                <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -12 }}>
                  {grid}
                  {xAxis}
                  {yAxis}
                  {tooltip}
                  <Bar
                    dataKey={config.key}
                    fill={config.color}
                    fillOpacity={0.78}
                    radius={[2, 2, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              ) : chartType === "line" ? (
                <LineChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -12 }}>
                  {grid}
                  {xAxis}
                  {yAxis}
                  {tooltip}
                  <Line
                    type={curve}
                    dataKey={config.key}
                    stroke={config.color}
                    strokeWidth={1.8}
                    dot={false}
                    isAnimationActive={false}
                  />
                </LineChart>
              ) : chartType === "donut" ? (
                <PieChart>
                  {bucketTooltip}
                  <Pie
                    data={buckets}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={34}
                    outerRadius={62}
                    paddingAngle={2}
                    stroke="none"
                    isAnimationActive={false}
                  >
                    {buckets.map((entry, index) => (
                      <Cell
                        key={`${entry.name}-${index}`}
                        fill={sliceColors[index % sliceColors.length]}
                      />
                    ))}
                  </Pie>
                </PieChart>
              ) : chartType === "radar" ? (
                <RadarChart data={buckets} outerRadius="72%">
                  {chartGrid && <PolarGrid stroke="var(--chart-grid)" />}
                  <PolarAngleAxis
                    dataKey="name"
                    tick={{ fill: "var(--chart-tick)", fontSize: 9 }}
                  />
                  <PolarRadiusAxis
                    domain={config.domain ?? [0, "auto"]}
                    tick={{ fill: "var(--chart-tick)", fontSize: 8 }}
                    axisLine={false}
                    tickLine={false}
                    width={34}
                    tickFormatter={(value) => config.format(Number(value))}
                  />
                  {bucketTooltip}
                  <Radar
                    dataKey="value"
                    name={config.label}
                    stroke={config.color}
                    fill={config.color}
                    fillOpacity={0.3}
                    isAnimationActive={false}
                  />
                </RadarChart>
              ) : (
                <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -12 }}>
                  <defs>
                    <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={config.color} stopOpacity={0.24} />
                      <stop offset="100%" stopColor={config.color} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  {grid}
                  {xAxis}
                  {yAxis}
                  {tooltip}
                  <Area
                    type={curve}
                    dataKey={config.key}
                    stroke={config.color}
                    strokeWidth={1.6}
                    fill={`url(#${gradientId})`}
                    dot={false}
                    isAnimationActive={false}
                  />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
          {chartType === "donut" && (
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-ink-500">
              {buckets.map((bucket, index) => (
                <span key={`${bucket.name}-${index}`} className="inline-flex items-center gap-1">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: sliceColors[index % sliceColors.length] }}
                  />
                  {bucket.name}
                </span>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
