'use client';

import { overlay } from 'overlay-kit';

import { browserLocation } from '@/features/shared/auth/model/browser-location';
import { loginHref } from '@/features/shared/auth/model/login-href';
import type { ContactLink, ContactType } from '@/features/shared/contact/model/contact-link';
import { Button } from '@/ui/components/Button/Button';
import { button } from '@/ui/components/Button/Button.css';
import { openConfirm } from '@/ui/components/EasyOverlay/EasyOverlay';
import { Modal } from '@/ui/components/Modal/Modal';
import { toast } from '@/ui/components/Toast/Toast';
import { Icon, type IconProps } from '@/ui/icons/Icon';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';
import { copyText } from '@/utils/copy-text';

import { hostContactPopupActionOf } from '../model/host-home-rules';
import * as s from './HostContactPopup.css';

/**
 * 연락처 유형 → 아이콘(GUI 로컬 컴포넌트 "호스트홈_연락처" `1478:7210`, Design Sync #269). 유튜브는 DS `ic_youtube`(11-15 판 —
 * 이슈 없이 생긴 새 세트, 사용자 허락), 기타는 `ic_link`. 모르는 유형은 링크. ⋯(전체 보기)는 `etc` filled.
 */
export const HOST_CONTACT_ICON: Record<ContactType, IconProps> = {
  PHONE: { name: 'phone-concept', variant: 'filled' },
  EMAIL: { name: 'mail-concept', variant: 'filled' },
  INSTAGRAM: { name: 'instagram' },
  OPEN_CHAT: { name: 'open-chat-concept', variant: 'filled' },
  YOUTUBE: { name: 'youtube', variant: 'filled' },
  ETC: { name: 'link-concept' },
  UNKNOWN: { name: 'link-concept' },
};

/** 연락처 유형 이름 — 팝업 제목 · 전체 보기 줄(GUI `1529:13695` · `1481:7194` — "이메일" · "전화번호" · "인스타그램" · "오픈채팅" · "유튜브" · "기타") */
export const CONTACT_LABEL: Record<ContactType, string> = {
  PHONE: '전화번호',
  EMAIL: '이메일',
  INSTAGRAM: '인스타그램',
  OPEN_CHAT: '오픈채팅',
  YOUTUBE: '유튜브',
  ETC: '기타',
  UNKNOWN: '연락처',
};

/**
 * 로그인 전에 가린 연락처(전화 · 이메일) 아이콘을 누르면 — "로그인이 필요해요"(GUI `1484:8106` DS 다이얼로그 · [취소] [로그인하기] — 그 자리를 카카오 로그인 버튼 [카카오 로그인]으로, 2026-11-16).
 * [카카오 로그인]이면 창이 닫히고(기록 항목을 돌려놓은 뒤) 지금 주소로 돌아오는 로그인으로 간다 — 닫히기 전에 이동하면 창이 기록을
 * 되돌리며 이동이 취소된다(`useCloseOnBack` release). 이동은 부르는 쪽이 정한다 — 화면은 `push`, 연락처 창 안은 `replace`.
 */
export async function openLoginForContacts(navigate: (href: string) => void) {
  const ok = await openConfirm({
    title: '로그인이 필요해요',
    description: '로그인하면 호스트의 전화번호와 이메일을 볼 수 있어요.',
    cancelLabel: '취소',
    confirmLabel: '카카오 로그인',
    // PC도 모바일 다이얼로그 모양 342 + 오른쪽 위 ✕(GUI `1539:15046` "다이얼로그_로그인 필요 + 닫기", Design Sync #291) — 확인 창 기본 모양(Q275)
    // 로그인으로 가는 버튼은 카카오 로그인 버튼(디자이너 요청 — GUI 코멘트 `2008666517`, 2026-11-15 "가이드대로")
    intent: 'kakaoLogin',
    // FIGMA-CUSTOM: 제목 18(gui 1484:8106 · PC 1539:15046) — DS 다이얼로그 16을 화면이 덮어씀(#866)
    titleSize: 'md2',
  });
  if (ok) navigate(loginHref(browserLocation.currentPath()));
}

