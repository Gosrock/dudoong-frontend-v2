import { Txt, type TxtProps } from '@/ui/primitives/Txt';

import * as s from './IntermediaryNotice.css';

/**
 * 중개자 고지 — legal-copy A-1 그대로(약관 제3조③·제19조③). 공연 상세(판매정보 상자 안 · PC 요약 표 아래)와 PC 체크아웃 공연 요약 아래가 쓴다 — 자리는 쓰는 쪽이 정한다.
 * 마지막 문장 "'판매정보'와" → "호스트가 공연 상세에 안내한 환불 기준과"는 운영 확정본(B28 · 백엔드 #928, 2026-11-04).
 * 문구를 바꾸거나 빼지 않는다(legal-copy). 이용약관 링크는 v2 경로 `/meta/term`(새 창).
 */
export function IntermediaryNotice(style: Pick<TxtProps, 'typography' | 'color'>) {
  return (
    <Txt as="p" {...style}>
      두둥은 통신판매중개자로서 공연의 당사자가 아니며, 공연의 내용과 진행은 호스트가 책임집니다.
      두둥티켓(호스트 계좌 입금) 대금의 환불도 호스트가 직접 하며, 호스트가 공연 상세에 안내한 환불
      기준이 우선합니다. 취소·환불 규정은 호스트가 공연 상세에 안내한 환불 기준과{' '}
      <a href="/meta/term" target="_blank" rel="noopener noreferrer" className={s.link}>
        이용약관
      </a>
      에서 확인할 수 있습니다.
    </Txt>
  );
}
