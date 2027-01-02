'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useId } from 'react';

import { hostMembersQuery } from '@/api/host/queries';
import { HOST_INTRODUCE_MAX, HOST_NAME_MAX } from '@/api/host/schema';
import { HostingForbidden, HostingNotFound } from '@/features/hosting/access/HostingAccessRejected';
import { HostingBoundary } from '@/features/hosting/access/HostingBoundary';
import { usePurgeOnAccessLost } from '@/features/hosting/access/model/access-lost';
import { hostContactMaxLength } from '@/features/hosting/shared/model/host-fields';
import { ContactRows } from '@/features/hosting/shared/ui/ContactRows';
import { EditorBottomBar, useLeaveGuard } from '@/features/hosting/shared/ui/EditorParts';
import { desktopOnly, mobileOnly } from '@/features/hosting/shared/ui/EditorParts.css';
import { parseHostIdParam } from '@/features/shared/host-home/model/host-home-rules';
import { hostHref } from '@/features/shared/routes';
import { SHELL_IMMERSIVE_ATTR } from '@/features/shared/shell/shell.css';
import { Button } from '@/ui/components/Button/Button';
import { openConfirm } from '@/ui/components/EasyOverlay/EasyOverlay';
import { Header } from '@/ui/components/Header/Header';
import { Input } from '@/ui/components/Input/Input';
import * as field from '@/ui/components/Input/Input.css';
import { toast } from '@/ui/components/Toast/Toast';
import { useActivityMarker } from '@/ui/hooks/useActivityMarker';
import { useMediaQueries } from '@/ui/hooks/useMediaQueries';
import { Icon } from '@/ui/icons/Icon';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import * as c from './CreateHostView.css';
import * as s from './HostManage.css';
import * as v from './HostSettingsView.css';
import { deleteHostConfirmDescription } from './model/host-delete-rules';
import { HOST_IMAGE_SLOTS } from './model/host-settings-form';
import { type DeleteHostResult, useDeleteHost } from './model/useDeleteHost';
import { useHostSettings } from './model/useHostSettings';
import { HostImageField } from './ui/HostImageField';
import { sectionLabel } from './ui/section-label.css';

/**
 * `/hosting/hosts/[hostId]/settings` 호스트 홈 설정(plan P10b V) — **GUI 근거**: 모바일 `741:31172` · `1452:40541` · `1452:42653` ·
 * `1524:13269` · `1524:13380` · 자르기 `1458:4961` · `1476:8399`(Design Sync #260 · #278), PC 1440 `1496:12683` · `1556:15393` ·
 * `1556:15548` · `1556:15687` · `1556:15762`(#294 — 가운데 960, 제목 줄 포함) · 저장 바 `1584:19829`(#311 — 화면 폭 바 + Large [저장하기]) ·
 * 연락처 여러 개 `1586:15515`(#312 — 유형 116 · 값 358 · ✕, 줄 사이 10).
 * 모바일은 밑줄 칸(DS `input field 2 mobile` · `dropdown2` — Design Sync #867 `1452:40541` · `1478:9437`), PC는 네모 칸 그대로.
 * 맨 아래 "호스트 삭제하기"(`741:31204`, 확인 창 `1549:15221` · `1551:104649` · PC `1556:15836` — Design Sync #293, H-22 Api 2.5.16 ·
 * #348 B73)는 마스터에게만(`can(deleteHost)` + H-3 `deletable`) — `DeleteHostSection`.
 * 주소의 id가 숫자가 아니면 요청 없이 공용 404, 비멤버는 공용 403(호스팅 센터는 서버 조회가 없어 상태 코드는 200).
 */
export function HostSettingsView({ hostId }: { hostId: string }) {
  const id = parseHostIdParam(hostId);
  if (id === null) return <HostingNotFound />;
  return <HostSettingsBoundary hostId={id} />;
}

function HostSettingsBoundary({ hostId }: { hostId: string }) {
  // 다시 들어오면 새 폼(뒤로 · 앞으로 가기는 이어서) — patterns §6 `bfcacheId`. 버리고 나간 값이 남지 않게
  const { bfcacheId } = useRouter();
  const onError = usePurgeOnAccessLost(hostMembersQuery(hostId).queryKey);
  return (
    <HostingBoundary resetKeys={[hostId]} onError={onError}>
      <HostSettings key={bfcacheId} hostId={hostId} />
    </HostingBoundary>
  );
}

/** 이메일 견본 — 모바일만(`1478:9437`), PC는 기본 "example@dudoong.com"(`1586:15515`) */
const MOBILE_EMAIL_PLACEHOLDER = 'du@dudoong.com';

