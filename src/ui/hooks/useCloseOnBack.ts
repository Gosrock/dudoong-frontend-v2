'use client';

import { useEffect, useRef } from 'react';

type Options = {
  /** false면 아무것도 하지 않는다. 바깥 컴포넌트(ResponsiveOverlay·EasyOverlay)가 대신 맡을 때 끈다 */
  enabled?: boolean;
  /**
   * true인 동안 뒤로가기를 받아도 닫지 않는다 — 소비된 항목을 다시 넣는다(요청이 도는 동안 — `dismissible={false}`).
   */
  hold?: boolean;
  /**
   * true면 뒤로가기를 받았을 때 항목을 **먼저 다시 넣고** `onClose`를 부른다. `onClose`가 바로 닫지 않고 확인 창으로 묻는 곳에서 준다 —
   * 그러지 않으면 [계속 수정하기]로 남은 오버레이에 항목이 없어 다음 뒤로가기가 묻지 않고 화면을 떠난다.
   */
  confirmsClose?: boolean;
};

// ─── 기록 항목 ───────────────────────────────────────────────
// 항목 하나 = 오버레이 하나를 한 번 연 것. id의 숫자는 넣은 순서라 큰 쪽이 위다. 새로고침 전 문서가 남긴 항목과도 순서가 맞게
// 지금 시각에서 시작한다.

const PREFIX = 'dd-overlay-';
let seq = Date.now();

/**
 * 주인이 사라진 항목 — 오버레이는 닫혔거나 떼어졌는데 기록에는 아직 있다. 맨 위에 있으면 걷어 내고(`sweep`),
 * 다른 항목 밑에 있으면 뒤로가기가 거기 닿을 때 이어서 뒤로 간다(`onAnyPopState`)
 */
const orphans = new Set<string>();

const readMark = (): unknown => (window.history.state as { ddOverlay?: unknown } | null)?.ddOverlay;
const isOrphan = (mark: unknown) => typeof mark === 'string' && orphans.has(mark);
/** 넣은 순서. 이 훅이 넣지 않은 표시(`guests-order` 등)와 표시 없음은 가장 아래 */
const orderOf = (mark: unknown) =>
  typeof mark === 'string' && mark.startsWith(PREFIX) ? Number(mark.slice(PREFIX.length)) : -1;

function writeMark(id: string, how: 'pushState' | 'replaceState') {
  // Next App Router는 history.state의 __NA·__PRIVATE_NEXTJS_INTERNALS_TREE로 항목을 복원한다.
  // 기존 state를 펼쳐 그대로 두고 표시만 더한다. URL은 바꾸지 않는다(같은 경로라 OverlayRouteReset도 돌지 않는다).
  window.history[how]({ ...window.history.state, ddOverlay: id }, '', window.location.href);
}

/** 항목을 넣는다. 맨 위가 주인 없는 항목이면 그 자리를 이어 쓴다(닫힘과 열림이 같은 렌더일 때 `back()`과 엇갈리지 않게) */
const pushMark = (id: string) => writeMark(id, isOrphan(readMark()) ? 'replaceState' : 'pushState');

/** 뒤로 가는 중이면 그 약속(popstate 전) — 두 번 부르지 않고, 그동안 항목을 넣지 않게 */
let step: Promise<void> | null = null;

/** 한 항목 뒤로 가고 popstate까지 기다린다. 오지 않는 환경(이미 다른 문서로 넘어감 등)에서 멈추지 않게 1초 상한 */
function stepBack(): Promise<void> {
  step = new Promise((resolve) => {
    const done = () => {
      window.removeEventListener('popstate', done);
      clearTimeout(timer);
      step = null;
      resolve();
    };
    const timer = setTimeout(done, 1000);
    window.addEventListener('popstate', done);
    window.history.back();
  });
  return step;
}

/** 맨 위의 주인 없는 항목을 걷어 낸다 — 이어진 것까지 모두 */
async function sweep() {
  while (!step && isOrphan(readMark())) await stepBack();
}

let sweepScheduled = false;
/** 이번 렌더의 effect가 다 돈 뒤에 걷는다 — 같은 렌더에서 다른 오버레이가 열렸으면 그 항목이 자리를 이어 썼다(`pushMark`) */
function scheduleSweep() {
  if (sweepScheduled) return;
  sweepScheduled = true;
  queueMicrotask(() => {
    sweepScheduled = false;
    void sweep();
  });
}

/** 도는 뒤로가기가 모두 끝날 때까지 */
async function whenIdle() {
  while (step) await step;
}

/** 사용자의 뒤로가기가 주인 없는 항목에 닿았으면 이어서 뒤로 — 뒤로가기가 헛돌지 않게 */
function onAnyPopState() {
  if (isOrphan(readMark())) scheduleSweep();
}

let listening = false;
function listenOnce() {
  if (listening) return;
  listening = true;
  window.addEventListener('popstate', onAnyPopState);
}

/** 맨 위 기록이 오버레이 항목인지 */
export const hasOverlayEntry = () => readMark() != null;

/**
 * 맨 위가 오버레이 항목이면 소비하고 끝날 때까지 기다린다(그 오버레이는 뒤로가기를 받은 것처럼 닫힌다). 아니면 바로 끝난다.
 * 오버레이 **안에서** 화면을 옮길 때 — 먼저 옮기면 닫힘의 `history.back()`이 이동을 되돌리고, 그냥 `replace`하면 콜백 주소처럼
 * 아래 항목을 바꿔야 하는 곳에서 옛 주소가 남는다.
 */
