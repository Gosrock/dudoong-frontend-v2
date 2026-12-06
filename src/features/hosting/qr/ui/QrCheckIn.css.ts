import { globalStyle, style, styleVariants } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { vars } from '@/ui/theme/tokens.css';
import { typographySpecs } from '@/ui/theme/typography.css';

/**
 * QR 체크인 — **GUI 근거**(P13b-GUI, Design Sync #215~#234). 모바일 `1360:13479`(390) · 데스크탑 `1352:30715`(1440)을
 * 같은 DOM에 CSS로 나눈다(1024부터 PC, patterns §1). 값은 Ready 프레임에서 잰 것을 토큰으로.
 *
 * FIGMA-CUSTOM: 통계 칸 · 카메라 자리 · 결과 카드 · 티켓 번호 결과 카드 · 카메라 상태 안내(gui `1360:13486` 등 "전체 티켓"
 * · `1360:13501` "카메라_결과" · `1362:1295` "QR 결과 카드" · `1368:4838` "티켓 번호 결과 카드" · `1360:23233` "QR 체크인_카메라"
 * · `1360:25870` "QR 체크인_불가") 커스텀 → 이 파일. 모두 GUI 파일의 로컬 컴포넌트 · 직접 그린 상자(DS 아님 — R1 화면대로).
 * 결과 카드 둘은 DS 후보(design-system §3)
 */

/* ── 본문 ─────────────────────────────────────────── */

/** 본문 — 모바일 위 12 · 좌우 24 · 사이 16(`1360:13484`), PC 위아래 28 · 좌우 24 · 사이 20(`1352:30743`) */
export const page = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
  width: '100%',
  boxSizing: 'border-box',
  padding: `${vars.space[3]} ${vars.space[5]} ${vars.space[6]}`,
  '@media': {
    [media.desktop]: {
      gap: 20,
      padding: `28px ${vars.space[5]}`,
    },
  },
});

/** PC만 — 모바일은 헤더 제목("QR 체크인 ▾")이 대신한다. PC 제목 아래 24(`1352:30744` 아래 패딩) + 사이 20 */
export const desktopTitle = style({
  margin: 0,
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  '@media': {
    [media.desktop]: {
      position: 'static',
      width: 'auto',
      height: 'auto',
      overflow: 'visible',
      clip: 'auto',
      paddingBottom: vars.space[5],
    },
  },
});

/* ── 통계 ─────────────────────────────────────────── */

/** 모바일 사이 8(`1360:13485`), PC 12(`1352:30747`) */
export const statGrid = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
  gap: vars.space[2],
  margin: 0,
  '@media': { [media.desktop]: { gap: vars.space[3] } },
});

/** 회색 칸(r20) — 라벨 위 · 숫자 아래 · 가운데, 모바일 16/12 · PC 24/16, 사이 8 */
export const statBox = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: vars.space[2],
  padding: `${vars.space[4]} ${vars.space[3]}`,
  borderRadius: vars.radius[6],
  background: vars.color.surface.container,
  margin: 0,
  '@media': { [media.desktop]: { padding: `${vars.space[5]} ${vars.space[4]}` } },
});

export const statValue = style({ margin: 0 });

/** 숫자 — 모바일 `Heading/md2 - emphasized`(18), PC `Heading/lg - emphasized`(24) */
export const statNumber = style({
  '@media': {
    [media.desktop]: {
      fontSize: typographySpecs.headingLgEmphasized.size,
      lineHeight: typographySpecs.headingLgEmphasized.lineHeight,
    },
  },
});

/** 막대 12h r6(`1360:13496`) */
export const track = style({
  position: 'relative',
  height: vars.space[3],
  overflow: 'hidden',
  borderRadius: 6,
  background: vars.color.surface.defaultBorder,
});

export const fill = style({
  position: 'absolute',
  insetBlock: 0,
  left: 0,
  background: vars.color.brand.primary,
});

/* ── 탭 + 카메라 / QR 자리 ─────────────────────────── */

