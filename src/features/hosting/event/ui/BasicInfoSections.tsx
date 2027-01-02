'use client';

import { useRef } from 'react';
import type { UseFormRegister } from 'react-hook-form';

import { EVENT_CONTACT_VALUE_MAX, EVENT_TAGS_MAX } from '@/api/event/schema';
import { REFUND_POLICY_MAX } from '@/api/shared/common-schema';
import type { HostContactInput } from '@/features/hosting/shared/model/host-fields';
import { ContactRows } from '@/features/hosting/shared/ui/ContactRows';
import { FieldError, FormSection } from '@/features/hosting/shared/ui/EditorParts';
import { desktopOnly, mobileOnly } from '@/features/hosting/shared/ui/EditorParts.css';
import { TAG_CATEGORY_LABEL } from '@/features/shared/event-labels';
import { Button } from '@/ui/components/Button/Button';
import { DatePicker } from '@/ui/components/DatePicker/DatePicker';
import { Input } from '@/ui/components/Input/Input';
import { Radio, RadioGroup } from '@/ui/components/Radio/Radio';
import { TagButtonGroup } from '@/ui/components/TagButton/TagButton';
import { TextArea } from '@/ui/components/TextArea/TextArea';
import { TimePicker } from '@/ui/components/TimePicker/TimePicker';
import { useMediaQueries } from '@/ui/hooks/useMediaQueries';
import { Icon } from '@/ui/icons/Icon';
import { Illustration } from '@/ui/illustrations/Illustration';
import { Flex } from '@/ui/primitives/Flex';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import { type BasicInfoValues, isBlankContact } from '../model/basic-info-form';
import type { useEventBasicInfo } from '../model/useEventBasicInfo';
import * as s from './BasicInfoSections.css';
import { KakaoMapPreview, openAddressSearch } from './PlaceParts';

/**
 * 기본 정보(`EventInfoView`)의 칸 묶음들. 묶음마다 훅 결과에서 자기 몫만 받는다(코드 패턴 점검 A24 · A25).
 * 글자 칸은 RHF `register` + `readOnly`, 그 밖은 훅의 동작(읽기 전용이면 훅이 무시한다).
 */
type BasicInfo = ReturnType<typeof useEventBasicInfo>;
type Register = UseFormRegister<BasicInfoValues>;
/** 보일 칸 오류(언제 보일지는 화면이 `attempted`로 정한다) */
type Show = (error: string | null | undefined) => string | undefined;

/**
 * 포스터 — 제목 + 안내 + 포스터(모바일 180×255 모서리 8 · PC 270×381 모서리 12) + [이미지 업로드]/[이미지 수정].
 * 버튼은 모바일 primary 2 · `image` · 폭 180 가운데(`2959:55506`), PC Secondary · `image-add`(`748:34516`) — 같은 DOM, CSS로 바꾼다.
 * 업로드는 PE-10 발급 → S3 → key(L). 형식 검사는 서버 발급 단계(`UPLOAD_INVALID_EXTENSION`)
 */
export function PosterSection({
  poster,
  readOnly,
}: {
  poster: BasicInfo['poster'];
  readOnly: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className={s.posterColumn} data-testid="poster">
      <FormSection
        responsive
        loose
        title="공연 포스터"
        description={
          '포스터 이미지는 표준 종이규격 (A,B)에 최적화되어 있어요.\n사진형식은 JPG, JPEG, PNG만 가능해요.'
        }
      >
        <div className={s.posterBody}>
          {poster.url ? (
            // 올린 포스터 미리보기(서버·S3 주소 그대로 — v1 #378 `/_next/image` 차단)
            // eslint-disable-next-line @next/next/no-img-element
            <img className={s.poster} src={poster.url} alt="포스터 미리보기" />
          ) : (
            <Illustration name="poster-placeholder" width={180} className={s.poster} />
          )}
          {!readOnly && (
            <>
              <input
                ref={input}
                type="file"
                accept="image/jpeg,image/png"
                aria-label="포스터 올리기"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) void poster.change(file);
                }}
              />
              <Button
                variant="secondary"
                className={s.posterButton}
                icon={
                  <>
                    <Icon name="image" variant="filled" className={s.posterIconMobile} />
                    <Icon name="image-add" className={s.posterIconDesktop} />
                  </>
                }
                loading={poster.uploading}
                onClick={() => input.current?.click()}
              >
                {poster.url ? '이미지 수정' : '이미지 업로드'}
              </Button>
            </>
          )}
          {poster.error && (
            <div role="alert">
              <Flex gap={2} align="center" wrap>
                <Txt typography="bodySm" color={colors.textDangerLabel}>
                  {poster.error}
                </Txt>
                {!readOnly && poster.canRetry && (
                  <Button variant="secondary" size="sm" onClick={poster.retry}>
                    다시 시도
                  </Button>
                )}
              </Flex>
            </div>
          )}
        </div>
      </FormSection>
    </div>
  );
}

