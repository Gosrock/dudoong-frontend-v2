'use client';

import { useRouter } from 'next/navigation';
import { overlay } from 'overlay-kit';
import { type MouseEvent, useId, useRef, useState } from 'react';

import { HostingBoundary } from '@/features/hosting/access/HostingBoundary';
import {
  EditorBottomBar,
  FieldError,
  useLeaveGuard,
} from '@/features/hosting/shared/ui/EditorParts';
import { NoticeBox } from '@/features/hosting/shared/ui/NoticeBox';
import { SaleInfoCard, SaleInfoContent } from '@/features/shared/sale-info/SaleInfo';
import { sanitizeSectionHtml } from '@/features/shared/section-viewer/model/sanitize-section-html';
import { SectionViewer } from '@/features/shared/section-viewer/ui/SectionViewer';
import { ResponsiveOverlay } from '@/ui/components/BottomSheet/ResponsiveOverlay';
import { NumberingButton } from '@/ui/components/Counter/Counter';
import { DropdownMenu } from '@/ui/components/DropdownMenu/DropdownMenu';
import { openConfirm } from '@/ui/components/EasyOverlay/EasyOverlay';
import { Tab, TabList, TabPanel, Tabs } from '@/ui/components/Tabs/Tabs';
import { toast, ToastBottomArea } from '@/ui/components/Toast/Toast';
import { useMediaQueries } from '@/ui/hooks/useMediaQueries';
import { Icon } from '@/ui/icons/Icon';
import { Flex } from '@/ui/primitives/Flex';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import * as s from './EventDetailView.css';
import { useEventSections } from './model/useEventSections';
import { SavedNotice } from './ui/SavedNotice';
import { SectionEditor } from './ui/SectionEditor';
import {
  openRenameTabPopup,
  openTabMenuSheet,
  TAB_MENU_LABEL,
  type TabMenuAction,
  TabMenuIcon,
  TabNameField,
} from './ui/SectionTabMenu';
import { useTabScroll } from './ui/useTabScroll';

type Form = ReturnType<typeof useEventSections>;

/**
 * `/hosting/events/[eventId]/detail` 상세 정보 — GUI Ready 모바일 `767:39585` · PC `767:39645`(1440, #190).
 * 제목 + 안내 → 밑줄형 탭(DS `tab item` + `numbering` 탭 추가) → 에디터 카드(툴바 + 본문, Tiptap) → 하단 고정 바 [미리보기][저장하기].
 *
 * 탭 고치기(#191~#193): **고른 탭을 한 번 더 누르면** 탭 메뉴 — PC 드롭다운(`1316:383`) · 모바일 바텀시트(`1336:957`) —
 * [이름 바꾸기] → PC는 탭이 입력칸(`1320:383`), 모바일은 이름 변경 창(`1336:1015`) /
 * [탭 삭제] → 확인 창(`1325:14881` · `1336:1073`, Warning) → 토스트 "탭을 삭제했어요."(`1325:15101` · `1336:1131`). 모든 탭을 고칠 수 있다.
 * 저장은 **전체 교체**(PE-6) — 지운 탭은 저장해야 공연 상세에서도 사라진다. 저장하지 않고 다른 화면으로 가면
 * "저장하지 않고 이동할까요?"(#194 · #195 — `useLeaveGuard`).
 *
 * 탭 줄 끝에는 **"판매정보" 고정 탭**(사용자 요청 2026-12-20 — 관객 공연 상세의 항상 마지막 섹션). 서버 섹션(PE 섹션 API)이 아니라
 * 프론트가 덧붙이는 탭이라 저장 · 섹션 개수 한도에 들지 않고, 이름 바꾸기 · 삭제 · 내용 편집이 없다(누르면 메뉴 대신 읽기 전용 본문).
 * 모양은 GUI Ready PC `2517:1012` · 모바일 `2517:1305`(#622) — 이름 옆 자물쇠 · 노란 안내 · 회색 상자. [미리보기]와 관객 화면에는 자물쇠가 없다.
 */
export function EventDetailView({ eventId }: { eventId: string }) {
  // 다시 들어오면 새 폼(뒤로 · 앞으로 가기는 이어서) — patterns §6 `bfcacheId`. 버리고 나간 값이 남지 않게
  const { bfcacheId } = useRouter();
  return (
    <HostingBoundary resetKeys={[eventId]}>
      <EventDetail key={bfcacheId} eventId={eventId} />
    </HostingBoundary>
  );
}