export const panel = style({ display: 'flex', flexDirection: 'column' });

/**
 * 카메라 / QR 자리 — 모바일 342×400 · PC 1124×442, r24(`1360:13501` · `1352:30763`). 카메라가 나오면 검정(`background/dark`),
 * 켜는 중 · 실패 · 막힘 · 관객 QR은 회색(`background/grey` — `1360:23233` · `1360:25870` · `1360:25934`)
 */
export const stage = style({
  position: 'relative',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  width: '100%',
  height: 400,
  overflow: 'hidden',
  boxSizing: 'border-box',
  borderRadius: vars.radius[7],
  background: vars.color.background.grey,
  '@media': { [media.desktop]: { height: 442 } },
});

export const stageDark = style({ background: vars.color.background.darkFixed });

/**
 * 전체화면 — 셸 · 상단 바를 덮는다(`1359:398` 모바일 · `1352:30986` PC · 관객 `1360:27107`). 뒤로가기 · [✕]로 닫는다
 */
export const stageFullscreen = style({
  position: 'fixed',
  inset: 0,
  zIndex: vars.zIndex.modal,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  overflow: 'hidden',
  // 덮은 채로 끌어도 뒤 문서가 스크롤 · 고무줄 되지 않게(이슈 #95) — 탭(버튼)은 그대로 된다
  touchAction: 'none',
  overscrollBehavior: 'none',
  background: vars.color.background.grey,
});

/**
 * 자리 오른쪽 위 흰 원 버튼 — 전체화면 전환(⤢) · 닫기(✕). 모바일 44(위 · 오른쪽 16 — `1360:25996`), PC 56(24 — `1349:797`
 * DS Button Secondary round 56). 전체화면 닫기는 모바일 44(`1359:404`) · PC 56 위 · 오른쪽 36(`1352:30986`)
 */
export const cornerButton = style({
  position: 'absolute',
  top: vars.space[4],
  right: vars.space[4],
  zIndex: 3,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 44,
  height: 44,
  padding: 0,
  border: 'none',
  borderRadius: vars.radius.full,
  background: vars.color.background.normal,
  color: vars.color.text.primary,
  cursor: 'pointer',
  selectors: {
    '&:hover': { background: vars.color.surface.container },
    '&:focus-visible': { outline: `2px solid ${vars.color.brand.primary}`, outlineOffset: 2 },
  },
  '@media': {
    [media.desktop]: { top: vars.space[5], right: vars.space[5], width: 56, height: 56 },
  },
});

/** 전체화면의 [✕] — 안전 영역(모바일 상태 표시줄) 아래 12(`1359:404` y59 = 상태 바 47 + 12), PC 36 */
export const cornerButtonFullscreen = style({
  top: `calc(env(safe-area-inset-top, 0px) + ${vars.space[3]})`,
  '@media': { [media.desktop]: { top: 36, right: 36 } },
});

/* ── 카메라 ───────────────────────────────────────── */

export const scannerContainer = style({ position: 'absolute', inset: 0 });
globalStyle(`${scannerContainer} video`, { width: '100%', height: '100%', objectFit: 'cover' });
export const scannerVideo = style({ width: '100%', height: '100%', objectFit: 'cover' });

/**
 * 스캔 가이드(네 모서리, `1360:13502`) — 모바일 180 · PC 250, 전체화면 240(`1359:399`) · PC 360(`1352:30986`).
 * 흰 선 3 · 모서리 둥근 꺾쇠. 라이브러리의 파인더 대신 Figma 모양을 그린다.
 * 자리 위에서 64(카메라 자리 패딩 — 모바일 `1360:13502` y383 · PC `1352:31250` y453, 둘 다 자리 + 64)
 */
export const guide = style({
  position: 'absolute',
  top: 64,
  left: '50%',
  zIndex: 1,
  width: 180,
  height: 180,
  transform: 'translateX(-50%)',
  pointerEvents: 'none',
  '@media': { [media.desktop]: { width: 250, height: 250 } },
});