/** 복사 토스트(GUI `1522:35609` "클립보드에 복사했어요." — 화면 위, Design Sync #288) */
export const CONTACT_COPIED = '클립보드에 복사했어요.';

/**
 * 연락처 팝업(GUI 로컬 컴포넌트 "연락처 팝업" `1529:13695` — 전화 `1529:13696` · 이메일 `1529:13846` · 기타 `1529:14462`,
 * PC `1529:13773` · `1529:13925` · `1529:14540`, Design Sync #281 · #287 · #291). 아이콘 하나를 누르면 뜬다.
 * 342 흰 판: 유형(가운데 `Heading/md2 - emphasized` 18) → 회색 값 칸(값 `Heading/md2` 18, #866 + 복사 32) → 꽉 찬 버튼(Primary medium).
 * 버튼은 전화 [전화 걸기] · 이메일 [메일 쓰기](`tel:` · `mailto:` 링크) · 인스타그램 [인스타그램 바로가기](새 탭 — 호스트 연락처 창에서만,
 * GUI `2083:51767` #457), 기타(글자) [닫기]. PC만 오른쪽 위 ✕(#291 — 기타의 [닫기] + ✕는 의도).
 * 복사하면 토스트 "클립보드에 복사했어요."(`1522:35609`, 팝업은 열린 채).
 */
export function openHostContactPopup(contact: Pick<ContactLink, 'type' | 'value' | 'href'>) {
  overlay.open(({ isOpen, close, unmount }) => (
    <HostContactPopup contact={contact} open={isOpen} onClose={close} onExited={unmount} />
  ));
}

function HostContactPopup({
  contact,
  open,
  onClose,
  onExited,
}: {
  contact: Pick<ContactLink, 'type' | 'value' | 'href'>;
  open: boolean;
  onClose: () => void;
  onExited: () => void;
}) {
  const action = hostContactPopupActionOf(contact);
  const label = CONTACT_LABEL[contact.type];
  const copy = async () => {
    // 복사한 값은 로그에 남기지 않는다(전화 · 이메일)
    if (await copyText(contact.value))
      toast(CONTACT_COPIED, { id: 'host-contact-copy', position: 'top' });
    else
      toast('복사하지 못했어요. 직접 선택해서 복사해 주세요.', {
        id: 'host-contact-copy',
        position: 'top',
      });
  };
  return (
    // FIGMA-CUSTOM: 연락처 팝업(gui 1529:13695 "연락처 팝업" — GUI 로컬 컴포넌트) 커스텀 → Modal `compact`(342 · PC만 ✕). DS 후보(design-system §3)
    <Modal
      open={open}
      onOpenChange={(o) => !o && onClose()}
      onExited={onExited}
      title={label}
      titleSize="md2"
      layout="compact"
      titleAlign="center"
      footer={
        action ? (
          <a
            href={action.href}
            {...(action.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            className={`${button({ variant: 'primary', size: 'md' })} ${s.actionLink}`}
          >
            {action.label}
          </a>
        ) : (
          <Button variant="primary" size="md" onClick={onClose}>
            닫기
          </Button>
        )
      }
    >
      <div className={s.popupValue}>
        <Txt typography="headingMd2" color={colors.textSecondaryLabel} className={s.popupText}>
          {contact.value}
        </Txt>
        {/* DS Button Secondary small 아이콘만(`1530:16511` "복사하기") + ic_link 16 */}
        <Button
          variant="secondary"
          size="sm"
          icon={<Icon name="link" className={s.copyIcon} />}
          aria-label={`${label} 복사`}
          onClick={() => void copy()}
        />
      </div>
    </Modal>
  );
}
