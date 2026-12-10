'use client';

import { useEffect, useId, useRef, useState } from 'react';

import styles from './studentDashboard.module.css';

const HEIGHT = 260;
const PAD = { top: 30, right: 28, bottom: 34, left: 46 };

// Single-series rank line. The y-axis is inverted: rank 1 is at the top, so "up" on the chart always means better.
export default function RankChart({ points, total }) {
  const wrapRef = useRef(null);
  const [width, setWidth] = useState(460);
  const uid = useId();

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const update = () => setWidth(Math.max(240, Math.round(el.clientWidth)));
    update();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const ranks = points.map((p) => p.rank);
  const lo = Math.floor((Math.min(...ranks) - 2) / 10) * 10; // e.g. 14 → 10
  const hi = Math.ceil((Math.max(...ranks) + 2) / 10) * 10; // e.g. 31 → 40
  const plotW = width - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const x = (i) => PAD.left + (points.length === 1 ? plotW / 2 : (i / (points.length - 1)) * plotW);
  const y = (rank) => PAD.top + ((rank - lo) / (hi - lo)) * plotH; // small rank → small y → top

  const ticks = [];
  for (let t = Math.max(lo, 10); t <= hi; t += 10) ticks.push(t);

  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)} ${y(p.rank).toFixed(1)}`).join(' ');
  const last = points[points.length - 1];
  const lastIdx = points.length - 1;
  const summary = points.map((p) => `${p.label}: rank ${p.rank}`).join('; ');

  return (
    <div ref={wrapRef} className={styles.chartWrap}>
      <svg
        width={width}
        height={HEIGHT}
        viewBox={`0 0 ${width} ${HEIGHT}`}
        role="img"
        aria-labelledby={`${uid}-t ${uid}-d`}
        className={styles.chartSvg}
      >
        <title id={`${uid}-t`}>Combined Maths rank over the last {points.length} papers</title>
        <desc id={`${uid}-d`}>
          {summary} (out of {total} students). A lower rank number is better.
        </desc>

        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke="#e3e9f5" strokeWidth="1" />
            <text x={PAD.left - 10} y={y(t) + 4} textAnchor="end" fontSize="12" fill="#5b6788">
              #{t}
            </text>
          </g>
        ))}

        {points.map((p, i) => (
          <text key={p.label} x={x(i)} y={HEIGHT - 10} textAnchor="middle" fontSize="12" fill="#5b6788">
            {p.label}
          </text>
        ))}

        <path d={path} fill="none" stroke="#154093" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />

        {points.map((p, i) => (
          <circle key={p.label} cx={x(i)} cy={y(p.rank)} r={i === lastIdx ? 5 : 3.5} fill="#154093" />
        ))}
        <circle cx={x(lastIdx)} cy={y(last.rank)} r="9" fill="none" stroke="#154093" strokeOpacity="0.25" strokeWidth="2" />

        <text
          x={x(lastIdx)}
          y={y(last.rank) - 16}
          textAnchor="middle"
          fontSize="13"
          fontWeight="700"
          fill="#154093"
          fontFamily="Lexend, system-ui, sans-serif"
        >
          #{last.rank}
        </text>
      </svg>
    </div>
  );
}