/**
 * 전체화면 — 모바일은 가운데보다 27 위(390×844에서 275 — `1359:399`), PC는 가운데(1440×1024에서 332 — `1352:30986`).
 * 높이가 다른 폰에서도 같은 자리에 오게 가운데 기준으로 잰다
 */
export const guideFullscreen = style({
  top: 'calc(50% - 147px)',
  width: 240,
  height: 240,
  '@media': {
    [media.desktop]: { top: '50%', width: 360, height: 360, transform: 'translate(-50%, -50%)' },
  },
});

/**
 * 전체화면 모바일에서 결과 카드가 뜨면 가이드를 더 올린다 — 844에서 200(`1367:4127` · `1367:4189` 등, 큰 카드 545~와 겹치지 않게).
 * PC는 가운데 그대로(`1367:4147` 332)
 */
export const guideRaised = style({
  top: 'calc(50% - 222px)',
  '@media': { [media.desktop]: { top: '50%' } },
});
globalStyle(`${guideFullscreen} > span`, {
  '@media': { [media.desktop]: { width: 62, height: 62 } },
});

/** 꺾쇠 한 변 42(모바일 · PC 모두 `1360:13502` · `1352:31250`), PC 전체화면 62(`1352:30986`) */
const cornerBase = style({
  position: 'absolute',
  width: 42,
  height: 42,
  borderColor: vars.color.text.inverse,
  borderStyle: 'solid',
  borderWidth: 0,
});
export const guideCorner = styleVariants({
  tl: [
    cornerBase,
    { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: vars.radius[4] },
  ],
  tr: [
    cornerBase,
    {
      top: 0,
      right: 0,
      borderTopWidth: 3,
      borderRightWidth: 3,
      borderTopRightRadius: vars.radius[4],
    },
  ],
  bl: [
    cornerBase,
    {
      bottom: 0,
      left: 0,
      borderBottomWidth: 3,
      borderLeftWidth: 3,
      borderBottomLeftRadius: vars.radius[4],
    },
  ],
  br: [
    cornerBase,
    {
      bottom: 0,
      right: 0,
      borderBottomWidth: 3,
      borderRightWidth: 3,
      borderBottomRightRadius: vars.radius[4],
    },
  ],
});

/** "티켓 QR을 카메라에 비춰 주세요" — 검정 85% 알약, 12/24, `Label/lg - emphasized` 흰 글자(`1360:13584`). 자리 아래쪽 */
export const hint = style({
  position: 'absolute',
  left: '50%',
  bottom: vars.space[3],
  zIndex: 1,
  transform: 'translateX(-50%)',
  padding: `${vars.space[3]} ${vars.space[5]}`,
  borderRadius: vars.radius[7],
  background: vars.color.overlay.dim,
  color: vars.color.text.inverse,
  whiteSpace: 'nowrap',
  '@media': { [media.desktop]: { bottom: vars.space[4] } },
});

export const hintFullscreen = style({
  bottom: `calc(env(safe-area-inset-bottom, 0px) + ${vars.space[8]})`,
  '@media': { [media.desktop]: { bottom: vars.space[3] } },
});

/**
 * 카메라 상태 안내(켜는 중 · 켜지지 않나요 · 실패 5종 · 공연 상태로 막힘) — 회색 자리 가운데, 아이콘 48 → 제목 → 설명 → 버튼(위 12),
 * 사이 12, 좌우 24(`1360:23233` · `1360:25870`)
 */
export const cameraNotice = style({
  position: 'absolute',
  inset: 0,
  zIndex: 2,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: vars.space[3],
  padding: `0 ${vars.space[5]}`,
  boxSizing: 'border-box',
  textAlign: 'center',
  background: vars.color.background.grey,
});

/** 모바일은 글자 칸 폭이 좁다(제목 216 · 설명 220 — `1360:23228`). PC는 자리 폭 */
export const noticeText = style({
  maxWidth: 220,
  margin: 0,
  '@media': { [media.desktop]: { maxWidth: 'none' } },
});

