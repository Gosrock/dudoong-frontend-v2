'use client';

import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import { useRouter } from 'next/navigation';
import { type ReactNode, useEffect } from 'react';

import { Button } from '@/ui/components/Button/Button';
import { type ConfirmOptions, openConfirm } from '@/ui/components/EasyOverlay/EasyOverlay';
import { ToastBottomArea } from '@/ui/components/Toast/Toast';
import { Icon } from '@/ui/icons/Icon';
import { Flex } from '@/ui/primitives/Flex';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import * as s from './EditorParts.css';

/**
 * 폼 칸 묶음 — GUI 기본 정보(`748:33471` 등): 제목 `Heading/md2 - emphasized` + 필수 `*`(`text/danger-label`) + 안내 `Body/md`,
 * 위아래 16 · 제목 ↔ 칸 10(`loose` — 라디오 줄 · 포스터는 16). `legend`가 아니라 제목(h2) + 칸마다 aria-label
 */
export function FormSection({
  title,
  required,
  requiredNote,
  description,
  loose,
  line,
  responsive,
  children,
  testId,
  className,
  dimmed,
  inactive = dimmed,
}: {
  title: ReactNode;
  required?: boolean;
  /** `*` 바로 뒤에 같은 빨강으로 잇는 안내(기본 정보 티켓 여부 `748:34543`) */
  requiredNote?: ReactNode;
  description?: ReactNode;
  /** 제목 ↔ 칸 16(라디오 줄 · 포스터). 기본은 10 */
  loose?: boolean;
  /** 제목을 밑줄 칸 라벨처럼 작게(모바일 14/500 · PC 16/500) — 새 호스트 · 공연 만들기(#825 · #831 · PC #841) */
  line?: boolean;
  /** 공연 기본 정보 모양(Design Sync #894 · #895) — 제목 모바일 16/700 · PC 18/700, 안내 글자는 보조색. 기본은 제목 18 · 안내 검정 */
  responsive?: boolean;
  children: ReactNode;
  testId?: string;
  /** 화면별 간격 덮기(세기는 `'&&'`로 올린다) */
  className?: string;
  /** 제목 · 안내를 40%로 흐리게(잠긴 칸 — 티켓 수정 판매 발생 GUI `2448:9708` 글자 opacity 0.4) */
  dimmed?: boolean;
  /**
   * 묶음 안 조작이 전부 막혔다 — 비활성 묶음(`role="group"` + `aria-disabled`)으로 알린다. 흐린 글자가 "비활성 UI"라는 근거이기도 하다
   * (WCAG 1.4.3 예외). 기본은 `dimmed`와 같고, 흐려도 누를 수 있는 것이 남아 있으면 `false`를 준다
   */
  inactive?: boolean;
}) {
  // 묶음 자체에는 이름을 달지 않는다 — 칸마다 같은 이름의 aria-label이 있어 겹친다
  return (
    <div
      role={inactive ? 'group' : undefined}
      aria-disabled={inactive || undefined}
      className={className ? `${s.section} ${className}` : s.section}
      data-testid={testId}
      data-loose={loose ? '' : undefined}
      data-line={line ? '' : undefined}
    >
      <Flex direction="column" gap={1} className={dimmed ? s.dimmedHead : undefined}>
        <Txt
          as="h2"
          typography="headingMd2Emphasized"
          className={responsive ? s.sectionTitleResponsive : s.sectionTitle}
        >
          {title}
          {required && (
            <Txt
              color={colors.textDangerLabel}
              typography="headingMd2Emphasized"
              className={s.sectionRequired}
            >
              <span aria-hidden>*</span>
              <VisuallyHidden> (필수)</VisuallyHidden>
              {requiredNote}
            </Txt>
          )}
        </Txt>
        {description && (
          <Txt
            as="p"
            typography="bodyMd"
            // 기본 정보 안내는 `text/secondary-label`(`748:33467` · `748:34428`)
            color={responsive ? colors.textSecondaryLabel : undefined}
            className={s.preLine}
          >
            {description}
          </Txt>
        )}
      </Flex>
      {children}
    </div>
  );
}

/** 칸 아래 오류 한 줄 */
export function FieldError({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className={s.fieldError}>
      <Txt typography="bodySm" color={colors.textDangerLabel}>
        {children}
      </Txt>
    </p>
  );
}

/**
 * 하단 고정 바 [미리보기][저장하기] — 모바일 `748:33553`(primary 2 Large 121 + Primary Large, 좌우 24 · 위아래 36),
 * PC `748:34686`(오른쪽 정렬 primary 2 medium + Primary medium 229, 위 테두리 `surface/default-border`).
 * 미리보기는 저장할 수 있을 때만 연다(plan P11 V — 코멘트 Nemin 09-20).
 * [미리보기]는 기본 정보 · 상세 정보 모두 primary 2다(기본 정보는 Design Sync #894 · #895에서 Secondary → primary 2).
 * `onPreview`를 주지 않으면 [저장]만 그린다(호스트 설정 P10b — 와이어 `503:32374`).
 */
