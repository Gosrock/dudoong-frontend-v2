import * as s from './QrCheckIn.css';

type GuideArt = { size: number; stroke: number; paths: readonly string[] };

/** 네 모서리 경로 — Figma "스캔 가이드"를 SVG로 받은 값 그대로(왼쪽 위부터 시계 방향) */
const GUIDE = {
  /** 모바일 `1360:13502` */
  mobile: {
    size: 180,
    stroke: 3,
    paths: [
      'M1.5 30V13.5C1.5 5.5 5.5 1.5 13.5 1.5H30',
      'M150 1.5H166.5C174.5 1.5 178.5 5.5 178.5 13.5V30',
      'M178.5 150V166.5C178.5 174.5 174.5 178.5 166.5 178.5H150',
      'M30 178.5H13.5C5.5 178.5 1.5 174.5 1.5 166.5V150',
    ],
  },
  /** PC `1352:31250` */
  desktop: {
    size: 250,
    stroke: 4,
    paths: [
      'M1.38892 41.6667V12.5C1.38892 5.09259 5.09262 1.38889 12.5 1.38889H41.6667',
      'M208.333 1.38889H237.5C244.907 1.38889 248.611 5.09259 248.611 12.5V41.6667',
      'M248.611 208.333V237.5C248.611 244.907 244.907 248.611 237.5 248.611H208.333',
      'M41.6667 248.611H12.5C5.09262 248.611 1.38892 244.907 1.38892 237.5V208.333',
    ],
  },
  /** 전체화면 모바일 `1359:399` */
  mobileFull: {
    size: 240,
    stroke: 4,
    paths: [
      'M2 40V18C2 7.33333 7.33333 2 18 2H40',
      'M200 2H222C232.667 2 238 7.33333 238 18V40',
      'M238 200V222C238 232.667 232.667 238 222 238H200',
      'M40 238H18C7.33333 238 2 232.667 2 222V200',
    ],
  },
  /** 전체화면 PC `1352:31243` */
  desktopFull: {
    size: 360,
    stroke: 4,
    paths: [
      'M2 60V18C2 7.33333 7.33333 2 18 2H60',
      'M300 2H342C352.667 2 358 7.33333 358 18V60',
      'M358 300V342C358 352.667 352.667 358 342 358H300',
      'M60 358H18C7.33333 358 2 352.667 2 342V300',
    ],
  },
} satisfies Record<string, GuideArt>;

function Corners({ art, className }: { art: GuideArt; className: string }) {
  return (
    <svg
      className={className}
      width={art.size}
      height={art.size}
      viewBox={`0 0 ${art.size} ${art.size}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={art.stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {art.paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

/** 스캔 가이드 네 모서리(`1360:13502` — 흰 꺾쇠). 꾸밈 */
export function ScanGuide({ fullscreen, raised }: { fullscreen: boolean; raised: boolean }) {
  const className = [s.guide, fullscreen && s.guideFullscreen, raised && s.guideRaised]
    .filter(Boolean)
    .join(' ');
  return (
    <div className={className} data-raised={raised || undefined} aria-hidden>
      <Corners art={fullscreen ? GUIDE.mobileFull : GUIDE.mobile} className={s.guideMobile} />
      <Corners art={fullscreen ? GUIDE.desktopFull : GUIDE.desktop} className={s.guideDesktop} />
    </div>
  );
}