/** 일정 — 날짜 1칸 + 시작 ~ 종료. 종료 ≤ 시작이면 다음 날 안내 */
export function ScheduleSection({
  register,
  schedule,
  error,
  serverError,
  readOnly,
}: {
  register: Register;
  schedule: BasicInfo['schedule'];
  error: string | undefined;
  serverError: string | undefined;
  readOnly: boolean;
}) {
  return (
    <FormSection title="공연 일정" required responsive>
      <div className={s.schedule}>
        <DatePicker
          aria-label="날짜"
          className={s.date}
          placeholder="날짜 선택"
          readOnly={readOnly}
          {...register('schedule.date')}
        />
        <div className={s.times}>
          <TimePicker
            aria-label="시작 시각"
            className={s.time}
            placeholder="시작 시간"
            readOnly={readOnly}
            {...register('schedule.startTime')}
          />
          <Txt typography="labelLgMedium" aria-hidden className={s.tilde}>
            ~
          </Txt>
          <TimePicker
            aria-label="종료 시각"
            className={s.time}
            placeholder="종료 시간"
            readOnly={readOnly}
            {...register('schedule.endTime')}
          />
        </div>
      </div>
      {schedule.range?.overnight && (
        <p data-testid="overnight" className={s.note}>
          <Txt typography="bodySm" color={colors.textSecondaryLabel}>
            종료 시각이 시작보다 빨라 다음 날 끝나는 공연으로 저장돼요.
          </Txt>
        </p>
      )}
      <FieldError>{error ?? serverError}</FieldError>
    </FormSection>
  );
}

/** 장소 — 주소(검색 칸 → 우편번호 창) · 공연장 이름 · 상세주소(PC는 둘이 한 줄) · 지도 미리보기 */
export function PlaceSection({
  register,
  value,
  place,
  error,
  readOnly,
}: {
  register: Register;
  value: BasicInfoValues['place'];
  place: BasicInfo['place'];
  /** 칸 오류(좌표 찾기 실패 안내가 이미 있으면 겹쳐 띄우지 않는다 — 화면이 거른다) */
  error: string | null | undefined;
  readOnly: boolean;
}) {
  const addressInput = useRef<HTMLInputElement>(null);
  const mapUnavailable = place.lookupFailure === 'unavailable';
  const pickAddress = async () => {
    if (readOnly) return;
    const address = await openAddressSearch();
    if (address) void place.selectAddress(address);
  };
  return (
    <FormSection title="공연 장소" required responsive>
      {/* Search Field(DS `73:19`) 모양 — 값은 우편번호 창에서만 받는다(직접 입력 없음, P11-L 결정 8) */}
      <Input
        ref={addressInput}
        aria-label="주소 검색"
        placeholder="주소 입력"
        readOnly
        value={value.address}
        onClick={() => void pickAddress()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            void pickAddress();
          }
        }}
        trailing={
          readOnly ? undefined : (
            <span className={s.addressButtons}>
              {value.address && (
                <button
                  type="button"
                  className={s.iconButton}
                  aria-label="주소 지우기"
                  onClick={() => {
                    void place.selectAddress('');
                    // 버튼이 사라지므로 포커스를 칸으로
                    addressInput.current?.focus();
                  }}
                >
                  <Icon name="close" className={s.clearIcon} />
                </button>
              )}
              <button
                type="button"
                className={s.iconButton}
                aria-label="주소 검색 열기"
                onClick={() => void pickAddress()}
              >
                <Icon name="search" size={20} />
              </button>
            </span>
          )
        }
      />
      {place.geocoding && (
        <Txt typography="bodySm" color={colors.textSecondaryLabel}>
          위치를 찾는 중
        </Txt>
      )}
      {/* 지도 서비스 실패(`unavailable`)는 칸 위 안내 대신 지도 칸 일러스트 + 문구로 알린다(GUI `1269:29502`·`1277:29907`, #181) */}
      <FieldError>{mapUnavailable ? null : place.lookupError}</FieldError>
      <div className={s.placeRow}>
        <Input
          aria-label="공연장 이름"
          placeholder="공연장 이름 (예: 두둥 클럽)"
          readOnly={readOnly}
          showCount={false}
          {...register('place.name')}
        />
        <Input
          aria-label="상세주소"
          placeholder="상세 주소 추가 (예: 지하 1층)"
          readOnly={readOnly}
          showCount={false}
          {...register('place.detailAddress')}
        />
      </div>
      <KakaoMapPreview
        latitude={value.latitude}
        longitude={value.longitude}
        unavailable={mapUnavailable}
      />
      {/* 좌표 찾기 실패 안내가 이미 위(또는 지도 칸)에 있으면 같은 칸 오류("다른 주소를 골라 주세요")를 겹쳐 띄우지 않는다(#92-1) */}
      <FieldError>{place.lookupError ? null : error}</FieldError>
    </FormSection>
  );
}