function EventDetail({ eventId }: { eventId: string }) {
  const form = useEventSections(eventId);
  const formId = useId();
  const readOnly = !form.canEdit;
  const viewport = useMediaQueries();
  const [active, setActive] = useState(form.sections[0]?.key ?? '');
  // 지운 탭이 고른 탭이었으면 첫 탭으로
  const current = form.sections.find((x) => x.key === active) ?? form.sections[0];
  // 지금 고른 탭 — 고정 "판매정보"이거나 섹션 하나
  const selectedKey = active === SALE_INFO_TAB ? SALE_INFO_TAB : current?.key;
  const { tabs, status } = form;
  useLeaveGuard(form.canEdit && status.dirty);

  const [pendingSelect, setPendingSelect] = useState<Set<string> | null>(null);
  // 이미지를 올리는 중인 탭은 고르지 않아도 떼지 않는다 — 떼면 에디터가 사라져 다 올린 이미지가 말없이 빠진다(전수 리뷰 5-8)
  const [uploadingTabs, setUploadingTabs] = useState<readonly string[]>([]);
  const uploadImage = async (key: string, file: File) => {
    setUploadingTabs((prev) => [...prev, key]);
    try {
      return await form.image.upload(file);
    } finally {
      // 에디터가 이미지를 넣은 다음에 — 같은 탭에서 여럿 올리는 중이면 하나만 뺀다
      setTimeout(() => setUploadingTabs((prev) => prev.filter((_, i) => i !== prev.indexOf(key))));
    }
  };

  const add = () => {
    const before = new Set(form.sections.map((x) => x.key));
    tabs.add();
    // 새 탭은 다음 렌더에 생긴다 — 그 키를 고른다
    setPendingSelect(before);
  };
  if (pendingSelect) {
    const added = form.sections.find((x) => !pendingSelect.has(x.key));
    if (added) {
      setPendingSelect(null);
      setActive(added.key);
    }
  }

  // ─── 탭 메뉴(#191) ───
  /** 누르기 시작할 때 이미 고른 탭이었는지 — Radix Tabs는 mousedown에 고르므로 click 때는 늘 고른 탭이다 */
  const pressedSelected = useRef(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [renaming, setRenaming] = useState<string | null>(null);
  const tabListRef = useTabScroll<HTMLDivElement>(
    selectedKey,
    [...form.sections.map((x) => x.key), selectedKey, renaming].join('|'),
  );

  const tabEl = (key: string) =>
    document.querySelector<HTMLElement>(`[data-section-key="${CSS.escape(key)}"]`);
  /** 탭으로 포커스를 돌린다 — 입력칸이 탭으로 돌아온 다음 프레임에 */
  const focusTab = (key: string) => requestAnimationFrame(() => tabEl(key)?.focus());

  /** PC 입력칸이 끝나면 — 바꾼 이름을 넣고 탭으로 포커스를 돌린다 */
  const finishRename = (key: string, value: string | null) => {
    if (value) tabs.setTitle(key, value);
    setRenaming(null);
    focusTab(key);
  };

  const remove = (key: string, title: string) =>
    void openConfirm({
      title: `‘${title}’ 탭을 삭제할까요?`,
      description: '탭에 작성한 내용이 모두 삭제돼요. 삭제한 내용은 되돌릴 수 없어요.',
      confirmLabel: '삭제',
      intent: 'delete',
    }).then((ok) => {
      if (!ok) return;
      // 첫 탭을 고르므로 탭 줄도 처음으로 간다(GUI `1336:1131`) — `useTabScroll`이 옮긴다
      tabs.remove(key);
      toast('탭을 삭제했어요.');
    });

  const runMenuAction = (action: TabMenuAction, key: string, title: string) => {
    if (action === 'remove') {
      remove(key, title);
    } else if (viewport === 'desktop') {
      setRenaming(key);
    } else {
      void openRenameTabPopup(title).then((value) => {
        if (value) tabs.setTitle(key, value);
      });
    }
  };

  const openMenu = (key: string, title: string) => {
    if (readOnly) return;
    // 열린 동안 탭에 배경(`1316:497` · `1336:1013`) — PC는 드롭다운도 이 값으로 연다
    setMenuOpen(true);
    if (viewport === 'desktop') return;
    void openTabMenuSheet({ title, canRemove: tabs.canRemove }).then((action) => {
      setMenuOpen(false);
      if (action) runMenuAction(action, key, title);
    });
  };

  const onTabPointerDown = (selected: boolean) => {
    // 메뉴가 열린 채 고른 탭을 누르면 닫기만 한다(바깥 누르기로 닫히고 다시 열리지 않게)
    pressedSelected.current = selected && !menuOpen;
  };

  /** PC 메뉴가 닫히면 포커스는 탭으로(트리거는 크기 0 자리표시라). 이어서 여는 확인 창은 닫힐 때 이 탭으로 돌아온다 */
  const onMenuClosed = (e: Event, key: string) => {
    e.preventDefault();
    tabEl(key)?.focus();
  };

  const onTabClick = (e: MouseEvent<HTMLButtonElement>, key: string, title: string) => {
    // 키보드(Enter · Space)로 누르면 포커스된 탭이 곧 고른 탭이다(automatic activation)
    const wasSelected = e.detail === 0 ? key === selectedKey : pressedSelected.current;
    pressedSelected.current = false;
    if (wasSelected) openMenu(key, title);
  };

  return (
    <section aria-labelledby="detail-title" className={s.page}>
      <div className={s.body}>
        <Flex direction="column" gap={1}>
          <h1 id="detail-title" className={s.desktopTitle}>
            <Txt typography="headingLgEmphasized">상세 정보</Txt>
          </h1>
          <Txt as="p" typography="bodyMd" className={s.description}>
            {'공연 상세 내용을 적어주세요.\n이미지는 드래그 앤 드롭으로도 첨부 가능해요.'}
          </Txt>
        </Flex>
        {form.formError && (
          <p role="alert">
            <Txt typography="bodyMd" color={colors.textDangerLabel}>
              {form.formError}
            </Txt>
          </p>
        )}
        <form
          id={formId}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            // 오류 문구는 그 탭 안에 있다 — 고른 탭에 없으면 오류가 있는 첫 탭을 연다
            const hasError = (key: string | undefined) => {
              const error = key === undefined ? undefined : form.errors[key];
              return Boolean(error?.title || error?.content);
            };
            const invalid = form.sections.find((x) => hasError(x.key));
            if (invalid && !hasError(selectedKey)) setActive(invalid.key);
            void form.save();
          }}
        >
          {current && (
            <Tabs value={selectedKey} onValueChange={setActive}>
              <div className={s.tabRow}>
                <TabList
                  ref={tabListRef}
                  size="responsive"
                  aria-label="상세 정보 탭"
                  className={s.editTabList}
                >
                  {form.sections.map((sec) => {
                    const error = status.attempted ? form.errors[sec.key] : undefined;
                    const title = sec.title || '새 탭';
                    if (renaming === sec.key) {
                      return (
                        <TabNameField
                          key={sec.key}
                          current={sec.title}
                          onDone={(value) => finishRename(sec.key, value)}
                        />
                      );
                    }
                    const selected = sec.key === selectedKey;
                    const tab = (
                      <Tab
                        key={sec.key}
                        value={sec.key}
                        data-section-key={sec.key}
                        data-testid="section"
                        data-invalid={error?.title || error?.content ? 'true' : undefined}
                        data-menu-open={selected && menuOpen ? 'true' : undefined}
                        aria-haspopup={!readOnly && selected ? 'menu' : undefined}
                        className={s.tab}
                        onPointerDown={() => onTabPointerDown(selected)}
                        onClick={(e) => onTabClick(e, sec.key, title)}
                      >
                        {title}
                      </Tab>
                    );
                    if (!selected || readOnly) return tab;
                    // PC 드롭다운(`1318:385`) — 탭 아래 왼쪽에 붙는다. 여는 것은 탭 누르기가 맡고, 메뉴 트리거는 자리만 잡는다
                    return (
                      <span key={sec.key} className={s.tabAnchor}>
                        {tab}
                        <DropdownMenu
                          variant="card"
                          align="start"
                          // 탭 왼쪽 −15 · 탭 아래 6(GUI `1318:385`)
                          alignOffset={-15}
                          sideOffset={6}
                          open={menuOpen && viewport === 'desktop'}
                          onOpenChange={(o) => !o && setMenuOpen(false)}
                          onCloseAutoFocus={(e) => onMenuClosed(e, sec.key)}
                          trigger={<span aria-hidden className={s.menuTrigger} />}
                          items={(['rename', 'remove'] as const).map((action) => ({
                            label: TAB_MENU_LABEL[action],
                            icon: <TabMenuIcon action={action} />,
                            danger: action === 'remove',
                            disabled: action === 'remove' && !tabs.canRemove,
                            // 메뉴가 닫히고 포커스가 정리된 뒤에 연다(확인 창 · 입력칸이 포커스를 가져가게)
                            onSelect: () =>
                              void setTimeout(() => runMenuAction(action, sec.key, title)),
                          }))}
                        />
                      </span>
                    );
                  })}
                  {/* 고정 마지막 탭(사용자 요청 2026-12-20) — 메뉴 없음(이름 바꾸기 · 삭제 · 순서 없음). 자물쇠는 장식이라
                      읽기 전용임은 탭 이름으로 전한다 */}
                  <Tab
                    value={SALE_INFO_TAB}
                    data-testid="fixed-section"
                    aria-label={`${SALE_INFO_TITLE} (읽기 전용)`}
                    className={`${s.tab} ${s.fixedTab}`}
                  >
                    {SALE_INFO_TITLE}
                    <Icon name="lock" variant="filled" className={s.lock} />
                  </Tab>
                </TabList>
                {tabs.canAdd && <NumberingButton icon="plus" aria-label="탭 추가" onClick={add} />}
              </div>
              {form.sections.map((sec) => {
                const error = status.attempted ? form.errors[sec.key] : undefined;
                return (
                  <TabPanel
                    key={sec.key}
                    value={sec.key}
                    className={s.panel}
                    forceMount={uploadingTabs.includes(sec.key) || undefined}
                    hidden={sec.key !== selectedKey}
                  >
                    <SectionEditor
                      key={`${sec.key}:${form.revision}`}
                      label={`${sec.title || '새 탭'} 본문`}
                      content={sec.content}
                      readOnly={readOnly}
                      onChange={(html) => tabs.setContent(sec.key, html)}
                      uploadImage={(file) => uploadImage(sec.key, file)}
                      uploading={form.image.uploading}
                    />
                    <FieldError>{error?.title}</FieldError>
                    <FieldError>{error?.content}</FieldError>
                  </TabPanel>
                );
              })}
              <TabPanel value={SALE_INFO_TAB} className={`${s.panel} ${s.fixedPanel}`}>
                <NoticeBox icon="important">{SALE_INFO_NOTE}</NoticeBox>
                <div className={s.fixedPreview} data-testid="sale-info-preview">
                  <SaleInfoContent />
                </div>
              </TabPanel>
            </Tabs>
          )}
          <FieldError>{form.image.error}</FieldError>
        </form>
      </div>
      {form.canEdit && (
        <EditorBottomBar
          formId={formId}
          canPreview={status.canPreview}
          onPreview={() => openSectionsPreview(form.sections)}
          canSave={status.canSave}
          saving={status.saving}
        />
      )}
      <SavedNotice notice={form.savedNotice} />
      {/* 모바일 토스트는 화면 아래에서 50(GUI `1336:1131`) */}
      <ToastBottomArea bottom={50} />
    </section>
  );
}