export function leaveOverlayEntry(): Promise<void> {
  leaving ??= leaveOnce().finally(() => {
    leaving = null;
  });
  return leaving;
}

/** 도는 `leaveOverlayEntry` — 빠르게 두 번 눌러도 같이 끝난다(각자 뒤로 가면 한 화면 더 간다 — PR #596 리뷰) */
let leaving: Promise<void> | null = null;

async function leaveOnce() {
  // 깨어난 자리에서 다시 본다 — `whenIdle()`로 한 번 더 기다리면 함께 기다린 둘이 모두 뒤로 간다
  while (step) await step;
  if (!hasOverlayEntry()) return;
  await stepBack();
  await sweep();
}

/**
 * 오버레이가 열린 채 뒤로가기를 누르면 오버레이만 닫는다(P2 결정).
 *
 * - 열릴 때 같은 URL로 history 항목 하나(`ddOverlay: <id>`)를 더한다.
 * - 뒤로가기(`popstate`)로 내 항목이 빠지면 `onClose()`. 닫지 않을 때는 `hold`(무시) · `confirmsClose`(묻는다)로 항목을 다시 넣는다.
 * - UI(버튼·Esc·바깥 클릭·스와이프)로 닫혀 `open`이 false가 되면 내 항목을 걷어 낸다. 위에 다른 닫힌 오버레이의 항목이 있으면 함께.
 *   이때는 이미 닫힌 상태라 popstate에서 다시 닫지 않는다.
 * - 여러 겹이면 각자 id가 있어 맨 위 것만 닫힌다.
 * - **열린 채 떼어지면**(언마운트) 여기서 `back()`을 부르지 않는다 — 떼어진 까닭이 화면 이동이면 그 이동을 되돌린다. 주소가 그대로면
 *   주인 없는 항목으로 적어 두기만 한다. 그래서 조건부로 그리는 오버레이는 **`open`을 false로 렌더하는 곳(부모)에서 이 훅을 부른다**.
 * - 경로 이동으로 언마운트될 때(OverlayRouteReset의 unmountAll · 숨은 `<Activity>`)는 history를 건드리지 않는다.
 *
 * 반환값 `release()`는 내 항목을 소비하고 popstate가 끝날 때까지 기다린다. 닫은 직후 화면 이동이 이어지는 곳
 * (EasyOverlay의 성공 처리)에서 `history.back()`과 이동이 엇갈리지 않게 쓴다.
 */
export function useCloseOnBack(open: boolean, onClose: () => void, options: Options = {}) {
  const { enabled = true, hold = false, confirmsClose = false } = options;
  /** 지금 기록에 있는 내 항목. 없으면 null */
  const markRef = useRef<string | null>(null);
  const latest = useRef({ onClose, hold, confirmsClose });
  useEffect(() => {
    latest.current = { onClose, hold, confirmsClose };
  });

  useEffect(() => {
    if (!enabled) return;
    listenOnce();
    if (!open) {
      if (markRef.current !== null) {
        orphans.add(markRef.current);
        markRef.current = null;
        scheduleSweep();
      }
      return;
    }
    let alive = true;
    // 다시 돈 effect(StrictMode · 숨었다 돌아온 `<Activity>`)에서 내 항목이 맨 위면 그대로 쓴다
    if (markRef.current !== null && readMark() === markRef.current) {
      orphans.delete(markRef.current);
    } else {
      if (markRef.current !== null) orphans.add(markRef.current);
      markRef.current = null;
      const add = () => {
        const id = `${PREFIX}${++seq}`;
        pushMark(id);
        markRef.current = id;
      };
      // 앞 오버레이의 항목을 걷는 중이면 끝난 뒤에 — 지금 넣으면 그 뒤로가기가 이 항목을 뺀다
      if (step) void whenIdle().then(() => alive && add());
      else add();
    }
    const href = window.location.href;

    const onPopState = () => {
      const id = markRef.current;
      // 내 위의 항목이 빠져 나나 나보다 위에 닿았으면 나는 아직 열려 있다
      if (id === null || orderOf(readMark()) >= orderOf(id)) return;
      if (latest.current.hold) {
        pushMark(id);
        return;
      }
      if (latest.current.confirmsClose) {
        pushMark(id);
      } else {
        // 빠진 항목은 "앞으로"로 다시 닿을 수 있다 — 닿으면 되돌아온다
        orphans.add(id);
        markRef.current = null;
      }
      latest.current.onClose();
    };
    window.addEventListener('popstate', onPopState);
    return () => {
      alive = false;
      window.removeEventListener('popstate', onPopState);
      if (markRef.current !== null && window.location.href === href) orphans.add(markRef.current);
    };
  }, [open, enabled]);

  const releasing = useRef<Promise<void> | null>(null);
  const releaseOnce = async (): Promise<void> => {
    const id = markRef.current;
    markRef.current = null;
    if (id === null) return;
    while (step) await step;
    if (readMark() !== id) {
      orphans.add(id);
      return;
    }
    await stepBack();
    await sweep();
  };

  /** 내 항목이 맨 위면 소비하고 popstate까지 기다린다. 아니면 바로 끝난다. 도는 중에 또 부르면 같이 끝난다 */
  const release = (): Promise<void> => {
    releasing.current ??= releaseOnce().finally(() => {
      releasing.current = null;
    });
    return releasing.current;
  };

  return { release };
}
