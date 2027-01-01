'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { overlay } from 'overlay-kit';

import { hostDetailQuery } from '@/api/host/queries';
import type { ContactsState } from '@/features/shared/contact/model/viewer-contacts';
import { hostHref } from '@/features/shared/routes';
import { Avatar } from '@/ui/components/Avatar/Avatar';
import {
  ResponsiveOverlay,
  type ResponsiveOverlayProps,
} from '@/ui/components/BottomSheet/ResponsiveOverlay';
import { InlineError } from '@/ui/components/InlineError/InlineError';
import { Skeleton } from '@/ui/components/Skeleton/Skeleton';
import { Icon } from '@/ui/icons/Icon';
import { Flex } from '@/ui/primitives/Flex';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import { hostContactTapOf } from '../model/host-home-rules';
import { useHostHome } from '../model/useHostHome';
import { HOST_CONTACT_ICON, openHostContactPopup, openLoginForContacts } from './HostContactPopup';
import * as s from './HostContactsSheet.css';

/**
 * 호스트 연락처 — 공연 상세 [문의하기] · 호스트 홈 [⋯] · 주문상세 [호스트 문의]가 같은 모양을 쓴다(사용자 결정 2027-01-01 — 공연 상세 시안으로 통일).
 * GUI `759:22611`(시트는 DS `Bottom sheet - profile` `2292:19621`, Design Sync #455 · 옛 #337 · #338):
 * 막대 손잡이 → 호스트 사진 100 → 이름(`Title`) → 소개(`Heading/sm`) → 연락처 아이콘 줄(원 36, 사이 12) + 맨 끝 호스트 홈 아이콘.
 * PC(1024~)는 같은 내용을 모달로(GUI `1989:28614` #366 — 310 · 머리 "호스트 연락처" + ✕). 모바일은 머리 글자 없이 손잡이(제목은 읽어 주는 이름으로만).
 * FIGMA-CUSTOM: 호스트 홈 전체 보기 시안(gui 1481:7194 · 1481:7672 줄 목록)은 쓰지 않는다 — 위 결정.
 */
export const HOST_CONTACTS_SHEET = {
  title: '호스트 연락처',
  hideTitle: true,
  showModalTitle: true,
  titleSize: 'label',
  modalSize: 'sm',
  // DS `Bottom sheet - profile`(#455): raised — 위 모서리 16 · 테두리/그림자 없음 · 손잡이 위 12 · 손잡이 → 사진 24 · 아래 32
  sheetVariant: 'raised',
} as const satisfies Partial<ResponsiveOverlayProps>;

type Contacts = ContactsState & { retry: () => void };

/** 호스트 홈 [⋯] 전체 보기. 이미 호스트 홈이라 호스트 홈 아이콘은 없다 */
export function openHostContacts(hostId: string) {
  overlay.open(({ isOpen, close, unmount }) => (
    <ResponsiveOverlay
      {...HOST_CONTACTS_SHEET}
      open={isOpen}
      onOpenChange={(o) => !o && close()}
      onExited={unmount}
    >
      <HostHomeContacts hostId={hostId} />
    </ResponsiveOverlay>
  ));
}

/** 화면과 같은 훅을 읽는다 — 캐시를 같이 써서 요청이 늘지 않고, 시트가 열린 동안 viewer가 확정되면 원문으로 바뀐다 */
function HostHomeContacts({ hostId }: { hostId: string }) {
  const { host, contacts, retryViewer } = useHostHome(hostId);
  return (
    <HostContactsProfile
      host={host}
      contacts={{ ...contacts, retry: retryViewer }}
      showHostHome={false}
    />
  );
}

