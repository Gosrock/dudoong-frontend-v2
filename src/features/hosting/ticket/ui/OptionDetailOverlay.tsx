'use client';

import { useId, useState } from 'react';

import { desktopOnly } from '@/features/hosting/shared/ui/EditorParts.css';
import { NoticeBox } from '@/features/hosting/shared/ui/NoticeBox';
import { ResponsiveOverlay } from '@/ui/components/BottomSheet/ResponsiveOverlay';
import { Button } from '@/ui/components/Button/Button';
import { toast } from '@/ui/components/Toast/Toast';
import { Icon } from '@/ui/icons/Icon';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import type { OptionFormErrors } from '../model/option-form';
import { useOptionEditor } from '../model/useOptionEditor';
import { confirmDiscard, OPTION_EDITED } from './option-sheet-parts';
import { OptionFields } from './OptionFields';
import * as s from './OptionSheets.css';

/**
 * 옵션 상세 보기 · 수정 — GUI 상세 `943:2200`(수정 가능 — [✎ 수정]) · `943:2398`(판매 종료 — [수정] 없음), 수정 `933:1822`(기본) ·
 * `933:2015`(판매 발생 — 이름·설명만 + 안내), 닫기 확인 `944:2455`, 완료 토스트 `940:12844`. PC `956:5804`~`956:6587`.
 * 형식은 늘 읽기 전용(서버가 막는다). 상세 맨 아래 왼쪽 빨간 글자 [옵션 삭제](`2450:10004`, PC "옵션 삭제하기" `2450:10009`) — 카드의 ✕와 같은
 * 동작(이 티켓에서 삭제 O-8)이라 확인 창 · 토스트도 같다. 잠긴 티켓이면 회색 + "판매된 옵션은 삭제할 수 없어요."(`2450:10006`).
 */
export function OptionDetailOverlay({
  eventId,
  ticketItemId,
  optionId,
  open,
  onClose,
  allowEdit,
  onRemove,
  removeLocked,
}: {
  eventId: string;
  ticketItemId: number;
  optionId: number;
  open: boolean;
  onClose: () => void;
  /** 이 카드에서 [수정]을 보일지(판매 종료 티켓이면 false — GUI `943:2398`) */
  allowEdit: boolean;
  /** [옵션 삭제] — 확인 창까지 부르는 쪽이 띄운다. 창이 닫히고 상세도 닫을 것이면 `true`. 지울 수 없으면 없음 */
  onRemove?: () => Promise<boolean>;
  /** 티켓이 잠겨 지울 수 없음 — `onRemove`가 없을 때 [옵션 삭제]를 회색으로 두고 이유를 붙인다(GUI `943:2398`) */
  removeLocked: boolean;
}) {
  const editor = useOptionEditor(eventId, ticketItemId, optionId);
  const removeNoteId = useId();
  const [mode, setMode] = useState<'view' | 'edit'>('view');

  const finish = () => {
    editor.reset();
    setMode('view');
    onClose();
  };
  const requestClose = async () => {
    if (editor.busy) return;
    if (mode === 'edit' && editor.dirty && !(await confirmDiscard('edit'))) return;
    finish();
  };
  const save = async () => {
    if (await editor.save()) {
      toast(OPTION_EDITED);
      finish();
    }
  };
  const remove = async () => {
    if (await onRemove?.()) finish();
  };

  const fields = editor.fields;
  const clientErrors = fields.attempted ? fields.errors : {};
  const shown: OptionFormErrors = {
    name: clientErrors.name,
    description: fields.serverErrors.description ?? clientErrors.description,
    yesAdditionalPrice: fields.serverErrors.yesAdditionalPrice ?? clientErrors.yesAdditionalPrice,
  };
  const editing = mode === 'edit';

  return (
    <ResponsiveOverlay
      open={open}
      onOpenChange={(next) => !next && void requestClose()}
      confirmsClose={editor.busy || (editing && editor.dirty)}
      // PC 모달 520 · 안쪽 24 · 간격 24(GUI 956:* 티켓 옵션 모달, I-h1)
      modalSize="lg"
      sheetVariant="flat"
      sheetBottomSpace={34}
      title={editing ? '옵션 수정하기' : '옵션 상세'}
      hideTitle={!editing}
      // 상세 머리 한 줄 = [✎ 수정] 왼쪽 + ✕ 오른쪽(GUI `943:2221` · `956:5913` — O5)
      headerStart={
        !editing && !editor.missing && editor.canEdit && allowEdit ? (
          <Button
            variant="secondary"
            size="sm"
            icon={<Icon name="edit" className={s.editIcon} />}
            onClick={() => setMode('edit')}
          >
            <span className={s.editLabel}>수정</span>
          </Button>
        ) : undefined
      }
      footer={
        editing ? (
          <Button
            size="lg"
            fullWidth
            disabled={!editor.canSave}
            loading={editor.busy}
            onClick={() => void save()}
          >
            저장
          </Button>
        ) : undefined
      }
    >
      {editor.missing ? (
        <Txt as="p" typography="bodyMd" color={colors.textSecondaryLabel}>
          옵션을 찾을 수 없어요
        </Txt>
      ) : (
        <div className={s.body} data-testid="option-detail">
          {editing && editor.priceLocked && (
            <NoticeBox icon="important">
              판매가 시작돼서 옵션 이름과 설명만 바꿀 수 있어요.
            </NoticeBox>
          )}
          {editor.error && (
            <p role="alert">
              <Txt typography="bodyMd" color={colors.textDangerLabel}>
                {editor.error}
              </Txt>
            </p>
          )}
          <form
            noValidate
            aria-label="옵션 수정"
            onSubmit={(ev) => {
              ev.preventDefault();
              void save();
            }}
          >
            <OptionFields
              key={mode}
              values={fields.values}
              errors={editing ? shown : {}}
              readOnly={!editing}
              typeOverride={editor.type}
              setName={editing ? fields.set.name : undefined}
              setDescription={editing ? fields.set.description : undefined}
              setPrice={editing && !editor.priceLocked ? fields.set.yesAdditionalPrice : undefined}
              dimLocked={editing && editor.priceLocked}
            />
          </form>
          {!editing && (onRemove || removeLocked) && (
            <div className={s.removeRow}>
              {/* FIGMA-CUSTOM: [옵션 삭제](gui 2450:10004 · 2450:10006 · 2450:10009 "옵션 삭제") 화면이 직접 그린 왼쪽 빨간 글자 버튼 → 커스텀 OptionSheets.css.ts. DS 후보(글자 버튼) */}
              <button
                type="button"
                className={s.removeButton}
                disabled={!onRemove || editor.busy}
                aria-describedby={onRemove ? undefined : removeNoteId}
                onClick={() => void remove()}
              >
                <Txt typography="labelLgEmphasized">
                  옵션 삭제<span className={desktopOnly}>하기</span>
                </Txt>
              </button>
              {!onRemove && (
                <Txt
                  as="p"
                  typography="labelSm"
                  color={colors.interactionInactive}
                  id={removeNoteId}
                >
                  판매된 옵션은 삭제할 수 없어요.
                </Txt>
              )}
            </div>
          )}
        </div>
      )}
    </ResponsiveOverlay>
  );
}
