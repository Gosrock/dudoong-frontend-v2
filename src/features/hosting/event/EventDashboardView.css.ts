import { globalStyle, style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { sprinkles } from '@/ui/theme/sprinkles.css';
import { desktopText, textOf } from '@/ui/theme/text-style';
import { vars } from '@/ui/theme/tokens.css';

/**
 * 공연 대시보드 — GUI Ready 등록 전 모바일 `727:23088`·`745:32167` · PC `1929:6181`~(Design Sync #333 · #334) / 등록 후 모바일 `669:2787` ·
 * PC `712:1646` 등(#321 · #327 — 2026-11-21 "컴포넌트 간격 토큰값으로 수정"). 모바일은 가운데 정렬 한 열(포스터 → 호스트 · 공연명 →
 * 본문), PC는 머리(포스터 + 정보 4줄, 아래 선) 아래 본문. 간격은 모두 토큰(32 · 24 · 16 · 12 · 8).
 */
export const page = style({ display: 'flex', flexDirection: 'column' });

/**
 * 등록 전 PC 칸 — 가운데 + 오른쪽 빈 칸(GUI `727:23210` · `1929:6181`~ — 체크리스트 묶음이 가운데 784, 오른쪽 388은 비어 있다.
 * Ready 전수조사 2026-12-06 #10 · Q279 기본안 "Ready 그대로"). 빈 칸 폭은 등록 후 일정 패널(`EventPanelLayout`)과 같은 단계
 * 286 → 335 → 388 — 등록하면 같은 자리에 패널이 들어선다. 일정 패널이 없어 `<aside>`를 두지 않는다
 */
export const prePanel = style({
  '@media': {
    [media.desktop]: { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 286px' },
    [media.desktopS]: { gridTemplateColumns: 'minmax(0, 1fr) 335px' },
    [media.desktopL]: { gridTemplateColumns: 'minmax(0, 1fr) 388px' },
  },
});

/** 읽기 전용 안내 자리 — 대시보드는 제목이 없어 머리 위에 둔다. 안내가 없으면 자리도 없다 */
export const readOnly = style({
  padding: `${vars.space[4]} ${vars.space[5]} 0`,
  selectors: { '&:empty': { padding: 0 } },
});

/** 모바일 본문 좌우 32(GUI `669:2787` 판매 · 입장 카드 · 공연 취소 x32 — 2026-11-21) */
const MOBILE_SIDE = vars.space[6];
/**
 * FIGMA-CUSTOM: 모바일 통계 카드(`669:2804` x36 · 폭 318) · 체크리스트(`727:26224`) · 유의사항(`741:31930`)은 36 — 토큰(32 · 40)에 없는 값.
 * 등록 후 묶음(32) 안에서는 4를 더한다
 */
const MOBILE_SIDE_WIDE = 36;
/** PC 묶음 안쪽 24(GUI `712:1646` 머리 · 통계 · 판매 · 체크리스트 묶음 패딩 24 — 전에는 28) */
const DESKTOP_BLOCK = vars.space[5];

/** 머리 묶음 — 머리 줄 + (취소된 공연이면) 취소 안내. PC: 패딩 24 · 오른쪽 16, 간격 24, 아래 선 #F7F7F6(GUI `712:1646` · `1912:3661`) */
export const headBlock = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
  '@media': {
    [media.desktop]: {
      gap: vars.space[5],
      padding: `${DESKTOP_BLOCK} ${vars.space[4]} ${DESKTOP_BLOCK} ${DESKTOP_BLOCK}`,
      borderBottom: `1px solid ${vars.color.surface.container}`,
    },
  },
});

/** 취소 안내 자리 — 모바일 좌우 32 · 아래 4(본문 위 8과 합쳐 12 — GUI `1912:4466`) */
export const canceledSlot = style({
  padding: `0 ${MOBILE_SIDE} ${vars.space[1]}`,
  '@media': { [media.desktop]: { padding: 0 } },
});

/**
 * 머리 줄 — 모바일: 위 16 · 가운데 정렬, 포스터 ↔ 글자 16(GUI `669:2787` 묶음 간격 16) / PC: 포스터 176 + 간격 24 + 정보
 */