/** 막힘 제목 — 회색 글자(`text/tertiary` — `1360:25864`) */
export const noticeTitleMuted = style({ maxWidth: 216 });

export const noticeIcon = style({
  display: 'inline-flex',
  color: vars.color.text.tertiary,
});
globalStyle(`${noticeIcon} > svg`, { width: 48, height: 48 });

export const noticeAction = style({ paddingTop: vars.space[3] });

/* ── QR 결과 카드(`1362:1295`) ────────────────────── */

/**
 * 카드 자리 — 카메라 위 아래쪽. 모바일 좌우 · 아래 12(`1362:2224`), PC 가운데 480 · 아래 24(`1362:2054`),
 * 전체화면 모바일 좌우 16 · 아래 34(`1367:4189`), PC 480 · 아래 40(`1367:4147`)
 */
export const resultDock = style({
  position: 'absolute',
  left: vars.space[3],
  right: vars.space[3],
  bottom: vars.space[3],
  zIndex: 2,
  display: 'flex',
  justifyContent: 'center',
  '@media': { [media.desktop]: { bottom: vars.space[5] } },
});

export const resultDockFullscreen = style({
  left: vars.space[4],
  right: vars.space[4],
  bottom: `calc(env(safe-area-inset-bottom, 0px) + 34px)`,
  // PC 40(`1367:4147` 카드 984 → 1024). space[7]은 PC에서 48이 되므로 값으로
  '@media': { [media.desktop]: { bottom: 40 } },
});

/** 흰 카드 r20 · 24 · 사이 16 · 그림자(DS `drop shadow`) */
export const resultCard = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
  width: '100%',
  maxWidth: 480,
  boxSizing: 'border-box',
  padding: vars.space[5],
  borderRadius: vars.radius[6],
  background: vars.color.background.normal,
  boxShadow: vars.shadow.drop,
});

/** 머리 — 아이콘 32 + 제목 · 설명(사이 12) */
export const resultHead = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
});

export const toneIcon = style({ display: 'inline-flex', flexShrink: 0 });
globalStyle(`${toneIcon}[data-size="32"] > svg`, { width: 32, height: 32 });

/** 확인 중 스피너 — 보라(DS Spinner 덮어쓴 색 `1362:1289`) */
export const checkingSpinner = style({ display: 'inline-flex', color: vars.color.brand.primary });

/** 이름 · 티켓 · 티켓 번호 — 회색 판 r12 · 16 · 사이 8, 라벨 칸 80 · 사이 12(`1362:1206` 로컬 `정보 줄`) */
export const ticketList = style({
  display: 'grid',
  gridTemplateColumns: '80px minmax(0, 1fr)',
  columnGap: vars.space[3],
  rowGap: vars.space[2],
  margin: 0,
  padding: vars.space[4],
  borderRadius: vars.radius[4],
  background: vars.color.surface.container,
});
globalStyle(`${ticketList} dt, ${ticketList} dd`, { margin: 0, minWidth: 0 });
globalStyle(`${ticketList} dd`, { overflowWrap: 'anywhere' });

/* ── 관객이 스캔(QR) ──────────────────────────────── */

/** 관객 전체화면 모바일 — 공연 이름 ↔ QR 판 · 안내 ↔ 아래 끝 56(`1561:105352`) */
const AUDIENCE_GAP_MOBILE = `calc(${vars.space[8]} + ${vars.space[2]})`;

/** QR 흰 판 230 r24(`1360:26009`), QR 156 — 사이 여백이 QR의 quiet zone */
/** QR 판 — 모바일 230 · QR 156(`1360:25912`), PC 250 · QR 169(`1447:24498` 관객 1440, #248). 모서리는 두 폭 모두 24 토큰(PC Figma 26.09 → 반올림) */
export const qrCard = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 230,
  height: 230,
  boxSizing: 'border-box',
  borderRadius: vars.radius[7],
  background: vars.color.background.normal,
  '@media': { [media.desktop]: { width: 250, height: 250 } },
});

