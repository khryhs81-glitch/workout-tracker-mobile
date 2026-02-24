import React, { useMemo, useState } from "react";
import { View, Text } from "react-native";
import Svg, { Path, Circle, Line, Text as SvgText } from "react-native-svg";
import { colors } from "../theme";

function clamp(n, a, b) {
  return Math.max(a, Math.min(b, n));
}

export default function LineChart({
  title,
  data = [],
  labels = [],
  height = 190,
  valueFormatter = (v) => String(v),
  subtitle,
}) {
  const [width, setWidth] = useState(0);

  const prepared = useMemo(() => {
    const clean = (data || []).map((x) => (Number.isFinite(Number(x)) ? Number(x) : null));
    const points = clean.filter((x) => x !== null);
    const min = points.length ? Math.min(...points) : 0;
    const max = points.length ? Math.max(...points) : 1;
    return { clean, min, max };
  }, [data]);

  const hasData = (prepared.clean || []).some((x) => x !== null);

  const padding = { left: 44, right: 10, top: 12, bottom: 34 };
  const w = width;
  const h = height;
  const plotW = Math.max(10, w - padding.left - padding.right);
  const plotH = Math.max(10, h - padding.top - padding.bottom);

  const { min, max } = prepared;
  const safeMin = min === max ? min - 1 : min;
  const safeMax = min === max ? max + 1 : max;

  const n = prepared.clean.length;

  const getXY = (i, v) => {
    const x = padding.left + (n <= 1 ? plotW / 2 : (plotW * i) / (n - 1));
    const t = (Number(v) - safeMin) / (safeMax - safeMin);
    const y = padding.top + (1 - clamp(t, 0, 1)) * plotH;
    return { x, y };
  };

  const pathD = useMemo(() => {
    if (!hasData || n === 0) return "";
    let d = "";
    let started = false;

    for (let i = 0; i < n; i++) {
      const v = prepared.clean[i];
      if (v === null) continue;
      const { x, y } = getXY(i, v);
      if (!started) {
        d += `M ${x} ${y}`;
        started = true;
      } else {
        d += ` L ${x} ${y}`;
      }
    }
    return d;
  }, [hasData, n, prepared.clean, width]);

  const lastIndex = useMemo(() => {
    for (let i = n - 1; i >= 0; i--) if (prepared.clean[i] !== null) return i;
    return -1;
  }, [prepared.clean, n]);

  const lastPoint = useMemo(() => {
    if (lastIndex < 0) return null;
    return getXY(lastIndex, prepared.clean[lastIndex]);
  }, [lastIndex, prepared.clean, width]);

  const yMinLabel = valueFormatter(safeMin);
  const yMaxLabel = valueFormatter(safeMax);

  const xLabelIndices = useMemo(() => {
    if (!labels || labels.length === 0) return [];
    if (labels.length <= 3) return [...labels.keys()];
    return [0, Math.floor((labels.length - 1) / 2), labels.length - 1];
  }, [labels]);

  return (
    <View
      style={{
        backgroundColor: colors.card,
        borderColor: colors.border,
        borderWidth: 1,
        borderRadius: 18,
        padding: 14,
        gap: 8,
      }}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width - 28)}
    >
      <View style={{ gap: 2 }}>
        <Text style={{ color: colors.text, fontSize: 16, fontWeight: "800" }}>{title}</Text>
        {subtitle ? <Text style={{ color: colors.muted }}>{subtitle}</Text> : null}
      </View>

      <View style={{ height }}>
        {w <= 0 ? null : (
          <Svg width={w} height={h}>
            <Line
              x1={padding.left}
              y1={padding.top + plotH}
              x2={padding.left + plotW}
              y2={padding.top + plotH}
              stroke={colors.border}
              strokeWidth={1}
            />

            <SvgText x={4} y={padding.top + 10} fill={colors.muted} fontSize="10">
              {yMaxLabel}
            </SvgText>
            <SvgText x={4} y={padding.top + plotH} fill={colors.muted} fontSize="10">
              {yMinLabel}
            </SvgText>

            {hasData ? (
              <>
                <Path d={pathD} stroke={colors.primary} strokeWidth={2.5} fill="none" />
                {lastPoint ? <Circle cx={lastPoint.x} cy={lastPoint.y} r={4} fill={colors.success} /> : null}
              </>
            ) : (
              <SvgText x={padding.left} y={padding.top + 18} fill={colors.muted} fontSize="12">
                No data yet
              </SvgText>
            )}

            {(xLabelIndices || []).map((idx) => {
              const label = labels[idx];
              if (!label) return null;
              const x = padding.left + (n <= 1 ? plotW / 2 : (plotW * idx) / (n - 1));
              return (
                <SvgText
                  key={idx}
                  x={x}
                  y={h - 10}
                  fill={colors.muted}
                  fontSize="10"
                  textAnchor="middle"
                >
                  {label}
                </SvgText>
              );
            })}
          </Svg>
        )}
      </View>
    </View>
  );
}
