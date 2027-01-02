'use client';

import Link from 'next/link';
import { overlay } from 'overlay-kit';

import { useLoginHref } from '@/features/shared/auth/LoginRequiredLink';
import { ResponsiveOverlay } from '@/ui/components/BottomSheet/ResponsiveOverlay';
import { Button } from '@/ui/components/Button/Button';
import { KakaoLoginLabel, kakaoLoginLinkClass } from '@/ui/components/Button/KakaoSymbol';
import { Skeleton } from '@/ui/components/Skeleton/Skeleton';
import { Icon } from '@/ui/icons/Icon';
import { Flex } from '@/ui/primitives/Flex';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import { useHostHome } from '../model/useHostHome';
import * as s from './HostContactListSheet.css';
import { CONTACT_LABEL, HOST_CONTACT_ICON } from './HostContactPopup';

/** 로그인 전 가린 값 안내(GUI `1481:7910` 시트 · `1484:8168` 팝업) */
export const MASKED_CONTACTS_NOTE = '로그인하면 전화번호와 이메일을 볼 수 있어요';

/**
 * 호스트 홈 [⋯] 연락처 전체 보기 — 모바일 바텀시트 · PC 모달(`ResponsiveOverlay`). GUI `1481:7194`(로그인) · `1481:7672`(로그인 전):
 * 제목 "연락처"(모바일은 보기만 하는 시트라 ✕ 없음 — #866, PC 모달은 ✕), 행(GUI 로컬 "연락처 행" `1481:7193` — 원 36 아이콘 · 유형 Label/md · 값 Heading/sm · 열 수 있으면 >).
 * 로그인 전 가린 값은 회색 글자 · > 없음(상태=가림), 그 아래 회색 안내 상자 + [카카오 로그인](카카오 로그인 버튼 — 2026-11-16, GUI의 [로그인 하기] 자리).
 * 공연 상세 · 주문상세의 연락처 창(`HostContactsSheet` — 사진 · 동그란 아이콘)과 달리 줄 목록이다(사용자 결정 2027-01-01 — 호스트 홈은 시안대로).
 * 링크로 열 수 없는 값(기타의 글자 등)은 > 없이 글자만(상태=텍스트).
 */
export function openHostContacts(hostId: string) {
  overlay.open(({ isOpen, close, unmount }) => (
    <ResponsiveOverlay
      open={isOpen}
      onOpenChange={(o) => !o && close()}
      onExited={unmount}
      title="연락처"
      sheetShowClose={false}
      // FIGMA-CUSTOM: 제목 18(gui 1481:7259 · 1481:7737) — 화면이 직접 그린 시트 머리, DS Bottom sheet 기본은 20(#873)
      titleSize="md2"
      // 호스팅형 시트 모양(막대 손잡이 · 위 모서리 16 — GUI `1481:7734` "바텀시트_연락처")
      sheetVariant="flat"
      modalBottomSpace={32}
      // FIGMA-CUSTOM: PC 모달 제목 18(gui 1495:9257 · 1495:9572) → DS Modal(변형 headSize=sm) — 기본은 20 · 16(#890)
      modalHeadSize="sm"
    >
      <HostContactsBody hostId={hostId} />
    </ResponsiveOverlay>
  ));
}

/** 화면과 같은 훅을 읽는다 — 캐시를 같이 써서 요청이 늘지 않고, 시트가 열린 동안 viewer가 확정되면 원문으로 바뀐다 */
function HostContactsBody({ hostId }: { hostId: string }) {
  const home = useHostHome(hostId);
  const login = useLoginHref();
  const { contacts } = home;

  if (contacts.status === 'pending' || contacts.status === 'idle') {
    return (
      <div className={s.list} aria-busy="true">
        {contacts.items.map((_, i) => (
          <Skeleton key={i} height={64} />
        ))}
      </div>
    );
  }
  if (contacts.status === 'error') {
    return (
      <div role="alert">
        <Flex direction="column" align="center" gap={3} fullWidth>
          <Txt typography="bodyMd" color={colors.textSecondary}>
            연락처를 불러오지 못했어요.
          </Txt>
          <Button variant="secondary" size="sm" onClick={home.retryViewer}>
            다시 시도
          </Button>
        </Flex>
      </div>
    );
  }
  if (contacts.items.length === 0) {
    return (
      <Txt as="p" typography="bodyMd" color={colors.textTertiary} align="center">
        등록된 연락처가 없어요
      </Txt>
    );
  }

  return (
    <Flex direction="column" gap={5} fullWidth>
      <ul className={s.list} aria-label="연락처">
        {contacts.items.map((c, i) => {
          const body = (
            <>
              <span className={s.icon}>
                <Icon {...HOST_CONTACT_ICON[c.type]} />
              </span>
              <span className={s.text}>
                <Txt typography="labelMd" color={colors.textSecondaryLabel}>
                  {CONTACT_LABEL[c.type]}
                </Txt>
                <Txt
                  typography="headingSm"
                  lines={1}
                  color={c.masked ? colors.textTertiary : colors.textPrimaryLabel}
                >
                  {c.value}
                </Txt>
              </span>
            </>
          );
          return (
            <li key={`${c.type}-${i}`}>
              {c.href ? (
                <a
                  className={`${s.row} ${s.rowLink}`}
                  href={c.href}
                  {...(c.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                >
                  {body}
                  <Icon name="chevron-right" className={s.chevron} />
                </a>
              ) : (
                <div className={s.row}>{body}</div>
              )}
            </li>
          );
        })}
      </ul>
      {contacts.masked && (
        <Flex direction="column" gap={5} fullWidth>
          <p className={s.note}>
            <Txt typography="labelSm" color={colors.textSecondaryLabel}>
              {MASKED_CONTACTS_NOTE}
            </Txt>
          </p>
          {/* 오버레이 안에서 다른 경로로 — replace(patterns §6) */}
          <Link
            href={login}
            replace
            // 카카오 로그인 버튼(가이드 — 심볼 필수). 디자이너 요청 GUI 코멘트 `2008666517`(2026-11-15)
            className={kakaoLoginLinkClass()}
          >
            <KakaoLoginLabel />
          </Link>
        </Flex>
      )}
    </Flex>
  );
}
