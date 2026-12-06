'use client';

import { Input } from '@/ui/components/Input/Input';
import { Radio, RadioGroup } from '@/ui/components/Radio/Radio';
import { Flex } from '@/ui/primitives/Flex';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import * as s from './OrderDetailOverlay.css';

/**
 * 사유 고르기 — 거절(GUI `1029:6920` · `996:1410`)과 승인 후 취소(`1029:7509` · `1000:1695`)가 같은 모양: DS Radio 4개(세로) →
 * "기타 - 직접 입력"을 고르면 DS input Field(들여쓰기 28) + 글자 수 "0/100"(오른쪽).
 * 모바일 거절 사유(`996:1410` "사유 목록")만 좌우 16 들여쓰기 — PC(`1029:6920`) · 모바일 취소(`1000:1695`)는 0(`indentMobile`).
 */
// FIGMA-CUSTOM: 글자 수 — DS Input 카운터(Label/sm 12 `text/tertiary`) 대신 Ready 화면 `Body/md` 14 `text/primary`
// (gui 1029:6920 · 1029:7509 · 996:1410 · 1000:1695 "글자 수", Ready 전수조사 2026-12-06 ①). 2단계 후보
export function ReasonFields<K extends string>({
  label,
  options,
  value,
  onValueChange,
  text,
  onTextChange,
  textMax,
  textLabel,
  textPlaceholder,
  textError,
  typeError,
  indentMobile = false,
}: {
  /** 라디오 묶음 이름(예: "거절 사유") */
  label: string;
  options: readonly { key: K; label: string }[];
  value: K | null;
  onValueChange: (key: K) => void;
  text: string;
  onTextChange: (text: string) => void;
  textMax: number;
  textLabel: string;
  textPlaceholder?: string;
  textError?: string;
  typeError?: string;
  /** 모바일에서 좌우 16 들여쓰기(거절 사유 시트 `996:1410`) */
  indentMobile?: boolean;
}) {
  return (
    <Flex direction="column" gap={3} className={indentMobile ? s.reasonsIndentMobile : undefined}>
      <RadioGroup
        aria-label={label}
        className={s.reasons}
        value={value ?? ''}
        onValueChange={(v) => onValueChange(v as K)}
      >
        {options.map((r) => (
          <Radio
            key={r.key}
            value={r.key}
            // 사유 글자 14 · 줄 사이 12(GUI 1029:7095 · 1029:7509 · 1029:6920, I-h4)
            size="sm"
            label={r.key === 'ETC' ? '기타 - 직접 입력' : r.label}
          />
        ))}
      </RadioGroup>
      {value === 'ETC' && (
        <div className={s.reasonText}>
          <Input
            aria-label={textLabel}
            placeholder={textPlaceholder ?? `최대 ${textMax}자 입력 가능`}
            maxLength={textMax}
            showCount={false}
            value={text}
            onChange={(e) => onTextChange(e.target.value)}
            error={textError}
          />
          <p className={s.reasonCount} aria-hidden>
            <Txt typography="bodyMd" color={colors.textPrimary}>
              {text.length}/{textMax}
            </Txt>
          </p>
        </div>
      )}
      {typeError && (
        <Txt as="p" typography="bodySm" color={colors.textDangerLabel}>
          {typeError}
        </Txt>
      )}
    </Flex>
  );
}