function HostSettings({ hostId }: { hostId: string }) {
  const settings = useHostSettings(hostId);
  const formId = useId();
  const viewport = useMediaQueries();
  useLeaveGuard(settings.canEdit && settings.dirty, { titleSize: 'md2' });
  if (settings.access === 'forbidden') return <HostingForbidden />;

  const { contacts } = settings;
  const show = (error: string | null) => (settings.attempted && error ? error : undefined);
  const readOnly = !settings.canEdit;
  const uploading = HOST_IMAGE_SLOTS.some((slot) => settings.images[slot].uploading);

  return (
    <main className={`${s.page} ${v.column}`}>
      <HostSettingsHeader hostId={hostId} />
      <form
        id={formId}
        noValidate
        className={`${c.form} ${s.body} ${v.form}`}
        onSubmit={(e) => {
          e.preventDefault();
          void settings.save().then((ok) => ok && toast('저장했어요', { id: 'host-saved' }));
        }}
      >
        {readOnly && (
          // Q53 기본안 — 일반 멤버는 읽기 전용(design-requests). 문구는 잠정
          <p className={s.note} data-testid="read-only">
            <Txt typography="bodyMd" color={colors.textSecondaryLabel}>
              일반 멤버는 볼 수만 있어요
            </Txt>
          </p>
        )}

        <Input
          look="lineMobile"
          label="호스트 이름"
          required
          placeholder={`최대 ${HOST_NAME_MAX}자까지 쓸 수 있어요.`}
          maxLength={HOST_NAME_MAX}
          readOnly={readOnly}
          error={show(settings.errors.name)}
          {...settings.form.register('name')}
        />

        {/* 소개글은 한 줄 DS `input Field`(GUI `1452:40561` · PC `1496:12763` — Ready 전수조사 2026-12-06). 옛 TextArea */}
        <Input
          look="lineMobile"
          label="소개글"
          placeholder={`최대 ${HOST_INTRODUCE_MAX}자까지 쓸 수 있어요.`}
          maxLength={HOST_INTRODUCE_MAX}
          readOnly={readOnly}
          error={show(settings.errors.introduce)}
          {...settings.form.register('introduce')}
        />

        <fieldset className={`${c.contacts} ${v.contacts}`}>
          <legend className={`${field.label} ${c.legend} ${sectionLabel} ${v.legend}`}>
            호스트 대표 연락처
            {/* 안내 — 모바일은 제목 안 괄호(`1452:40541`), PC는 제목 아래 줄(`1496:12683`) */}
            <span className={mobileOnly}> (호스트 홈에 보이는 정보예요)</span>
            <span aria-hidden className={`${field.requiredMark} ${v.requiredMark}`}>
              *
            </span>
          </legend>
          <span className={`${field.helper} ${desktopOnly}`}>호스트 홈에 보이는 정보예요.</span>
          <ContactRows
            noun="연락처"
            rows={contacts.rows}
            values={settings.values.contacts}
            register={(i) => settings.form.register(`contacts.${i}.value`)}
            setType={contacts.setType}
            errorOf={(i) => show(settings.errors.contacts[i] ?? null)}
            maxLengthOf={hostContactMaxLength}
            canRemove={contacts.canRemove}
            onRemove={contacts.remove}
            readOnly={readOnly}
            emptyPlaceholder={viewport === 'mobile' ? MOBILE_EMAIL_PLACEHOLDER : undefined}
            line="mobile"
            classes={c.contactClasses}
          />
          {contacts.serverError && (
            <span role="alert" className={field.errorText}>
              {contacts.serverError}
            </span>
          )}
          {contacts.canAdd && (
            // DS Button primary 2 · small · Icon 99×32(GUI `1452:40572` · PC `1496:12774`) — 기본 정보 [+ 문의처 추가](#410)와 같다
            <Button
              variant="tonal"
              size="sm"
              className={c.addButton}
              icon={<Icon name="add" className={v.addIcon} />}
              aria-label="문의처 추가"
              onClick={contacts.add}
            >
              {/* 모바일은 "추가"(`1452:40541` 75×32) */}
              <span className={mobileOnly}>추가</span>
              <span className={desktopOnly}>문의처 추가</span>
            </Button>
          )}
        </fieldset>

        {/* 프로필 · 커버는 한 묶음(GUI "호스트 이미지" `1452:40573` — 사이 40, PC `1496:12775` 24) */}
        <div className={v.images}>
          {HOST_IMAGE_SLOTS.map((slot) => (
            <HostImageField
              key={slot}
              slot={slot}
              image={settings.images[slot]}
              readOnly={readOnly}
            />
          ))}
        </div>
      </form>
      <DeleteHostSection hostId={hostId} />
      {settings.canEdit && (
        <div className={v.bottom}>
          <EditorBottomBar
            formId={formId}
            // 모바일 "저장"(`1452:40543`) · PC "저장하기" Large 342×56(`1584:19831`, Design Sync #311)
            saveLabel={{ mobile: '저장', desktop: '저장하기' }}
            large
            // 칸 오류는 [저장]을 누른 뒤 보인다(attempted) — 바뀐 것이 있으면 누를 수 있게 둔다
            canSave={settings.dirty && !uploading && !settings.saving}
            saving={settings.saving}
          />
        </div>
      )}
    </main>
  );
}