/**
 * 티켓 여부 — 라디오 2개. 등록 뒤에는 잠긴다.
 * PC는 잠기기 전에도 제목 옆에 빨간 글자로 미리 알린다(`748:34543`). 모바일 시안에는 없어 잠긴 뒤 라디오 아래 안내만(🤖)
 */
export function HasTicketSection({
  value,
  hasTicket,
  serverError,
  readOnly,
}: {
  value: boolean;
  hasTicket: BasicInfo['hasTicket'];
  serverError: string | undefined;
  readOnly: boolean;
}) {
  return (
    <FormSection
      responsive
      loose
      title="티켓 여부"
      required
      requiredNote={<span className={s.lockNote}>(등록 후에는 바꿀 수 없어요)</span>}
      description={
        // 모바일은 문장마다 한 줄 · "해요"(`748:33498`), PC는 한 문단 · "합니다"(`748:34544`)
        <>
          버스킹처럼 티켓 없이 진행되는 공연은 티켓 없음을 선택하세요.
          <br className={mobileOnly} /> 무료 티켓을 발급하는 경우에도 티켓 있음을 선택해야{' '}
          <span className={mobileOnly}>해요.</span>
          <span className={desktopOnly}>합니다.</span>
        </>
      }
    >
      <RadioGroup
        aria-label="티켓 여부"
        className={s.radios}
        value={value ? 'yes' : 'no'}
        disabled={readOnly || hasTicket.locked}
        onValueChange={(v) => hasTicket.set(v === 'yes')}
      >
        {/* FIGMA-CUSTOM: 라디오 글자(gui 748:33502 · 748:34548)가 DS `Body/lg` 400을 `Label/lg/medium` 500으로 덮어씀 → DS(변형) */}
        <Radio value="yes" label={<Txt typography="labelLgMedium">티켓 있음</Txt>} />
        <Radio value="no" label={<Txt typography="labelLgMedium">티켓 없음</Txt>} />
      </RadioGroup>
      {hasTicket.locked && (
        <p data-testid="has-ticket-locked" className={`${s.note} ${mobileOnly}`}>
          <Txt typography="bodySm" color={colors.textSecondaryLabel}>
            등록 후에는 바꿀 수 없어요
          </Txt>
        </p>
      )}
      <FieldError>{serverError}</FieldError>
    </FormSection>
  );
}

/** 문의처 — 줄마다 유형 드롭다운 + 값 + ✕, [+ 문의처 추가](DS primary 2 small 아이콘 + 글자 — Design Sync #398 · #399, 2026-11-29. 옛 Secondary medium) */
export function ContactsSection({
  register,
  values,
  contacts,
  errors,
  serverError,
  show,
  readOnly,
}: {
  register: Register;
  values: readonly HostContactInput[];
  contacts: BasicInfo['contacts'];
  errors: readonly (string | null)[];
  serverError: string | undefined;
  show: Show;
  readOnly: boolean;
}) {
  const viewport = useMediaQueries();
  return (
    <FormSection
      responsive
      title="문의처"
      required
      description="공연관련 문의를 받을 연락처를 입력해 주세요."
      testId="contacts"
    >
      <ContactRows
        noun="문의처"
        rows={contacts.rows}
        values={values}
        register={(i) => register(`contacts.${i}.value`)}
        setType={contacts.setType}
        errorOf={(i) => show(errors[i])}
        maxLengthOf={() => EVENT_CONTACT_VALUE_MAX}
        // 빈 줄 하나뿐이면 지울 것이 없다(입력 전 `2959:56845` — ✕ 없음)
        canRemove={!readOnly && !(values.length === 1 && values.every(isBlankContact))}
        onRemove={contacts.remove}
        readOnly={readOnly}
        emptyPlaceholder={viewport === 'mobile' ? MOBILE_EMAIL_PLACEHOLDER : undefined}
        classes={CONTACT_CLASSES}
      />
      <FieldError>{serverError}</FieldError>
      {contacts.canAdd && (
        <div>
          <Button
            variant="tonal"
            size="sm"
            icon={<Icon name="add" className={s.addIcon} />}
            onClick={contacts.add}
          >
            문의처 추가
          </Button>
        </div>
      )}
    </FormSection>
  );
}

