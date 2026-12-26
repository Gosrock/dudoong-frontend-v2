'use client';

import { TICKET_DESCRIPTION_MAX, TICKET_NAME_MAX } from '@/api/ticket-item/schema';
import { FieldError, FormSection } from '@/features/hosting/shared/ui/EditorParts';
import { Button } from '@/ui/components/Button/Button';
import { Dropdown } from '@/ui/components/Dropdown/Dropdown';
import { Input } from '@/ui/components/Input/Input';
import { Radio, RadioGroup } from '@/ui/components/Radio/Radio';

import { PAY_TYPE_LABEL } from '../model/ticket-rules';
import type { useTicketForm } from '../model/useTicketForm';
import { MoneyInput } from './MoneyInput';
import type { TicketSectionProps } from './ticket-form-props';
import * as s from './TicketFormSections.css';

/** 티켓 종류(두둥 · 무료) — 잠긴 티켓은 바꿀 수 없다 */
export function PayTypeSection({ form, readOnly, err }: TicketSectionProps) {
  const disabled = readOnly || form.locks.locked;
  return (
    <FormSection
      loose
      title="티켓 종류"
      description="계좌 송금 옵션을 통해 수수료 없이 티켓값을 받을 수 있어요."
      dimmed={form.locks.locked}
    >
      <RadioGroup
        aria-label="티켓 종류"
        className={s.radios}
        value={form.values.payType}
        disabled={disabled}
        onValueChange={(p) => form.set.payType(p as typeof form.values.payType)}
      >
        {/* 막히면 라디오 글자도 회색(GUI `2448:9724` · `2448:9727` — 40%) */}
        <Radio value="DUDOONG" label={PAY_TYPE_LABEL.DUDOONG} disabled={disabled} />
        <Radio value="FREE" label={PAY_TYPE_LABEL.FREE} disabled={disabled} />
      </RadioGroup>
      <FieldError>{err('payType')}</FieldError>
    </FormSection>
  );
}

/** 티켓 이름 · 설명 */
export function NameSections({ form, readOnly, err }: TicketSectionProps) {
  return (
    <>
      <FormSection
        title="티켓 이름"
        required
        description="티켓의 성격이 잘 드러나는 이름을 써주세요."
        dimmed={form.locks.locked}
      >
        <Input
          aria-label="티켓 이름"
          className={form.locks.locked ? s.lockedInput : undefined}
          placeholder="예) 후원티켓"
          maxLength={TICKET_NAME_MAX}
          value={form.values.name}
          readOnly={readOnly || form.locks.locked}
          onChange={(e) => form.set.name(e.target.value)}
          error={err('name')}
        />
      </FormSection>

      <FormSection
        title="티켓 설명"
        description="티켓에 대한 추가 정보가 필요한 경우 작성해 주세요."
      >
        <Input
          aria-label="티켓 설명"
          placeholder="예) 해당 티켓은 후원 티켓으로 입장이 불가합니다."
          maxLength={TICKET_DESCRIPTION_MAX}
          value={form.values.description}
          readOnly={readOnly}
          onChange={(e) => form.set.description(e.target.value)}
          error={err('description')}
        />
      </FormSection>
    </>
  );
}

/** 가격(두둥만) | 판매 수량 — 1280~ 한 줄 */
export function PriceSupplySection({ form, readOnly, err }: TicketSectionProps) {
  const v = form.values;
  const locked = form.locks.locked;
  const supplyDisabled = readOnly || (v.unlimited && form.locks.limitedSupply);
  return (
    <div className={s.priceSupply}>
      {v.payType === 'DUDOONG' && (
        <FormSection title="티켓 가격" required dimmed={locked}>
          <MoneyInput
            aria-label="가격"
            className={locked ? `${s.narrow} ${s.lockedInput}` : s.narrow}
            placeholder="0"
            trailing="원"
            value={v.price}
            readOnly={readOnly || form.locks.locked}
            onValueChange={form.set.price}
            error={err('price')}
          />
        </FormSection>
      )}
      <FormSection title="판매 수량" required>
        <RadioGroup
          aria-label="판매 수량 방식"
          className={s.supplyRow}
          value={v.unlimited ? 'unlimited' : 'limited'}
          disabled={supplyDisabled}
          onValueChange={(next) => form.set.unlimited(next === 'unlimited')}
        >
          {/* 막히면 라디오 글자도 회색(GUI `2448:9758` · `2448:9762`). 제목은 수량 늘리기가 되므로 흐리지 않는다 */}
          <Radio value="unlimited" label="무제한" disabled={supplyDisabled} />
          <span className={s.supplyCount}>
            <Radio value="limited" label="수량 지정" disabled={supplyDisabled} />
            <Input
              aria-label="판매 수량"
              className={s.count}
              inputMode="numeric"
              placeholder="0"
              trailing="장"
              value={v.unlimited ? '' : v.supplyCount}
              // 무제한이어도 흰 칸(GUI `767:46664` · `821:25649`) — 숫자를 쓰면 '수량 지정'으로 바뀐다 🤖. 판매된 무제한 티켓은 바꿀 수 없어 막는다
              disabled={v.unlimited && supplyDisabled}
              readOnly={readOnly}
              onChange={(e) => {
                if (v.unlimited) form.set.unlimited(false);
                form.set.supplyCount(e.target.value);
              }}
            />
          </span>
        </RadioGroup>
        <FieldError>{err('supplyCount')}</FieldError>
      </FormSection>
    </div>
  );
}

/** 입금 계좌(두둥만) — 은행은 서버 목록에서 고른다(GUI는 자유 입력, 사용자 결정 2026-10-31) */
export function AccountSection({
  form,
  bank,
  readOnly,
  err,
}: TicketSectionProps & { bank: ReturnType<typeof useTicketForm>['bank'] }) {
  const v = form.values;
  const locked = form.locks.locked;
  return (
    <FormSection
      title="계좌번호 입력"
      required
      description="입금 받을 계좌 정보를 적어 주세요."
      dimmed={locked}
      // 은행 목록을 못 불러왔으면 [다시 불러오기]는 잠긴 티켓에서도 눌린다
      inactive={locked && bank.status !== 'error'}
    >
      <div className={s.account}>
        <div className={s.accountRow}>
          {/* GUI는 은행명 자유 입력 — 서버 은행 목록 선택(사용자 결정 2026-10-31, 디자이너에게 전달됨) */}
          <Dropdown
            aria-label="은행"
            placeholder={bank.status === 'error' ? '은행 목록을 못 불러왔어요' : '은행명'}
            options={bank.banks.map((b) => ({ value: b.code, label: b.name }))}
            value={bank.selected?.code ?? ''}
            disabled={readOnly || locked || bank.status !== 'success'}
            onValueChange={bank.select}
            error={err('bankCode')}
          />
          <Input
            aria-label="예금주"
            placeholder="예금주"
            className={locked ? s.lockedInput : undefined}
            value={v.accountHolder}
            readOnly={readOnly || locked}
            onChange={(e) => form.set.accountHolder(e.target.value)}
            error={err('accountHolder')}
          />
        </div>
        <Input
          aria-label="계좌번호"
          placeholder="계좌번호"
          inputMode="numeric"
          className={locked ? s.lockedInput : undefined}
          value={v.accountNumber}
          readOnly={readOnly || locked}
          onChange={(e) => form.set.accountNumber(e.target.value)}
          error={err('accountNumber')}
        />
        {bank.status === 'error' && (
          <Button variant="secondary" size="sm" onClick={bank.retry}>
            은행 목록 다시 불러오기
          </Button>
        )}
      </div>
    </FormSection>
  );
}
