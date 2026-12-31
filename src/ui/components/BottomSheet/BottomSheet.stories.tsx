import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { Icon } from '../../icons/Icon';
import { Flex } from '../../primitives/Flex';
import { Txt } from '../../primitives/Txt';
import { playOverlayBasics } from '../../stories/overlayPlay';
import { colors } from '../../theme/colors';
import { Button } from '../Button/Button';
import { BottomSheet, type BottomSheetProps } from './BottomSheet';

type DemoProps = Omit<BottomSheetProps, 'open' | 'onOpenChange'> & { defaultOpen?: boolean };

function Demo({ defaultOpen = false, ...props }: DemoProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <>
      <Button onClick={() => setOpen(true)}>열기</Button>
      <BottomSheet {...props} open={open} onOpenChange={setOpen} />
    </>
  );
}

const ticket = (
  <Flex direction="column" gap={1} fullWidth>
    <Flex justify="space-between" fullWidth>
      <Txt typography="headingSmEmphasized">얼리버드</Txt>
      <Txt typography="headingSmEmphasized">6,000 ₩</Txt>
    </Flex>
    <Txt typography="labelSm">얼리버드 전용 할인 티켓</Txt>
    <Txt typography="labelXs" color={colors.textSecondary}>
      인당 3매 제한 / 호스트 승인 후 확정
    </Txt>
  </Flex>
);

const meta = {
  title: 'Components/BottomSheet',
  component: Demo,
  args: {
    title: '티켓 선택',
    hideTitle: true,
    children: (
      <Flex direction="column" gap={5} fullWidth>
        {ticket}
        {ticket}
      </Flex>
    ),
  },
} satisfies Meta<typeof Demo>;
export default meta;

type Story = StoryObj<typeof meta>;

/** GUI `331:5853` — 화면 제목 없음(접근성 이름만), 손잡이(chevron-down), 내용 높이 */
export const Default: Story = {
  play: ({ canvasElement }) =>
    playOverlayBasics({ canvasElement, trigger: '열기', name: '티켓 선택' }),
};

export const Opened: Story = { args: { defaultOpen: true } };

/** 제목·설명 + 하단 고정 버튼 영역 */
export const WithTitleAndFooter: Story = {
  args: {
    hideTitle: false,
    title: '선물하기',
    description: '티켓을 선물하시겠습니까?\n받는 사람이 수락할 때까지 선물 대기 상태가 됩니다.',
    footer: (
      <Button size="lg" fullWidth>
        선물하기
      </Button>
    ),
  },
  play: ({ canvasElement }) =>
    playOverlayBasics({ canvasElement, trigger: '열기', name: '선물하기' }),
};

/** 내용이 길면 본문만 스크롤되고 버튼 영역은 남는다 */
export const LongContent: Story = {
  args: {
    defaultOpen: true,
    hideTitle: false,
    title: '유의사항',
    children: (
      <Flex direction="column" gap={3} fullWidth>
        {Array.from({ length: 30 }, (_, i) => (
          <Txt key={i} typography="bodyMd">
            {i + 1}. 공연 시작 후에는 주문을 취소할 수 없어요.
          </Txt>
        ))}
      </Flex>
    ),
    footer: <Button size="lg">확인</Button>,
  },
};

/** 입력칸 — iOS 키보드 회피(`useSheetKeyboard`)는 실기기에서 확인 */
export const WithInput: Story = {
  args: {
    defaultOpen: true,
    hideTitle: false,
    title: '거절 사유',
    children: <input aria-label="사유" placeholder="사유를 입력해 주세요" style={{ height: 44 }} />,
    footer: <Button size="lg">보내기</Button>,
  },
};

/** flat — 호스팅 시트(GUI `994:1154` 주문 상세): 위 모서리 16 · 막대 손잡이 · ✕ · 사이 24 · 구분선 없음, 제목 18 · 설명 Body/md */
export const Flat: Story = {
  args: {
    variant: 'flat',
    hideTitle: false,
    title: '이찬진',
    titleSize: 'md2',
    description: 'R10000071',
    descriptionStyle: 'body',
    footer: (
      <>
        <Button variant="secondary" size="lg">
          거절
        </Button>
        <Button size="lg">승인</Button>
      </>
    ),
  },
  play: ({ canvasElement }) =>
    playOverlayBasics({ canvasElement, trigger: '열기', name: '이찬진' }),
};

/** flat + 머리 앞 슬롯 — 옵션 상세(GUI `943:2221`): [✎ 수정] 왼쪽 + ✕ 오른쪽, 제목은 접근성 이름만 */
export const FlatHeaderStart: Story = {
  args: {
    variant: 'flat',
    title: '옵션 상세',
    hideTitle: true,
    headerStart: (
      <Button variant="secondary" size="sm">
        수정
      </Button>
    ),
  },
  play: ({ canvasElement }) =>
    playOverlayBasics({ canvasElement, trigger: '열기', name: '옵션 상세' }),
};

/** raised — DS `surface=raised`(`835:2799`, 2026-11-28 판) · 선물 확인 시트: 위 모서리 16 · 테두리 · 그림자 없음 · 막대 · 제목 24 가운데 · 설명 Label/md · 묶음 ↔ 버튼 24 · 버튼 사이 8 */
export const Raised: Story = {
  args: {
    variant: 'raised',
    hideTitle: false,
    title: '선물을 거절하시겠습니까?',
    description: '확인을 누르시면 해당 티켓 선물이 반환됩니다.',
    children: undefined,
    footer: (
      <>
        <Button variant="secondary" size="lg">
          아니오
        </Button>
        <Button size="lg">예</Button>
      </>
    ),
  },
  play: ({ canvasElement }) =>
    playOverlayBasics({ canvasElement, trigger: '열기', name: '선물을 거절하시겠습니까?' }),
};

/** rounded — 공연 상세 시트(GUI `1948:39697` 티켓 구매하기 · `1383:40495` 호스트 연락처): raised + 위 모서리 16 · 제목 숨김 · 버튼 줄 한 덩어리 */
export const Rounded: Story = {
  args: {
    variant: 'rounded',
    hideTitle: true,
    title: '티켓 종류',
    footer: (
      <div style={{ display: 'flex', gap: 12, width: '100%' }}>
        <Button variant="tonal" size="lg" icon={<Icon name="chat" />} aria-label="문의하기" />
        <Button size="lg" fullWidth>
          티켓 구매하기
        </Button>
      </div>
    ),
  },
  play: ({ canvasElement }) =>
    playOverlayBasics({ canvasElement, trigger: '열기', name: '티켓 종류' }),
};