/**
 * 취소·환불 기준(#848, 선택) — 여러 줄 칸 + 글자 수. 비우면 두둥 기본 문구만 보인다(사용자 결정 2027-01-01).
 * 모바일은 시안대로(`2959:57686` — 제목 ↔ 칸 16 · 칸 133). PC 시안에는 아직 없어 모바일과 같은 모양(🤖)
 */
export function RefundPolicySection({
  register,
  error,
  readOnly,
}: {
  register: Register;
  error: string | undefined;
  readOnly: boolean;
}) {
  return (
    <FormSection
      responsive
      loose
      title="취소·환불 기준"
      description="두둥티켓을 구매자가 취소할 때 적용할 기준이에요. 비워 두면 두둥 기본 기준만 보여요. 바꿔도 이미 들어온 주문에는 적용되지 않아요."
      testId="refund-policy-field"
    >
      <TextArea
        aria-label="취소·환불 기준"
        placeholder="예: 공연 3일 전까지 전액 환불, 그 뒤로는 환불되지 않아요."
        className={s.refundPolicy}
        maxLength={REFUND_POLICY_MAX}
        readOnly={readOnly}
        error={error}
        {...register('refundPolicy')}
      />
    </FormSection>
  );
}

/** 이메일 견본 — 모바일만(`748:33514`), PC는 기본 "example@dudoong.com"(`748:35291`) */
const MOBILE_EMAIL_PLACEHOLDER = 'du@dudoong.com';

const CONTACT_CLASSES = {
  row: s.contactRow,
  type: s.contactType,
  value: s.contactValue,
  remove: s.removeButton,
};

/**
 * 태그 — 서버 분류(`category`)별 묶음(GUI `1590:805` 모바일 · `1590:832` PC, Design Sync #316 · #317): 분류 이름 Label/sm
 * `text/secondary-label` + 칩 줄(글자 폭대로 줄바꿈, 칸 · 줄 사이 10). 묶음 사이 16 · 이름 ↔ 칩 8. 10개 한도는 모든 묶음 합이다.
 * 안내 문구는 모바일 · PC 같다(Design Sync #661)
 */
export function TagsSection({
  value,
  tags,
  serverError,
  readOnly,
}: {
  value: readonly number[];
  tags: BasicInfo['tags'];
  serverError: string | undefined;
  readOnly: boolean;
}) {
  const full = value.length >= EVENT_TAGS_MAX;
  return (
    <FormSection
      responsive
      title="태그"
      description={`공연과 관련된 태그를 선택해 주세요. (최대 ${EVENT_TAGS_MAX}개까지 선택 가능)`}
    >
      <Flex direction="column" gap={4} className={s.tagGroups} data-testid="tag-groups">
        {tags.groups.map((g, i) => {
          const label = TAG_CATEGORY_LABEL[g.category];
          const labelId = `tag-group-${i}`;
          const ids = new Set(g.tags.map((t) => t.tagId));
          const inGroup = value.filter((id) => ids.has(id)).map(String);
          return (
            // 모르는 분류가 여럿이면 모두 UNKNOWN — 순서를 key에 섞는다
            <Flex key={`${g.category}-${i}`} direction="column" gap={2}>
              <span id={labelId} className={s.tagLabel}>
                <Txt typography="labelSm" color={colors.textSecondaryLabel}>
                  {label}
                </Txt>
              </span>
              <TagButtonGroup
                aria-labelledby={labelId}
                className={s.tags}
                full={full}
                disabled={readOnly}
                options={g.tags.map((t) => ({ value: String(t.tagId), label: t.name }))}
                value={inGroup}
                onChange={(next) => {
                  const now = new Set(inGroup);
                  const changed =
                    next.find((v) => !now.has(v)) ?? inGroup.find((v) => !next.includes(v)) ?? null;
                  if (changed !== null) tags.toggle(Number(changed));
                }}
              />
            </Flex>
          );
        })}
      </Flex>
      <FieldError>{serverError}</FieldError>
    </FormSection>
  );
}
