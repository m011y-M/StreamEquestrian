const paths = {
  home: "M3 11 12 3l9 8M5 10v10h5v-6h4v6h5V10",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14m5 12 5 5",
  users: "M9 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8M2 20c0-7 14-7 14 0M16 5a3 3 0 0 1 0 6m2 3c3 1 4 3 4 6",
  calendar: "M4 5h16v16H4zM4 10h16M8 2v5m8-5v5M8 14h1m3 0h1m3 0h1M8 17h1m3 0h1",
  cap: "m2 9 10-5 10 5-10 5zM6 11v6c3 3 9 3 12 0v-6",
  media: "M3 4h18v13H3zM10 8l5 3-5 3zM8 21h8",
  chat: "M12 4c-12 0-11 13-5 14l-2 3 6-3c13 1 14-14 1-14",
  bookmark: "M6 3h12v18l-6-5-6 5z",
  bell: "M6 17V10a6 6 0 0 1 12 0v7l2 1H4zM10 21h4",
  polo: "M4 4l15 15M20 4 5 19M2 6l4-4m12 0 4 4M3 17l4 4m10 0 4-4",
  jump: "M3 3v18M21 3v18M3 7h18M3 12h18M3 17h18M8 7v10m8-10v10",
  flag: "M2 21h20M4 21l11-7h5v7M14 14V3l6 3-6 3",
  shoe: "M7 3C1 10 3 21 12 21S23 10 17 3h-3c6 6 4 14-2 14S4 9 10 3z",
  horse: "M3 19c3-9 7-12 12-12l1-4 2 5 4 8-3 2-4-5c-3 0-3 3-3 7M15 7c-5-2-9 1-10 5",
  mountain: "m2 19 7-13 5 9 3-5 5 9M7 10l2 2 2-2",
  plus: "M12 4v16M4 12h16",
};
export type IconName = keyof typeof paths;
export default function Icon({ name, size = 26 }: { name: IconName; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}