export const qrImage = style({
  width: 156,
  '@media': { [media.desktop]: { width: 169 } },
});

/**
 * [관객이 스캔] 자리 안 — QR 판은 위에서 64(호스트 가이드와 같은 줄 — 모바일 `1360:26009` · PC `1447:24695`).
 * space[9]는 PC에서 80이 되므로 값으로
 */
export const audienceBody = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  width: '100%',
  height: '100%',
  boxSizing: 'border-box',
  paddingTop: 64,
});

/**
 * 안내 — `Label/lg`, 위아래 12 · 좌우 24(`1360:25940`). 모바일은 자리 아래 끝(아래 15 — 호스트 알약과 같은 윗줄 661,
 * `1360:25912`), PC는 QR 판 아래 40(글자까지 52 — `1447:24697`). space[7]은 PC에서 48이 되므로 값으로
 */
export const qrCaption = style({
  margin: 0,
  marginTop: 'auto',
  marginBottom: 15,
  padding: `${vars.space[3]} ${vars.space[5]}`,
  '@media': { [media.desktop]: { marginTop: 40, marginBottom: 0 } },
});

/**
 * 관객 전체화면 — 모바일 `1561:105352`(#300): 공연 이름(Kartrider 32) → QR 판 230(QR 156) → 아래 끝 안내 `Label/lg`(아래 56),
 * 로고 없음. PC `1360:27107`: 위에서 58에 로고 → 49 → 공연 이름(Kartrider 48) → 38 → QR 판 486(r≈50) → 49 → 안내 `Heading/2xl`,
 * 위부터 쌓는다(1024에서 아래 154 남음). PC 간격은 Figma에서 잰 값(토큰에 없음)
 */
export const audienceFull = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  width: '100%',
  height: '100dvh',
  padding: `${vars.space[5]} ${vars.space[5]} calc(env(safe-area-inset-bottom, 0px) + ${AUDIENCE_GAP_MOBILE})`,
  boxSizing: 'border-box',
  textAlign: 'center',
  '@media': {
    [media.desktop]: {
      padding: `58px ${vars.space[5]} ${vars.space[5]}`,
    },
  },
});

/**
 * 모바일: 남는 높이를 이름 위 : QR 아래(안내 위) = 2 : 3으로 나눈다 — 390×844에서 Figma 이름 183 · QR 판 281
 * (남는 393 = 159 : 234). PC는 위부터 쌓으므로 없앤다
 */
export const audienceSpacer = styleVariants({
  top: { flexGrow: 2, '@media': { [media.desktop]: { display: 'none' } } },
  bottom: { flexGrow: 3, '@media': { [media.desktop]: { display: 'none' } } },
});

/** 로고 — PC만(모바일 `1561:105352`에는 없다), 62 높이(`1407:22643`) */
export const audienceLogo = style({
  display: 'none',
  '@media': { [media.desktop]: { display: 'block', flexShrink: 0 } },
});

export const audienceTitle = style({
  margin: 0,
  marginBottom: AUDIENCE_GAP_MOBILE,
  fontFamily: vars.font.display,
  fontWeight: 800,
  fontSize: 32,
  lineHeight: '130%',
  letterSpacing: '-0.01em',
  color: vars.color.text.primary,
  '@media': { [media.desktop]: { margin: '49px 0 38px', fontSize: 48 } },
});

/** PC 486(1024 높이). 낮은 화면은 위아래 고정 높이(로고 · 이름 · 안내 · 간격 384 + 아래 154)를 빼고 줄인다 */
const QR_CARD_LARGE = 'min(486px, 80vw, max(240px, calc(100dvh - 538px)))';

/**
 * 모바일 230(`1561:105379`) — 가로로 눕힌 폰처럼 낮은 화면에서는 높이의 40%까지 줄어 안내가 잘리지 않게. PC는 크게.
 * `qrCard`의 PC 크기(250)보다 나중에 와야 한다
 */
