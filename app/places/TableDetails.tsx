import { useId } from "react";

export function WalnutGrain() {
  return (
    <svg
      viewBox="0 0 900 420"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <g fill="none" stroke="currentColor">
        {Array.from({ length: 85 }, (_, index) => {
          const y = index * 5.6 - 20;
          const knot = Math.exp(-(((y - 158) / 56) ** 2));
          const wave =
            Math.sin(index * 0.42) * 2.6 + Math.cos(index * 0.15) * 3;
          return (
            <path
              key={index}
              strokeWidth={index % 7 === 0 ? 1.1 : 0.55}
              opacity={0.35 + 0.26 * Math.sin(index * 1.75)}
              d={`M-10 ${y} C115 ${y + 8 + wave},171 ${y - 9},252 ${y - wave} S355 ${y + 15 + 27 * knot},429 ${y - 4 + 7 * knot} S536 ${y - wave - 38 * knot},606 ${y - 3} S765 ${y + wave + 9},921 ${y - 5}`}
            />
          );
        })}
      </g>
    </svg>
  );
}

export function Candlepiece() {
  const id = useId().replace(/:/g, "");
  const ref = (key: string) => `url(#${id}-${key})`;
  return (
    <svg viewBox="0 0 240 115" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-gold`}>
          <stop stopColor="#6a4a29" />
          <stop offset=".25" stopColor="#b58c59" />
          <stop offset=".44" stopColor="#efcd90" />
          <stop offset=".72" stopColor="#ac7e43" />
          <stop offset="1" stopColor="#684526" />
        </linearGradient>
        <linearGradient id={`${id}-wax`}>
          <stop stopColor="#b49876" />
          <stop offset=".25" stopColor="#ead6ac" />
          <stop offset=".62" stopColor="#fff0c9" />
          <stop offset="1" stopColor="#c6a87c" />
        </linearGradient>
        <radialGradient id={`${id}-glow`}>
          <stop stopColor="#ffb145" stopOpacity=".53" />
          <stop offset=".3" stopColor="#ffd38e" stopOpacity=".14" />
          <stop offset="1" stopColor="#eba84c" stopOpacity="0" />
        </radialGradient>
        <g id={`${id}-taper`}>
          <ellipse cy=".8" rx="9" ry="2.7" fill="#291a12" opacity=".55" />
          <ellipse cy="-.6" rx="7.8" ry="2" fill={ref("gold")} />
          <path
            d="M-4-1q3-2 3-5v-4q-3-1-3-3h8q0 2-3 3v4q0 3 3 5Z"
            fill={ref("gold")}
            stroke="#af814c"
            strokeWidth=".4"
          />
          <path d="M-1.65-13-1.2-39.2q1-.7 2.4 0L1.7-13Z" fill={ref("wax")} />
          <path d="M0-39v-2" stroke="#503321" strokeWidth=".8" />
          <circle cy="-43" r="16" fill={ref("glow")} />
          <path
            d="M.2-40q-3.7-1-.2-6.4.4-.8.4-1.4 3.6 6.6-.2 7.8"
            fill="#f9ba58"
          />
          <path d="M.1-40q-1.5-1 .2-4.5 1.6 3.8-.2 4.5" fill="#fff4d2" />
        </g>
        <g id={`${id}-leaf`}>
          <path d="M0 0Q4-7 10-5 7 1 0 0Z" fill="#6b6843" />
          <path d="M1-.5 8-4" fill="none" stroke="#aaa072" strokeWidth=".45" />
        </g>
        <g id={`${id}-rose`}>
          <path
            d="M-5 1q-4-3-1-6 2-3 5-1 4-3 6 1 4 2 2 5 0 4-5 4-4 2-7-3Z"
            fill="#883e44"
            stroke="#9d5556"
            strokeWidth=".6"
          />
          <path
            d="M-3-2q3-4 6-1 3 3-1 5-4 2-5-1m1-3q4-2 5 1t-3 1"
            fill="none"
            stroke="#c07976"
            strokeWidth=".85"
          />
        </g>
      </defs>
      <g fill="none" stroke="#a08f62" strokeWidth=".8" opacity=".82">
        <path d="M25 82q33-19 68-8 36 11 67-1 29-11 55-3M56 74q-11-8-17-7m93 12q17 7 30 6m24-15q9-8 16-8" />
      </g>
      {Array.from({ length: 21 }, (_, i) => {
        const x = 27 + i * 8.8,
          y = 75 + 5 * Math.cos(i * 0.56);
        return (
          <use
            key={i}
            href={`#${id}-leaf`}
            transform={`translate(${x} ${y}) rotate(${i % 2 ? -22 : 151}) scale(${0.78 + 0.22 * Math.sin(i * 2.2)})`}
          />
        );
      })}
      <use href={`#${id}-taper`} transform="translate(99 74) scale(1.02)" />
      <use
        href={`#${id}-taper`}
        transform="translate(144 70) scale(.94 1.18)"
      />
      <use
        href={`#${id}-rose`}
        transform="translate(64 72) rotate(12) scale(.72)"
      />
      <use
        href={`#${id}-rose`}
        transform="translate(77 76) rotate(41) scale(.85)"
      />
      <use
        href={`#${id}-rose`}
        transform="translate(109 79) rotate(22) scale(.64)"
      />
      <use
        href={`#${id}-rose`}
        transform="translate(126 82) rotate(56) scale(1.1)"
      />
      <use href={`#${id}-rose`} transform="translate(153 75) scale(.8)" />
      <use
        href={`#${id}-rose`}
        transform="translate(173 69) rotate(58) scale(.78)"
      />
      <use href={`#${id}-taper`} transform="translate(120 89) scale(.85 .83)" />
    </svg>
  );
}

export function Setting() {
  return (
    <svg
      viewBox="0 0 100 80"
      aria-hidden="true"
      focusable="false"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <ellipse cx="51" cy="43" rx="25.5" ry="22" fill="#271916" opacity=".42" />
      <ellipse
        cx="50"
        cy="40"
        rx="25"
        ry="21.5"
        fill="#6e4e3f"
        stroke="#b2916a"
        strokeWidth=".9"
      />
      <ellipse
        cx="50"
        cy="40"
        rx="23.4"
        ry="20"
        fill="#684d42"
        stroke="#947862"
        strokeWidth=".65"
      />
      <ellipse
        cx="50"
        cy="40"
        rx="18.9"
        ry="15.8"
        stroke="#c0a07a"
        opacity=".65"
        strokeWidth=".8"
      />
      <path
        d="m36 47 18-19 8 6-17 18Z"
        fill="#71343c"
        stroke="#ac766e"
        strokeWidth=".7"
      />
      <path d="m39 45 13-13m-5 16 11-12" stroke="#a36360" strokeWidth=".55" />
      <path d="m44.3 39 8 6.3 1.4-1.7-8-6.4Z" fill="#b39469" />
      <g stroke="#c7af8e" strokeWidth="1.2">
        <path d="M18 59V36m-2-12.5v9q.2 3.5 2 3.5t2-3.5v-9M18 24v10" />
        <path d="M82 59V24q-3.4 1.4-3.4 13.3v1.3H82" />
      </g>
    </svg>
  );
}
