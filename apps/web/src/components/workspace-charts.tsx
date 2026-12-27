"use client";

import { useState } from "react";

export function AttendanceBarChart({
  values,
  startSession = 1,
  minimum = 75,
  height = 196,
  ariaLabel = "Attendance by session",
}: {
  values: number[];
  startSession?: number;
  minimum?: number;
  height?: number;
  ariaLabel?: string;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const ticks = [100, 75, 50, 25, 0];

  return (
    <div aria-label={ariaLabel} className="w-full" role="img">
      <div className="relative flex gap-3" style={{ height }}>
        {/* Y-axis labels */}
        <div className="flex w-8 shrink-0 flex-col justify-between pb-5 text-right text-[10px] font-medium text-[#78898c] tabular-nums">
          {ticks.map((tick) => (
            <span className="leading-none" key={tick}>
              {tick}%
            </span>
          ))}
        </div>

        {/* Plot area */}
        <div className="relative flex-1 pb-5">
          {/* Horizontal gridlines */}
          <div className="pointer-events-none absolute inset-x-0 bottom-5 top-0 flex flex-col justify-between">
            {ticks.map((tick) => (
              <div
                className={`w-full border-t ${
                  tick === minimum
                    ? "border-dashed border-[#0d7c6e]/40"
                    : tick === 0
                      ? "border-[#e4e8e7]"
                      : "border-[#f0f3f2]"
                }`}
                key={tick}
              />
            ))}
          </div>

          {/* Minimum label */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-0 -translate-y-full rounded bg-[#ebf6f3] px-1.5 py-0.5 text-[9px] font-semibold text-[#096559] tabular-nums"
            style={{ bottom: `calc(${(minimum / 100)} * (100% - 20px) + 22px)` }}
          >
            {minimum}% min
          </span>

          {/* Bars */}
          <div className="relative z-10 flex h-full items-end gap-1.5 sm:gap-2.5">
            {values.map((value, index) => {
              const isLatest = index === values.length - 1;
              const isHovered = hovered === index;
              const sessionNum = startSession + index;
              const belowMin = value < minimum;
              return (
                <button
                  aria-label={`Session ${sessionNum}: ${value}%`}
                  className="group relative flex h-full min-w-0 flex-1 flex-col items-center justify-end bg-transparent p-0 outline-none"
                  key={sessionNum}
                  onBlur={() => setHovered(null)}
                  onFocus={() => setHovered(index)}
                  onMouseEnter={() => setHovered(index)}
                  onMouseLeave={() => setHovered(null)}
                  type="button"
                >
                  {isHovered ? (
                    <span className="pointer-events-none absolute -top-2 z-20 -translate-y-full whitespace-nowrap rounded-md border border-[#1a3436] bg-[#0f2426] px-2 py-1 text-[10px] font-medium text-white shadow-md tabular-nums">
                      S{sessionNum}: {value}%
                    </span>
                  ) : null}
                  <span
                    className={`w-full max-w-9 rounded-t-[5px] transition-all duration-150 ${
                      isHovered
                        ? "bg-[#096559]"
                        : isLatest
                          ? "bg-[#0d7c6e]"
                          : belowMin
                            ? "bg-[#e5c282]"
                            : "bg-[#c6e2db] group-hover:bg-[#7ec2b4]"
                    }`}
                    style={{ height: `${Math.max(4, Math.min(100, value))}%` }}
                  />
                </button>
              );
            })}
          </div>

          {/* X-axis labels */}
          <div className="absolute inset-x-0 bottom-0 flex gap-1.5 sm:gap-2.5">
            {values.map((_, index) => (
              <span
                className={`min-w-0 flex-1 text-center text-[10px] tabular-nums ${
                  index === values.length - 1 || hovered === index
                    ? "font-semibold text-[#0f2426]"
                    : "text-[#78898c]"
                }`}
                key={index}
              >
                {startSession + index}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AttendanceRing({
  percentage,
  size = 96,
  strokeWidth = 9,
  minimum = 75,
}: {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  minimum?: number;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percentage));
  const offset = circumference * (1 - clamped / 100);
  const onTrack = percentage >= minimum;

  return (
    <div
      aria-label={`${percentage}% overall attendance`}
      className="relative inline-flex shrink-0 items-center justify-center"
      role="img"
      style={{ width: size, height: size }}
    >
      <svg className="-rotate-90" height={size} viewBox={`0 0 ${size} ${size}`} width={size}>
        <circle
          cx={size / 2}
          cy={size / 2}
          fill="none"
          r={radius}
          stroke="#e9efee"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          fill="none"
          r={radius}
          stroke={onTrack ? "#0d7c6e" : "#d99026"}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          strokeWidth={strokeWidth}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[19px] font-semibold leading-none tracking-[-0.03em] text-[#0f2426] tabular-nums">
          {Math.round(percentage)}%
        </span>
        <span className="mt-0.5 text-[9px] font-medium text-[#78898c]">overall</span>
      </div>
    </div>
  );
}

export function TrendLineChart({
  labels,
  primary,
  secondary,
  primaryLabel,
  secondaryLabel,
  maxY = 100,
  ySuffix = "%",
  ariaLabel,
  primaryColor = "#0d7c6e",
  secondaryColor = "#d99026",
}: {
  labels: string[];
  primary: number[];
  secondary: number[];
  primaryLabel: string;
  secondaryLabel: string;
  maxY?: number;
  ySuffix?: string;
  ariaLabel: string;
  primaryColor?: string;
  secondaryColor?: string;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const width = 640;
  const height = 220;
  const padLeft = 40;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 32;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const xPos = (i: number) =>
    labels.length > 1 ? padLeft + (i / (labels.length - 1)) * plotW : padLeft + plotW / 2;
  const yPos = (v: number) => padTop + (1 - Math.min(maxY, Math.max(0, v)) / maxY) * plotH;

  const primaryLine = primary.map((v, i) => `${xPos(i)},${yPos(v)}`).join(" ");
  const secondaryLine = secondary.map((v, i) => `${xPos(i)},${yPos(v)}`).join(" ");
  const areaPath =
    primary.length > 0
      ? `M ${xPos(0)},${padTop + plotH} ` +
        primary.map((v, i) => `L ${xPos(i)},${yPos(v)}`).join(" ") +
        ` L ${xPos(primary.length - 1)},${padTop + plotH} Z`
      : "";

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(maxY * t));
  const gradientId = `area-${ariaLabel.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`;

  return (
    <div className="w-full">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5a6d70]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#0f2426]">
            <span
              className="inline-block size-2 rounded-full"
              style={{ backgroundColor: primaryColor }}
            />
            {primaryLabel}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-0.5 w-3 rounded-full"
              style={{ backgroundColor: secondaryColor }}
            />
            {secondaryLabel}
          </span>
        </div>
        {hovered !== null ? (
          <span className="rounded-md border border-[#e4e8e7] bg-[#f8faf9] px-2 py-0.5 text-[11px] font-medium text-[#0f2426] tabular-nums">
            {labels[hovered]} · {primary[hovered]}
            {ySuffix} vs {secondary[hovered]}
            {ySuffix}
          </span>
        ) : (
          <span className="text-[11px] text-[#78898c]">Hover points to inspect</span>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          aria-label={ariaLabel}
          className="h-auto w-full min-w-[460px]"
          role="img"
          viewBox={`0 0 ${width} ${height}`}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={primaryColor} stopOpacity="0.18" />
              <stop offset="100%" stopColor={primaryColor} stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {ticks.map((tick) => {
            const y = yPos(tick);
            return (
              <g key={tick}>
                <line
                  stroke={tick === 0 ? "#dde4e2" : "#eef2f1"}
                  strokeDasharray={tick === 0 ? undefined : "3 3"}
                  x1={padLeft}
                  x2={width - padRight}
                  y1={y}
                  y2={y}
                />
                <text
                  fill="#78898c"
                  fontSize="10"
                  textAnchor="end"
                  x={padLeft - 8}
                  y={y + 3.5}
                >
                  {tick}
                  {ySuffix}
                </text>
              </g>
            );
          })}

          {hovered !== null ? (
            <line
              stroke="#cbd5d3"
              strokeDasharray="3 3"
              x1={xPos(hovered)}
              x2={xPos(hovered)}
              y1={padTop}
              y2={padTop + plotH}
            />
          ) : null}

          <path d={areaPath} fill={`url(#${gradientId})`} />

          <polyline
            fill="none"
            points={secondaryLine}
            stroke={secondaryColor}
            strokeDasharray="4 3"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
          />
          <polyline
            fill="none"
            points={primaryLine}
            stroke={primaryColor}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.5"
          />

          {labels.map((label, i) => {
            const isHovered = hovered === i;
            return (
              <g
                className="cursor-pointer"
                key={label}
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
              >
                <rect
                  fill="transparent"
                  height={plotH + padTop}
                  width={plotW / Math.max(1, labels.length)}
                  x={xPos(i) - plotW / Math.max(1, labels.length) / 2}
                  y={0}
                />
                <circle
                  cx={xPos(i)}
                  cy={yPos(secondary[i])}
                  fill="#ffffff"
                  r={isHovered ? 4 : 2.5}
                  stroke={secondaryColor}
                  strokeWidth="2"
                />
                <circle
                  cx={xPos(i)}
                  cy={yPos(primary[i])}
                  fill={isHovered ? primaryColor : "#ffffff"}
                  r={isHovered ? 5 : 3}
                  stroke={primaryColor}
                  strokeWidth="2"
                />
                <text
                  fill={isHovered ? "#0f2426" : "#78898c"}
                  fontSize="10"
                  fontWeight={isHovered ? "600" : "400"}
                  textAnchor="middle"
                  x={xPos(i)}
                  y={height - 10}
                >
                  {label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export function SegmentedMeterBar({
  segments,
}: {
  segments: { label: string; value: number; color: string; hint?: string }[];
}) {
  const total = segments.reduce((sum, s) => sum + s.value, 0) || 100;
  return (
    <div>
      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#eef2f1]">
        {segments.map((segment) => (
          <div
            className="h-full transition-all first:rounded-l-full last:rounded-r-full"
            key={segment.label}
            style={{ width: `${(segment.value / total) * 100}%`, backgroundColor: segment.color }}
            title={`${segment.label}: ${segment.value}%`}
          />
        ))}
      </div>
      <ul className="m-0 mt-4 grid list-none gap-2.5 p-0">
        {segments.map((segment) => (
          <li className="flex items-center justify-between gap-2 text-[12px]" key={segment.label}>
            <span className="flex min-w-0 items-center gap-2 text-[#455a5d]">
              <span
                aria-hidden="true"
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: segment.color }}
              />
              <span className="truncate">{segment.label}</span>
            </span>
            <span className="shrink-0 font-semibold text-[#0f2426] tabular-nums">
              {segment.value}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
