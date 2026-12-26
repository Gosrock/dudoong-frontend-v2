'use client';

import { overlay } from 'overlay-kit';

import { NoticeBox } from '@/features/hosting/shared/ui/NoticeBox';
import { ResponsiveOverlay } from '@/ui/components/BottomSheet/ResponsiveOverlay';
import { Button } from '@/ui/components/Button/Button';
import { openConfirm } from '@/ui/components/EasyOverlay/EasyOverlay';
import { Flex } from '@/ui/primitives/Flex';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import { OptionRow } from './TicketParts';
import * as s from './TicketParts.css';

/**
 * "티켓 옵션이란?" 가이드 — GUI `924:1281`(모바일 시트) · `956:3157`(PC 모달), #49. DS `ResponsiveOverlay`.
 * 본문 둘째 줄의 "입금자명"은 뺐다(🤖 약관 제19조⑥ 금지 규칙 — 옵션으로 입금 정보를 받는 안내로 읽힐 수 있다, implementation-log P12-V)
 */
export function openOptionGuide() {
  overlay.open(({ isOpen, close, unmount }) => (
    <ResponsiveOverlay
      open={isOpen}
      onOpenChange={(o) => !o && close()}
      // PC 모달 520 · 안쪽 24 · 간격 24(GUI 956:* 티켓 옵션 모달, I-h1)
      modalSize="lg"
      sheetVariant="flat"
      onExited={unmount}
      title="티켓 옵션이란?"
      footer={
        <Button size="lg" fullWidth onClick={close}>
          확인
        </Button>
      }
    >
      <div className={s.guideBody} data-testid="option-guide">
        <div>
          <Txt as="p" typography="bodyMd">
            티켓을 구매할 때 필요한 정보를 받거나, 추가 상품을 팔 수 있는 기능이에요.
            {/* PC만 첫 문장 뒤에서 줄을 바꾼다(GUI `956:3269` — 모바일 `924:1281`은 이어 쓴다) */}
            <br className={s.desktopBreak} /> 옵션은 티켓별로 추가할 수 있고, 원하는 옵션이 없다면
            직접 만들 수 있어요.
          </Txt>
          <ul className={s.bullets}>
            <li>
              <Txt typography="bodyMd">주관식 질문으로 학번 등을 입력받을 수 있어요.</Txt>
            </li>
            <li>
              <Txt typography="bodyMd">
                선택형 질문으로 뒤풀이 참석 등의 옵션을 선택할 수 있어요.
              </Txt>
            </li>
            <li>
              <Txt typography="bodyMd">옵션 응답에 따라 가격을 인상할 수 있어요.</Txt>
            </li>
          </ul>
        </div>
        {/* 예시 두 묶음 사이 16, 묶음 안 라벨 → 행 8(GUI `924:1311` · `956:3270`) */}
        <Flex direction="column" gap={4}>
          <Flex direction="column" gap={2}>
            <Txt as="p" typography="labelSm" color={colors.textSecondaryLabel}>
              주관식 질문으로 정보 받기
            </Txt>
            <OptionRow
              name="예시1) 학번을 입력해 주세요"
              type="SUBJECTIVE"
              yesAdditionalPrice={null}
            />
          </Flex>
          <Flex direction="column" gap={2}>
            <Txt as="p" typography="labelSm" color={colors.textSecondaryLabel}>
              선택형 질문으로 추가 상품 팔기
            </Txt>
            <OptionRow name="예시2) 뒤풀이 참석" type="YES_NO" yesAdditionalPrice={1000} />
          </Flex>
        </Flex>
        <NoticeBox icon="important">판매가 시작되면 옵션 이름과 설명만 바꿀 수 있어요.</NoticeBox>
      </div>
    </ResponsiveOverlay>
  ));
}

/**
 * "관리자 승인이란?" — GUI `971:21949`(#47, DS `다이얼로그-버튼하나` = `Popup` 확인 버튼 하나). 문구는 GUI 그대로
 */
export function openApprovalGuide() {
  return openConfirm({
    title: '관리자 승인이란?',
    description:
      '관객의 주문을 관리자(마스터/매니저)가 승인해야 티켓 발급이 이루어져요. 관리자 승인은 공연 등록 후 예매자 관리 페이지에서 가능해요.',
    confirmLabel: '확인',
    cancelLabel: null,
  });
}