export const head = style({
  position: 'relative',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: vars.space[4],
  padding: `${vars.space[4]} ${vars.space[5]} 0`,
  '@media': {
    [media.desktop]: {
      flexDirection: 'row',
      alignItems: 'stretch',
      gap: vars.space[5],
      padding: 0,
    },
  },
});

/** 등록 전 모바일 — 머리 줄 → 포스터 → 글자 24(`727:23091` 묶음 간격 24). 등록 후는 16 */
export const headPre = style({
  gap: vars.space[5],
  paddingTop: vars.space[5],
  '@media': { [media.desktop]: { paddingTop: 0 } },
});

/**
 * 포스터 — 모바일 180×254 · 모서리 10 / PC 1024~1279 120×169(GUI 1133 `680:672` — Ready 전수조사 2026-12-06 #10) ·
 * 1280~ 176×248 · 모서리 9.8(GUI `727:23244` r9.78 — 값 그대로, H2), 오른쪽 위에 상태 칩
 */
export const posterBox = style({
  position: 'relative',
  flexShrink: 0,
  width: 180,
  '@media': { [media.desktop]: { width: 120 }, [media.desktopS]: { width: 176 } },
});

export const poster = style({
  display: 'block',
  width: '100%',
  // 일러스트 `<svg height>`가 비율을 덮지 않게(PC 176 폭에서 254 높이로 그려졌다)
  height: 'auto',
  aspectRatio: '180 / 254',
  borderRadius: vars.radius[3],
  '@media': {
    [media.desktop]: { aspectRatio: '120 / 169', borderRadius: 9.8 },
    [media.desktopS]: { aspectRatio: '176 / 248' },
  },
  objectFit: 'cover',
  background: vars.color.surface.imageBg,
});

/** 기본 포스터(준비중 그림) — 모바일은 모서리 0(`669:2796` · `727:23098`), PC는 `poster`와 같다 */
export const posterDefault = style({
  borderRadius: 0,
  '@media': { [media.desktop]: { borderRadius: 9.8 } },
});

/** 칩 — 포스터 안 오른쪽 위(모바일 GUI 위 15 · 오른쪽 15 → 16) */
export const posterChip = style({
  position: 'absolute',
  top: vars.space[4],
  right: vars.space[4],
  // FIGMA-CUSTOM: PC의 D-day만 아직 옛 `Concert state chip`이라 좌우 10(테두리 1 포함, `727:23210` 40×22).
  // PC "취소됨"(`1912:3661` 47)과 모바일(`669:2787` 36)은 `tag_v2` 그대로 8
  '@media': {
    [media.desktop]: { selectors: { '&&[data-color="red"]': { padding: '0 9px' } } },
  },
});

/**
 * 글자 묶음 — 모바일: 위 4 · 아래 12, 호스트 ↔ 공연명 2(GUI `669:2787` `Frame 1707480406`) / PC: 포스터 높이 안에서 세로 가운데,
 * 호스트 ↔ 공연명 4 · 공연명 ↔ 정보 16(GUI `712:1646` `Frame 1707480319` · `1707480387`)
 */
export const info = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 2,
  minWidth: 0,
  padding: `${vars.space[1]} 0 ${vars.space[3]}`,
  textAlign: 'center',
  '@media': {
    [media.desktop]: {
      alignItems: 'flex-start',
      justifyContent: 'center',
      gap: vars.space[1],
      padding: 0,
      textAlign: 'left',
    },
  },
});

/**
 * 호스트 이름 — 모바일 `Label/lg`(GUI `669:2799` · `727:23101` · `745:32176`, 16/120% 400), PC `Label/md`(14/120% 500 —
 * 2026-11-29 Design Sync #408, 전에는 `Heading/sm` 16/130% 500). `<Txt typography="labelLg">`에 PC만 덮어쓴다(분류표 H22, M-5 2026-11-08)
 */
export const hostName = style({
  '@media': {
    [media.desktop]: {
      selectors: {
        '&&': {
          ...textOf('labelMd'),
          // GUI `712:1646` 호스트 줄 opacity 0.8
          opacity: 0.8,
        },
      },
    },
  },
});

/** 공연명 — 모바일 `Title` 28(`669:2787`) / PC `Title` 24(`712:1646` · 태블릿 `680:672` — 글자 전체에 24 스타일이 걸려 있다) */
export const eventName = style(desktopText('title24'));