export const qrCardLarge = style({
  flexShrink: 0,
  width: 'min(230px, 40dvh)',
  height: 'min(230px, 40dvh)',
  '@media': {
    [media.desktop]: {
      width: QR_CARD_LARGE,
      height: QR_CARD_LARGE,
      // 판 크기에 비례(486에서 50.7 — `1360:27122`, 모바일 230 · PC 탭 250의 24 · 26과 같은 비율)
      borderRadius: '10.4%',
    },
  },
});

/** QR은 판의 68%(모바일 156 / 230 · PC 486 판) */
export const qrImageLarge = style({ width: '68%' });

/** 안내 — 모바일 `Label/lg` 위아래 12 · 좌우 24(`1561:105360`, 아래 끝), PC `Heading/2xl`(32) */
export const audienceCaption = style({
  margin: 0,
  padding: `${vars.space[3]} ${vars.space[5]}`,
  '@media': {
    [media.desktop]: {
      marginTop: 49,
      fontSize: typographySpecs.heading2xl.size,
      fontWeight: typographySpecs.heading2xl.weight,
      lineHeight: typographySpecs.heading2xl.lineHeight,
    },
  },
});

/* ── 티켓 번호로 입장(PQ-2b — #926) ─────────────────────── */

/**
 * 구분선 아래 — 모바일은 위에서 아래로(제목 · 입력 줄 · 도움말 · 카드, 사이 12 — `1368:5238`),
 * PC는 왼쪽 480에 입력, 오른쪽에 카드(`1368:5083`)
 */
export const ticketNoBox = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr)',
  rowGap: vars.space[3],
  paddingTop: vars.space[4],
  borderTop: `1px solid ${vars.color.surface.defaultBorder}`,
  '@media': {
    [media.desktop]: {
      gridTemplateColumns: 'minmax(0, 480px) minmax(0, 1fr)',
      columnGap: vars.space[5],
      paddingTop: 20,
      alignItems: 'start',
    },
  },
});

export const ticketNoFormCol = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  minWidth: 0,
});

export const ticketNoForm = style({
  display: 'flex',
  alignItems: 'flex-start',
  gap: vars.space[2],
});

export const ticketNoInput = style({ flex: '1 1 auto', minWidth: 0 });

/** 번호 결과 카드 — 흰 판 · 테두리 · r16 · 16 · 사이 12(`1368:4799`) */
export const ticketNoCard = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  minWidth: 0,
  padding: vars.space[4],
  borderRadius: vars.radius[5],
  border: `1px solid ${vars.color.surface.defaultBorder}`,
  background: vars.color.background.normal,
});

/** 머리 — 아이콘 24 + 제목 · 설명(사이 8) */
export const ticketNoHead = style({
  display: 'flex',
  alignItems: 'flex-start',
  gap: vars.space[2],
});

/** 관객 정보 — 회색 판 r12 · 16 · 사이 4: 번호(`Label/sm`) · 이름(`Heading/lg - emphasized`) · 티켓(`Body/md`) */
export const ticketNoOwner = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
  padding: vars.space[4],
  borderRadius: vars.radius[4],
  background: vars.color.surface.container,
});

export const ticketNoFoot = style({ display: 'flex', justifyContent: 'flex-end' });

/**
 * 번호 오류 문구 — 입력 줄(칸 + 버튼) 아래 한 줄, `Body/md` 빨강(로컬 `티켓 번호 오류 문구` `1368:4839` · `1368:6862`).
 * FIGMA-CUSTOM: Input 칸 아래 오류(`Body/sm` 13)를 쓰지 않고 이 화면만 14로 따로 그린다
 */
export const ticketNoError = style({ margin: 0 });

/**
 * [입장 처리] 처리 중 스피너 20(`1368:5079` — DS `Spinner` 20). FIGMA-CUSTOM: Button md 로딩 스피너(16)를 이 화면만 키운다
 */
export const ticketNoSubmit = style({});
globalStyle(`${ticketNoSubmit}[aria-busy="true"] svg`, { width: 20, height: 20 });
