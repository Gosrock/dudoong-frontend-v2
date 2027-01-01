'use client';

import { Controller } from 'react-hook-form';

import { Input } from '@/ui/components/Input/Input';
import { SelectButton } from '@/ui/components/SelectButton/SelectButton';
import { Divider } from '@/ui/primitives/Divider';
import { Flex } from '@/ui/primitives/Flex';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';
import { formatWon } from '@/utils/money';

import type { CheckoutState } from '../model/useCheckout';
import { requiredMark } from './CheckoutForm.css';

// ─── 옵션 응답 ────────────────────────────────────────────────

type AnswerErrors = ({ answer?: { message?: string } } | undefined)[] | undefined;

/** 티켓 하나(또는 "모든 티켓 동일")의 옵션 응답 칸 — 예/아니오는 DS SelectButton, 주관식은 DS Input */
export function OptionFields({
  c,
  base,
  errors,
  idPrefix,
}: {
  c: CheckoutState;
  base: 'options.same' | `options.tickets.${number}`;
  errors: unknown;
  idPrefix: string;
}) {
  const fieldErrors = errors as AnswerErrors;
  return (
    <>
      {c.ticket.options.map((option, i) => {
        const name = `${base}.${i}.answer` as `options.same.${number}.answer`;
        const error = fieldErrors?.[i]?.answer?.message;
        const titleId = `${idPrefix}-option-${option.optionId}`;
        const optionName = option.name ?? '옵션';
        return (
          <Flex key={option.optionId} direction="column" gap={4} fullWidth>
            {i > 0 && <Divider />}
            <Flex direction="column" gap={2}>
              {/* 옵션 이름 · 추가 금액은 `Label/md`(GUI `2301:45924` · `2301:45925` · 모바일 `567:9741`, Design Sync #463 — 굵기 700 → 500) */}
              <Txt typography="labelMd" color={colors.textSecondaryLabel}>
                <span id={titleId}>{optionName}</span>
                {option.type === 'YES_NO' && option.yesAdditionalPrice ? (
                  <Txt typography="labelMd" color={colors.textBrandLabel}>
                    {` (+${formatWon(option.yesAdditionalPrice)})`}
                  </Txt>
                ) : null}
                {/* 옵션은 모두 필수다(서버 — `model/option-form.ts`) */}
                <span aria-hidden className={requiredMark}>
                  *
                </span>
              </Txt>
              {option.description && (
                <Txt typography="labelMd" color={colors.textTertiaryLabel}>
                  {option.description}
                </Txt>
              )}
            </Flex>
            {option.type === 'YES_NO' ? (
              <Controller
                control={c.form.control}
                name={name}
                render={({ field }) => (
                  <SelectButton
                    ref={field.ref}
                    aria-labelledby={titleId}
                    // 빈 제출 때 화면 순서로 첫 오류를 찾는 표시(`focusFirstError`)
                    aria-invalid={error ? true : undefined}
                    value={field.value ?? ''}
                    onValueChange={field.onChange}
                    onBlur={field.onBlur}
                    // 잠가도 고른 답은 보이게
                    readOnly={c.locked}
                    options={[
                      { value: 'YES', label: '예' },
                      // 주문상세(서버 글자)와 같은 "아니요"(시안은 "아니오", 2027-01-01)
                      { value: 'NO', label: '아니요' },
                    ]}
                  />
                )}
              />
            ) : (
              <Input
                aria-labelledby={titleId}
                placeholder="답변을 입력해 주세요"
                error={error}
                {...c.form.register(name)}
                // `register`의 disabled는 값을 지운다 — 칸만 잠근다
                disabled={c.locked}
              />
            )}
            {option.type === 'YES_NO' && error && (
              <Txt typography="labelSm" color={colors.textDangerLabel}>
                <span role="alert">{error}</span>
              </Txt>
            )}
          </Flex>
        );
      })}
    </>
  );
}