/** 시트 본문 — 사진 · 이름 · 소개 · 아이콘 줄. `host`가 아직 없으면(주문상세 — 열 때 읽는다) 자리표시 */
export function HostContactsProfile({
  host,
  contacts,
  showHostHome = true,
}: {
  host: { hostId: number; name: string | null; profileImageUrl: string | null } | undefined;
  contacts: Contacts;
  showHostHome?: boolean;
}) {
  // 소개 글 — 공연 상세 응답(GP-3 host)에 없어 호스트 홈 공개 값을 읽는다. 실패하면 소개 줄만 뺀다
  const intro = useQuery({
    ...hostDetailQuery(host?.hostId ?? 0),
    enabled: host !== undefined,
    select: (d) => d.introduce,
  });

  if (!host) {
    if (contacts.status === 'error') return <ContactsError onRetry={contacts.retry} />;
    return (
      <div aria-busy="true">
        <Flex direction="column" align="center" gap={2} fullWidth>
          <Skeleton shape="circle" height={100} />
          <Flex direction="column" align="center" gap={4} fullWidth>
            <Skeleton shape="text" width={120} height={28} />
            <Flex gap={3}>
              <Skeleton shape="circle" height={36} />
              <Skeleton shape="circle" height={36} />
              <Skeleton shape="circle" height={36} />
            </Flex>
          </Flex>
        </Flex>
      </div>
    );
  }

  return (
    <Flex direction="column" align="center" gap={2} fullWidth>
      {/* FIGMA-CUSTOM: 호스트 사진(gui 1948:17946 흰 원 100 + "프로필 이미지 기본") — 호스트 홈과 같이 Avatar 100 · 사진 없으면 기본 그림 */}
      <Avatar size={100} src={host.profileImageUrl} fallback="host" />
      <Flex direction="column" align="center" gap={4} fullWidth className={s.text}>
        <Flex direction="column" align="center" gap={1} fullWidth>
          <Txt typography="title" align="center" color={colors.textPrimaryLabel} lines={2}>
            {host.name ?? '호스트'}
          </Txt>
          {intro.data && (
            <Txt typography="headingSm" align="center" color={colors.textPrimaryLabel} lines={2}>
              {intro.data}
            </Txt>
          )}
        </Flex>
        <ContactIcons contacts={contacts} hostId={showHostHome ? host.hostId : undefined} />
      </Flex>
    </Flex>
  );
}

// "불러오지 못했어요"는 공용 `InlineError`(patterns §9)
const ContactsError = ({ onRetry }: { onRetry: () => void }) => (
  <InlineError message="연락처를 불러오지 못했어요." onRetry={onRetry} />
);

/**
 * 연락처 아이콘 줄(GUI 로컬 "호스트홈_연락처" 원 36). 전화 · 이메일 · 기타 글자 → 연락처 팝업(`1529:13695`),
 * 인스타그램 → 팝업 [인스타그램 바로가기](`2083:51767`, #457 — 호스트 홈 화면의 아이콘은 #281대로 바로 새 탭), 유튜브 · 오픈채팅 → 새 탭,
 * 로그인 전 가린 값 → "로그인이 필요해요"(`1484:8106`). `hostId`를 주면 맨 끝에 호스트 홈 아이콘(`1948:17963`).
 * 오버레이 안에서 쓴다 — 이동은 `replace`(patterns §6).
 */
export function ContactIcons({
  contacts,
  hostId,
  align = 'center',
}: {
  contacts: Contacts;
  hostId?: number;
  align?: 'center' | 'start';
}) {
  const router = useRouter();
  const { status, items } = contacts;
  if (status === 'error') return <ContactsError onRetry={contacts.retry} />;
  const busy = status === 'pending' || status === 'idle';
  if (items.length === 0 && !busy && hostId === undefined) {
    return (
      <Txt as="p" typography="bodyMd" color={colors.textTertiary}>
        등록된 연락처가 없어요
      </Txt>
    );
  }
  return (
    <ul className={s.icons[align]} aria-label="연락처" aria-busy={busy || undefined}>
      {busy && items.length === 0 && (
        <li>
          <Skeleton shape="circle" height={36} />
        </li>
      )}
      {items.map((c, i) => {
        // 확정된(`ready`) 가린 값은 로그인 전이다. 확인 중인 가린 값은 잠깐 막는다 — 원문이 오면 팝업으로
        const tap = hostContactTapOf(c, status === 'ready', { instagramPopup: true });
        return (
          <li key={`${c.type}-${i}`}>
            {tap === 'link' && c.href ? (
              <a
                href={c.href}
                target="_blank"
                rel="noopener noreferrer"
                className={s.iconButton}
                aria-label={`${c.label} 열기`}
              >
                <Icon {...HOST_CONTACT_ICON[c.type]} />
              </a>
            ) : (
              <button
                type="button"
                className={s.iconButton}
                aria-label={`연락처 보기 — ${c.label}`}
                disabled={tap === 'sheet'}
                onClick={() => {
                  if (tap === 'login') void openLoginForContacts(router.replace);
                  else openHostContactPopup(c);
                }}
              >
                <Icon {...HOST_CONTACT_ICON[c.type]} />
              </button>
            )}
          </li>
        );
      })}
      {hostId !== undefined && (
        <li>
          <Link href={hostHref(hostId)} replace className={s.iconButton} aria-label="호스트 홈">
            <Icon name="home" variant="filled" />
          </Link>
        </li>
      )}
    </ul>
  );
}