/** 일자·시간·장소·태그 4줄 — PC에만(모바일 GUI에는 없다). 라벨 칸 `Label/md-emphasized` + 값 칸 `Label/md`(2026-11-29 #408 — 전에는 `Heading/sm` 계열 16), 간격 12 · 줄 간격 4 */
export const facts = style({
  display: 'none',
  '@media': {
    [media.desktop]: {
      display: 'grid',
      gridTemplateColumns: 'auto minmax(0, 1fr)',
      columnGap: vars.space[3],
      rowGap: vars.space[1],
      marginTop: vars.space[3],
      marginBlockEnd: 0,
      // 공연명 ↔ 정보 16(GUI `Frame 1707480387` 간격 16) — info 간격 4 + 12
    },
  },
});

/** 체크리스트 자리 — 모바일 위 24 · 좌우 36(GUI `727:26224`) / PC 패딩 24(`1929:6181`) */
export const checklistWrap = style({
  padding: `${vars.space[5]} ${MOBILE_SIDE_WIDE}px 0`,
  '@media': {
    [media.desktop]: { padding: DESKTOP_BLOCK },
  },
});

/** `필수 체크리스트`(DS `627:1799`) — 배경 #F7F7F6, 모서리 20, 패딩 위아래 24 · 좌우 20(값 그대로 — H2), 간격 8 */
export const checklist = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
  padding: `${vars.space[5]} 20px`,
  borderRadius: vars.radius[6],
  background: vars.color.surface.container,
});

export const checkRows = style([
  sprinkles({ listStyle: 'none' }),
  {
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[1],
    margin: 0,
    padding: `${vars.space[3]} 0`,
  },
]);

/** 행 — 위아래 4, 체크 20 + 간격 14(→12) + 글자 `Label/md`, 오른쪽 ›(모바일은 줄 끝, PC는 글자 옆) */
export const checkRow = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  padding: `${vars.space[1]} 0`,
  color: vars.color.text.primaryLabel,
  textDecoration: 'none',
  borderRadius: vars.radius[2],
});

/**
 * › — 20 칸 · Neutral 400(GUI `1929:6181` · `727:23088` `ic` #8E8D89 — Ready 전수조사 2026-12-06 #10, 전에는 글자색).
 * PC는 글자 바로 옆(GUI 글자 ↔ › 0 — 행 간격 12를 되돌린다)
 */
export const checkChevron = style({
  display: 'inline-flex',
  flexShrink: 0,
  color: vars.color.surface.strongBorder,
  '@media': { [media.desktop]: { marginInlineStart: `calc(-1 * ${vars.space[3]})` } },
});

export const checkLabel = style({
  flex: '1 1 auto',
  '@media': { [media.desktop]: { flex: '0 1 auto' } },
});

/**
 * 체크 표시 — DS `Box` `type=no fill`(`CheckboxMark shape="none"`, Design Sync #401 — 2026-11-29 모바일 `727:23088` · `745:32167` ·
 * PC `1929:*` 모두 DS `필수 체크리스트`가 바뀜). 꺼짐 회색 ✓ · 켜짐 검정 ✓. 행 안 자리만 정한다
 */
export const checkMark = style({ flexShrink: 0 });

/**
 * 유의사항 — 아이콘 16(칸 20) + 간격 12. 모바일: 위 24(묶음 사이 12 + 위 12) · 좌우 36 · 아래 24(GUI `669:2787` · `727:23088` `AL`),
 * PC: 위 12 · 좌우 24 · 아래 24(등록 전 `1929:6181`)
 */
export const notice = style({
  display: 'flex',
  gap: vars.space[3],
  padding: `${vars.space[5]} ${MOBILE_SIDE_WIDE}px`,
  '@media': {
    [media.desktop]: { padding: `${vars.space[3]} ${DESKTOP_BLOCK} ${DESKTOP_BLOCK}` },
  },
});

/** 등록 후 유의사항 — 모바일은 본문 묶음 안(좌우 4 → 화면 36 · 위 12) / PC 오른쪽 0(GUI `712:1646` `AL` 12 · 0 · 24 · 24) */
export const registeredNotice = style({
  padding: `${vars.space[3]} ${vars.space[1]} ${vars.space[5]}`,
  '@media': {
    [media.desktop]: { padding: `${vars.space[3]} 0 ${DESKTOP_BLOCK} ${DESKTOP_BLOCK}` },
  },
});