/**
 * 모바일 상단 — DS Top app bar `only title`(← 호스트 홈 설정, GUI `1452:40548`). 셸 로고 헤더 없이 이 바가 맨 위다
 * (`SHELL_IMMERSIVE_ATTR` — Ready 프레임에 로고 헤더가 없다). PC는 셸 상단 바 아래 같은 줄
 */
function HostSettingsHeader({ hostId }: { hostId: string }) {
  const ref = useActivityMarker<HTMLDivElement>();
  return (
    <div ref={ref} className={v.headerRow} {...{ [SHELL_IMMERSIVE_ATTR]: '' }}>
      <Header
        title="호스트 홈 설정"
        backHref={hostHref(hostId)}
        linkAs={Link}
        className={v.header}
      />
    </div>
  );
}

/**
 * "호스트 삭제하기"(`741:31204` — 위 선 + 빨간 글자 버튼). 마스터가 아니면 없다. 막혔으면(`deletable: false` — 등록한 공연이 있음) 버튼을
 * 회색으로 막고 아래 4에 사유(GUI 모바일 `2429:15858` · PC `2429:15957` — Design Sync #567). 누르면 확인 창(Warning 빨강 [삭제하기] — `1549:15221`, 준비중 공연이 있으면 n개 안내 `1551:104649`)
 * → 성공 토스트 "호스트를 삭제했습니다."(#293 본문) + 공연 준비 홈(훅이 `replace`)
 */
function DeleteHostSection({ hostId }: { hostId: string }) {
  const del = useDeleteHost(hostId);
  const { deletion } = del;
  if (deletion.kind === 'hidden') return null;
  const blocked = deletion.kind === 'blocked';

  const confirmDelete = async () => {
    if (deletion.kind !== 'ready') return;
    const outcome: { result: DeleteHostResult } = { result: false };
    const closed = await openConfirm({
      intent: 'delete',
      titleSize: 'md2',
      title: '호스트를 삭제할까요?',
      description: deleteHostConfirmDescription(deletion.preparingEventCount),
      confirmLabel: '삭제하기',
      onConfirm: async () => {
        outcome.result = await del.remove();
        // 막힘(`HOST_400_22`)은 창을 닫고 영역의 사유로 답한다. 그 밖 실패(`false`)는 열린 채
        return outcome.result !== false;
      },
    });
    // 창이 history 항목을 소비한 뒤에 옮긴다(patterns §6)
    // 막힘 · 그새 권한이 바뀜은 이 화면에 남는다(다시 읽은 화면이 답)
    if (!closed || outcome.result === 'blocked' || outcome.result === 'reread') return;
    // 이미 없는 호스트(`'missing'`)는 훅이 서버 문구로 알렸다 — 이동만(#809)
    if (outcome.result === true) toast('호스트를 삭제했습니다.');
    del.leave();
  };

  return (
    <section aria-label="호스트 삭제" className={v.deleteSection} data-testid="host-delete">
      <button
        type="button"
        className={v.deleteButton}
        disabled={blocked || del.deleting}
        aria-describedby={blocked ? 'host-delete-blocked' : undefined}
        onClick={() => void confirmDelete()}
      >
        <Txt typography="labelLgEmphasized" color="inherit">
          호스트 삭제하기
        </Txt>
      </button>
      {blocked && (
        <p id="host-delete-blocked" className={s.note}>
          {/* 막힘 사유 Label/sm · 회색(GUI `2429:15956` · PC `2430:15856` — Design Sync #567) */}
          <Txt typography="labelSm" color={colors.textTertiaryLabel}>
            {del.blockedMessage}
          </Txt>
        </p>
      )}
    </section>
  );
}