export function EditorBottomBar({
  canPreview = false,
  onPreview,
  canSave,
  saving,
  formId,
  saveLabel = '저장하기',
  large = false,
  fade = false,
}: {
  canPreview?: boolean;
  /** 없으면 [미리보기]를 그리지 않는다 */
  onPreview?: () => void;
  canSave: boolean;
  saving: boolean;
  /** 저장 버튼이 제출할 폼 */
  formId: string;
  /** 저장 버튼 글자. 기본 "저장하기". `{ mobile, desktop }`이면 폭마다 다른 글자(같은 DOM, CSS로 하나만 보인다) */
  saveLabel?: string | { mobile: string; desktop: string };
  /** PC 저장 버튼도 Large 342×56(호스트 홈 설정 `1584:19831`). 기본은 PC medium 221×48 */
  large?: boolean;
  /** 모바일 바 바탕을 투명 → 흰색으로 흐리게(기본 정보 `2959:55538`) */
  fade?: boolean;
}) {
  return (
    <div className={fade ? `${s.bottomBar} ${s.bottomBarFade}` : s.bottomBar}>
      {/* 모바일 알림은 이 바(128) 위 16 — [저장하기]를 덮지 않게(#803) */}
      <ToastBottomArea bottom={144} />
      <div className={s.bottomInner}>
        {onPreview && (
          <Button
            variant="tonal"
            className={s.previewButton}
            icon={<Icon name="preview-concept" />}
            disabled={!canPreview}
            onClick={onPreview}
          >
            미리보기
          </Button>
        )}
        <Button
          type="submit"
          form={formId}
          className={s.saveButton}
          disabled={!canSave}
          loading={saving}
          data-large={large ? '' : undefined}
        >
          {typeof saveLabel === 'string' ? (
            saveLabel
          ) : (
            <>
              <span className={s.mobileOnly}>{saveLabel.mobile}</span>
              <span className={s.desktopOnly}>{saveLabel.desktop}</span>
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

/** 창 제목 크기 — 호스트 홈 설정은 18(`1452:42653`), 나머지 편집 화면은 기본 16(`1336:1168`) */
type LeaveConfirmOptions = Pick<ConfirmOptions, 'titleSize'>;

/**
 * 저장하지 않은 변경이 있으면 떠나기 전에 묻는다 — GUI 상세정보_저장 없이 이동시 확인(PC `1331:838` · 모바일 `1336:1168`, #194 · #195):
 * DS `다이얼로그`(모바일) · `다이얼로그_데스크탑 Property 1=삭제`(PC) — "저장하지 않고 이동할까요?" · [계속 작성][이동하기](Warning).
 * 호스팅 편집 화면(기본 정보 · 상세 정보 · 티켓 · 호스트 설정 · 새 호스트 · 새 공연 — 뒤 둘은 이슈 #784-2)이 같은 창을 쓴다(🤖 2026-11-08 — 같은 상황이라 문구를 하나로).
 * - 새로고침·탭 닫기: 브라우저 기본 확인(`beforeunload` — 문구를 바꿀 수 없다)
 * - 화면 안 링크(사이드바·체크리스트·헤더·드로어 등 같은 출처 `<a>`): 누르기를 가로채 확인 뒤 `router.push`
 * - 링크가 아닌 이동(모바일 제목 ▾ "공연 화면 바꾸기" 메뉴 · 새 공연 1단계 ← — `router.push`): 부르는 쪽이 `confirmLeave()`를 거친다
 *   (Ready 전수조사 2026-12-06 #7, GUI `1336:1168`)
 * 브라우저 뒤로가기는 막지 않는다(App Router에 이동 차단 API가 없다 — 오버레이 뒤로가기 규칙과 겹치지 않게).
 */
export function useLeaveGuard(dirty: boolean, { titleSize }: LeaveConfirmOptions = {}) {
  const router = useRouter();
  useEffect(() => {
    if (!dirty) return;
    dirtyGuards += 1;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
        return;
      const a = (e.target as Element | null)?.closest?.('a[href]');
      if (!(a instanceof HTMLAnchorElement) || a.target === '_blank' || a.hasAttribute('download'))
        return;
      // PC 상단 바 벨은 링크지만 눌러도 이동하지 않고 알림함 팝오버를 연다(`ShellBellPopover`)
      if (a.getAttribute('aria-haspopup') === 'dialog') return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return;
      e.preventDefault();
      const dialog = a.closest('[role="dialog"]');
      // 벨 알림함 팝오버 — 링크의 onClick(읽음 · 닫기)은 그대로 돌게 둔다. 이동은 위 preventDefault로 next/link도 하지 않는다
      const inPopover = Boolean(dialog?.closest('[data-radix-popper-content-wrapper]'));
      if (!inPopover) e.stopPropagation();
      // 드로어 안 링크는 오버레이 안 이동이라 replace(patterns §6). 팝오버는 기록을 쌓지 않아 아니다
      const inOverlay = Boolean(dialog) && !inPopover;
      void openLeaveConfirm({ titleSize }).then((ok) => {
        if (!ok) return;
        const to = url.pathname + url.search + url.hash;
        if (inOverlay) router.replace(to);
        else router.push(to);
      });
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    document.addEventListener('click', onClick, true);
    return () => {
      dirtyGuards -= 1;
      window.removeEventListener('beforeunload', onBeforeUnload);
      document.removeEventListener('click', onClick, true);
    };
  }, [dirty, router, titleSize]);
}

/** 지금 화면에 저장하지 않은 변경이 있는 `useLeaveGuard` 수 — 효과에서만 바뀐다(렌더 중 읽지 않는다) */
let dirtyGuards = 0;

function openLeaveConfirm({ titleSize }: LeaveConfirmOptions = {}) {
  return openConfirm({
    titleSize,
    title: '저장하지 않고 이동할까요?',
    description: '저장하지 않은 변경 사항은 사라져요.',
    cancelLabel: '계속 작성',
    confirmLabel: '이동하기',
    intent: 'delete',
  });
}

/**
 * 링크가 아닌 화면 이동 전에 — 저장하지 않은 변경이 있으면 `useLeaveGuard`와 같은 확인 창을 띄운다. 이동해도 되면 `true`.
 * 지킬 변경이 없으면 창 없이 바로 `true`
 */
export function confirmLeave(): Promise<boolean> {
  return dirtyGuards > 0 ? openLeaveConfirm() : Promise.resolve(true);
}