/** 고정 "판매정보" 탭 — 서버 섹션 키(`section-…`)와 겹치지 않는 값 */
const SALE_INFO_TAB = 'fixed-sale-info';
const SALE_INFO_TITLE = '판매정보';
/** GUI `2519:1311` · 모바일 `2519:1343` 문구 그대로(#622) */
const SALE_INFO_NOTE =
  '판매정보는 두둥이 모든 공연 상세 마지막에 자동으로 넣는 탭이에요. 수정하거나 삭제할 수 없어요.';

/** [미리보기] — 관객 공연 상세의 섹션 뷰어(P5b `SectionViewer`)로 지금 탭들(저장 전)을 보여 준다. 저장할 수 있을 때만 열린다 */
function openSectionsPreview(sections: Form['sections']) {
  overlay.open(({ isOpen, close, unmount }) => (
    <ResponsiveOverlay
      open={isOpen}
      onOpenChange={(o) => !o && close()}
      onExited={unmount}
      title="미리보기"
    >
      <div data-testid="sections-preview" className={s.preview}>
        <Tabs defaultValue={sections[0]?.key}>
          <TabList size="responsive" aria-label="미리보기 탭" className={s.tabList}>
            {sections.map((sec) => (
              <Tab key={sec.key} value={sec.key}>
                {sec.title}
              </Tab>
            ))}
            <Tab value={SALE_INFO_TAB}>{SALE_INFO_TITLE}</Tab>
          </TabList>
          {sections.map((sec) => (
            <TabPanel key={sec.key} value={sec.key} className={s.panel}>
              <SectionViewer html={sec.content ? sanitizeSectionHtml(sec.content) : null} />
            </TabPanel>
          ))}
          <TabPanel value={SALE_INFO_TAB} className={s.panel}>
            <SaleInfoCard />
          </TabPanel>
        </Tabs>
      </div>
    </ResponsiveOverlay>
  ));
}