export const noticeIcon = style({
  display: 'inline-flex',
  flexShrink: 0,
  width: 20,
  height: 20,
  alignItems: 'center',
  justifyContent: 'center',
});
globalStyle(`${noticeIcon} > svg`, { width: 16, height: 16 });

// ─── 등록 후(P13a-V) — GUI `669:2787`(모바일) · `712:1646`(1440) 등 ───

/** 모바일: 본문 묶음(위 8 · 좌우 32 · 간격 12 — GUI `669:2787` `Frame 1707480325`) / PC: 묶음마다 패딩 */
export const registered = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  padding: `${vars.space[2]} ${MOBILE_SIDE} 0`,
  '@media': { [media.desktop]: { gap: 0, padding: 0 } },
});

/** 통계 불러오기 실패(GUI `1887:2382` PC 패딩 24 · `1913:36842` 모바일) — 문구 + [다시 시도] 가운데 */
export const statsState = style({
  '@media': { [media.desktop]: { padding: DESKTOP_BLOCK } },
});

/**
 * 통계 카드 — 모바일 2×2(줄 사이 12 · 칸 사이 8 · 묶음 안 좌우 4 → 화면 36 — GUI `669:2787`), PC 한 줄 4개(패딩 24 · 간격 16 — `712:1646`)
 */
export const stats = style([
  sprinkles({ listStyle: 'none' }),
  {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: `${vars.space[3]} ${vars.space[2]}`,
    margin: 0,
    padding: `0 ${vars.space[1]}`,
    '@media': {
      [media.desktop]: {
        gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
        gap: vars.space[4],
        padding: DESKTOP_BLOCK,
      },
    },
  },
]);

/**
 * 판매 · 입장 — 모바일 한 열(간격 12), PC 두 칸(간격 16 · 패딩 24, 위 선 #F7F7F6 — `712:1646`). 높이는 각자(입장 카드가 짧다)
 */
export const salesRow = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr)',
  alignItems: 'start',
  gap: vars.space[3],
  '@media': {
    [media.desktop]: {
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      gap: vars.space[4],
      padding: DESKTOP_BLOCK,
      borderTop: `1px solid ${vars.color.surface.container}`,
    },
  },
});

/** 유의사항 한 줄(아이콘 칸 + 글자) — 등록 후는 여백을 `registeredNotice`가 준다 */
export const noticeRow = style({ display: 'flex', gap: vars.space[3] });

/** PC 정보 값 — 글자 80%(GUI `712:1646` 값 줄 opacity 0.8) */
export const factValue = style({ margin: 0, opacity: 0.8 });

/**
 * 체크리스트 불러오는 중 — 행 자리(높이 28 · 위아래 4)에 스켈레톤 160×20 모서리 6 #DDDCDA(GUI `1929:7153`).
 * 모바일 · PC 모두 › 없음(모바일 `1913:40061` — Design Sync #515로 › 삭제, 2026-12-13)
 */
export const checkSkeleton = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  height: 28,
});

globalStyle(`${checkSkeleton} > span:first-child`, {
  borderRadius: 6,
  backgroundColor: vars.color.surface.defaultBorder,
});

/** 체크리스트 실패 — 행 자리(높이 116)에 가운데 문구 + [다시 시도](GUI `1929:7393`) */
export const checkError = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: 116,
});
/** 문구 위아래 여백은 이 자리(116)가 갖는다 — `InlineError` 기본 32를 빼야 칸이 116을 넘지 않는다 */
globalStyle(`${checkError} > div`, { paddingBlock: 0 });

/**
 * 실패 칸 [다시 시도] 글자 — `Label/sm` 12/500 검정 #141413(GUI `1929:7393` · `1913:39956` · `1887:2382` — Ready 전수조사 2026-12-06 #10).
 * FIGMA-CUSTOM: Ready 화면이 DS Button secondary 글자색(`text/secondary-label`)을 덮어씀 — 이 화면 실패 칸에서만
 */
globalStyle(`${checkError} button, ${statsState} button`, {
  color: vars.color.text.primaryLabel,
});
