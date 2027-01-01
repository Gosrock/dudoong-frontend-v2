import { z } from 'zod';

import { EventDisplayStatusSchema } from '../event/schema';
import { AGREEMENT_VERSION_MAX } from '../shared/agreement';
import { PlaceSchema, RefundPolicySchema } from '../shared/common-schema';
import { openEnum } from '../shared/open-enum';
import { pageSchema } from '../shared/page';
import {
  PublicTicketItemSchema,
  TicketOptionTypeSchema,
  TicketPayTypeSchema,
} from '../ticket-item/schema';
import { MAX_ORDER_QUANTITY } from './price';

/**
 * 사용자 주문(11 문서) 스키마. 기준: 백엔드 dev 24aa595(계좌 `bankCode`·동의 필드는 432cce4)
 * - 응답 `v2/order/dto/response/V2CheckoutResponse.kt`(G11/O-0), `V2MyOrderResponses.kt`(`V2MyOrderDetailResponse` — O-1·O-3·O-4 공통)
 * - 요청 `v2/order/dto/request/V2OrderRequests.kt`(`V2CreateOrderRequest`) + 도메인 검증 `V2UserOrderDomainService`
 * - 요청·응답 예시 `e2e-tests/test_45_v2_order.py`
 */

// ─── enum ────────────────────────────────────────────────────

/** 결제 방식(api-contract §3). 두둥티켓 = 계좌이체 둘 중 하나, 무료 = FREE. v1 주문은 응답이 null */
export const PAYMENT_CHANNELS = ['BANK_TRANSFER', 'TOSS_TRANSFER', 'FREE'] as const;
export const PaymentChannelSchema = openEnum('PaymentChannel', PAYMENT_CHANNELS);
export type PaymentChannel = (typeof PAYMENT_CHANNELS)[number];

/**
 * 호스트 주문의 주문 방식(GR-1·GR-2 `orderMethod`, 백엔드 `V2OrderMethod` #888 @78b1b6e7). APPROVAL = 승인형(유료면 두둥티켓 —
 * 호스트가 직접 환불, 무료면 승인형 무료), PAYMENT = 결제형(v1 PG 결제·선착순 무료). v1 주문도 값이 있다(`paymentChannel`은 v1 주문 null)
 */
export const ORDER_METHODS = ['APPROVAL', 'PAYMENT'] as const;
export const OrderMethodSchema = openEnum('OrderMethod', ORDER_METHODS);
export type OrderMethod = (typeof ORDER_METHODS)[number];

/** 사용자 주문 상태. 결제 진행 중·실패(FAILED)는 사용자에게 보이지 않아 null로 온다(`V2MyOrderStatus.of`) */
export const MY_ORDER_STATUSES = [
  'PENDING_APPROVE',
  'APPROVED',
  'REFUSED',
  'CANCELED',
  'REFUNDED',
] as const;
export const MyOrderStatusSchema = openEnum('MyOrderStatus', MY_ORDER_STATUSES);
export type MyOrderStatus = z.infer<typeof MyOrderStatusSchema>;

/** G11/O-2 `status` 필터(`V2MyOrderStatusFilter`). 기본 ALL. 화면은 아직 필터를 쓰지 않는다(Q36) */
export const MY_ORDER_STATUS_FILTERS = ['ALL', ...MY_ORDER_STATUSES] as const;
export type MyOrderStatusFilter = (typeof MY_ORDER_STATUS_FILTERS)[number];

export const REFUND_STATUSES = ['NONE', 'REQUESTED', 'COMPLETED'] as const;
export const RefundStatusSchema = openEnum('RefundStatus', REFUND_STATUSES);
export type RefundStatus = z.infer<typeof RefundStatusSchema>;

export const REFUSE_REASON_TYPES = [
  'DEPOSIT_UNCONFIRMED',
  'AMOUNT_MISMATCH',
  'SOLD_OUT',
  'ETC',
] as const;
export const RefuseReasonTypeSchema = openEnum('RefuseReasonType', REFUSE_REASON_TYPES);
export type RefuseReasonType = z.infer<typeof RefuseReasonTypeSchema>;

/** 입장 상태(발급 티켓) */
export const ENTRANCE_STATES = ['BEFORE', 'DONE', 'CANCELED'] as const;
export const EntranceStateSchema = openEnum('EntranceState', ENTRANCE_STATES);

/** 주문상세의 발급 티켓 선물 상태. 주문자만 보므로 RECEIVED는 오지 않는다(#719) — 값은 enum 전체를 받는다 */
export const ORDER_GIFT_STATES = ['NONE', 'PENDING', 'SENT', 'RECEIVED'] as const;
export const OrderGiftStateSchema = openEnum('OrderGiftState', ORDER_GIFT_STATES);

// ─── 응답 ────────────────────────────────────────────────────

/**
 * 은행 코드(금융결제원 3자리, `BankCode` @432cce4 — #804). 응답에서는 서버가 `bankName`으로 추정한 값이고 모르는 은행명이면 `null`.
 * 요청 계좌(티켓 계좌 P10/T-2·T-3, 환불 계좌 P11/O-4·O-5)에서는 선택 — 보내면 `bankName`보다 우선하고(서버가 표시 이름으로
 * 채운다) 모르는 코드는 400. 값은 은행 목록 `GET /api/v2/banks`의 `code`. 요청 스키마는 그 화면(P9·P12)에서 만든다.
 */
export const BankCodeSchema = z.string();

/** 입금 계좌. 어디서나 같은 이름(api-contract §1). 은행명은 호스트 자유 입력 30자 또는 `bankCode`의 표시 이름(B3) */
export const AccountSchema = z.object({
  bankName: z.string().nullable(),
  /** `V2MyOrderAccountResponse.bankCode`(#804) — 추정 실패면 null */
  bankCode: BankCodeSchema.nullable(),
  accountHolder: z.string().nullable(),
  accountNumber: z.string().nullable(),
});
export type Account = z.infer<typeof AccountSchema>;

/**
 * G11/O-0 결제 화면(로그인). 티켓은 GP-5와 같은 모양(잔여·매진·구매 가능은 승인 대기 차감).
 * `account`는 두둥티켓 + 지금 살 수 있을 때만(무료·지난 공연·정산중·종료·매진은 null).
 */
export const CheckoutSchema = z.object({
  ticket: PublicTicketItemSchema,
  account: AccountSchema.nullable(),
  /** 지금 취소·환불 기준(Api 2.5.44, #848). 무료 티켓은 `hostPolicy`가 늘 null, 2.5.43 이하는 필드 없음 */
  refundPolicy: RefundPolicySchema.optional(),
});
export type Checkout = z.infer<typeof CheckoutSchema>;

/**
 * 주문 · 티켓 · 선물 내역의 공연(`V2MyOrderEventResponse` — O-1~O-4 · T-1 · T-2 · G-7이 같은 모양).
 * `hostId`부터 아래 6개는 Api 2.5.28(백엔드 #1055, 이슈 #575)
 */
export const OrderEventSchema = z.object({
  eventId: z.number().int(),
  name: z.string().nullable(),
  posterImageUrl: z.string().nullable(),
  startAt: z.string().nullable(),
  displayStatus: EventDisplayStatusSchema,
  hostId: z.number().int().nullable(),
  hostName: z.string().nullable(),
  /** `yyyy.MM.dd HH:mm` */
  endAt: z.string().nullable(),
  /** 진행 시간(분) */
  runTime: z.number().int().nullable(),
  place: PlaceSchema.nullable(),
  /** 호스트가 공연을 취소한 시각. 취소 여부는 이 값으로 본다 — `displayStatus`는 UPCOMING 그대로일 수 있다 */
  canceledAt: z.string().nullable(),
});
export type OrderEvent = z.infer<typeof OrderEventSchema>;

export const OrderTicketSchema = z.object({
  ticketItemId: z.number().int().nullable(),
  name: z.string().nullable(),
  payType: TicketPayTypeSchema.nullable(),
  /** 티켓 1장 가격(원, 주문 시점) */
  unitPrice: z.number().int(),
});

export const OrderPaymentSchema = z.object({
  /** Σ 티켓 가격 × 수량 */
  ticketAmount: z.number().int(),
  /** Σ 옵션 추가금 × 줄 수량 */
  optionAmount: z.number().int(),
  /** v1 쿠폰 주문만, v2는 0 */
  discountAmount: z.number().int(),
  /** 티켓 + 옵션 − 할인. 화면 총액·토스 송금 금액과 같아야 한다(P7 계약 테스트) */
  totalAmount: z.number().int(),
  account: AccountSchema.nullable(),
});

/**
 * 옵션 답. 네/아니오 답은 서버가 `예`·`아니요`로 저장해 그 글자로 온다. O-3 · R-2 · I-2 · T-2 · 선물 응답이 같은 모양이다.
 * `optionType` · `choices`는 Api 2.5.16(#348 B67) — **지금 옵션 기준**(주문 때 값이 아님). 2.5.15 이하는 필드 없음
 */
export const OrderOptionAnswerSchema = z.object({
  optionName: z.string().nullable(),
  description: z.string().nullable(),
  answer: z.string().nullable(),
  additionalPrice: z.number().int(),
  /** 옵션 종류. 옵션이 삭제됐으면 null */
  optionType: TicketOptionTypeSchema.nullable().optional(),
  /** 선택지 — `YES_NO`는 `["예","아니요"]`, `MULTIPLE_CHOICE`는 등록된 선택지, `SUBJECTIVE`는 null */
  choices: z.array(z.string()).nullable().optional(),
});
export type OrderOptionAnswer = z.infer<typeof OrderOptionAnswerSchema>;

export const OrderLineSchema = z.object({
  quantity: z.number().int(),
  /** (티켓 가격 + 옵션 추가금) × 수량 */
  linePrice: z.number().int(),
  optionAnswers: z.array(OrderOptionAnswerSchema),
});

export const MyRefundAccountSchema = z.object({
  bankName: z.string(),
  /** `V2MyRefundAccountResponse.bankCode`(#804) — 추정 실패면 null */
  bankCode: BankCodeSchema.nullable(),
  accountHolder: z.string(),
  maskedAccountNumber: z.string(),
});

export const OrderIssuedTicketSchema = z.object({
  /** 선물 완료(SENT) 행은 null */
  ticketUuid: z.string().nullable(),
  issuedTicketNo: z.string().nullable(),
  ticketName: z.string().nullable(),
  entrance: EntranceStateSchema,
  enteredAt: z.string().nullable(),
  optionAnswers: z.array(OrderOptionAnswerSchema),
  giftState: OrderGiftStateSchema,
  isGiftExpired: z.boolean(),
  giftId: z.number().int().nullable(),
  /** 선물할 때 쓴 메모(Api 2.5.16 — #348 B67). 선물 대기(PENDING) · 완료(SENT) 티켓만 값, 아니면 null. "선물메모" 줄 */
  giftMemo: z.string().nullable().optional(),
});

/** G11/O-3 내 주문 상세. P11/O-1(생성)·P11/O-4(취소) 응답도 같다 */
export const MyOrderDetailSchema = z.object({
  orderUuid: z.string(),
  /** 예매 번호(R…) */
  orderNo: z.string().nullable(),
  status: MyOrderStatusSchema.nullable(),
  refundStatus: RefundStatusSchema,
  orderedAt: z.string().nullable(),
  approvedAt: z.string().nullable(),
  withdrawnAt: z.string().nullable(),
  refundStatusChangedAt: z.string().nullable(),
  /** 삭제된 공연이면 null */
  event: OrderEventSchema.nullable(),
  ticket: OrderTicketSchema,
  /** 주문 시점의 승인형 여부. true = 호스트 승인 후 발급(두둥·무료 승인형), false = 바로 확정(무료 선착순) */
  approvalRequired: z.boolean(),
  quantity: z.number().int(),
  paymentChannel: PaymentChannelSchema.nullable(),
  depositorName: z.string().nullable(),
  /** 유료 주문만. 무료는 null */
  payment: OrderPaymentSchema.nullable(),
  /** 티켓별 옵션이면 수량 1 라인 N개, 모든 티켓 동일이면 1개 */
  lines: z.array(OrderLineSchema),
  refuseReasonType: RefuseReasonTypeSchema.nullable(),
  refuseReason: z.string().nullable(),
  cancelReason: z.string().nullable(),
  refundAccount: MyRefundAccountSchema.nullable(),
  canEditRefundAccount: z.boolean(),
  refundAccountRequired: z.boolean(),
  issuedTickets: z.array(OrderIssuedTicketSchema),
  canCancel: z.boolean(),
  /**
   * **주문할 때의** 취소·환불 기준(Api 2.5.44, #848). v2 두둥티켓 주문만 — 무료 · v1 · 이 기능 전 주문은 null이고, 그때 지금 기준을
   * 대신 보이지 않는다. 2.5.43 이하는 필드 없음
   */
  refundPolicy: RefundPolicySchema.nullable().optional(),
});
export type MyOrderDetail = z.infer<typeof MyOrderDetailSchema>;

/** G11/O-2 `sort`(Api 2.5.28 — 이슈 #578). 주문한 순서, 기본 LATEST */
export const MY_ORDER_SORTS = ['LATEST', 'OLDEST'] as const;
export type MyOrderSort = (typeof MY_ORDER_SORTS)[number];

/** G11/O-2 내 주문 목록 항목(`V2MyOrderElement` @432cce4). 기본 최신 순. 삭제된 공연이면 `event`가 null */
export const MyOrderElementSchema = z.object({
  orderUuid: z.string(),
  orderNo: z.string().nullable(),
  event: OrderEventSchema.nullable(),
  /** 티켓 이름(주문 이름) */
  ticketName: z.string().nullable(),
  quantity: z.number().int(),
  /** 총 결제금액(원). 무료는 0 */
  totalAmount: z.number().int(),
  status: MyOrderStatusSchema.nullable(),
  refundStatus: RefundStatusSchema,
  orderedAt: z.string().nullable(),
});
export type MyOrderElement = z.infer<typeof MyOrderElementSchema>;
export const MyOrderPageSchema = pageSchema(MyOrderElementSchema);

// ─── 요청 ────────────────────────────────────────────────────

/** 주관식 답 길이(trim 후). 백엔드 `SUBJECTIVE_ANSWER_MAX_LENGTH` */
export const SUBJECTIVE_ANSWER_MAX = 255;
/** 입금자명 길이(trim 후). 백엔드 `DEPOSITOR_NAME_MAX_LENGTH` */
export const DEPOSITOR_NAME_MAX = 20;
/** 옵션 답 묶음 하나의 최대 개수(`V2OrderOptionsRequest.answers @Size(max = 50)`) */
const MAX_ANSWERS = 50;

export const OrderAnswerSchema = z.strictObject({
  optionId: z.number().int(),
  /** 네/아니오는 `YES`/`NO`, 주관식은 trim 후 1~255자 */
  answer: z.string().max(300),
});
export type OrderAnswer = z.infer<typeof OrderAnswerSchema>;

/**
 * P11/O-1 본문(엄격 — tech-decisions §4 "요청 스키마는 엄격하게"). 화면이 보내기 전에 이 스키마를 통과해야 한다(테스트).
 * - 모든 티켓 동일: `options{applyToAll: true, answers}`(옵션 없는 티켓은 `answers: []`)
 * - 티켓별: `options{applyToAll: false, answers: []}` + `perTicketOptions`(길이 = 수량). **`options`를 빼면 서버가
 *   `applyToAll = true`로 보고 `perTicketOptions`를 무시한다**(`V2CreateOrderRequest.applyToAll()`)
 * - 두둥티켓은 `BANK_TRANSFER`·`TOSS_TRANSFER` + 입금자명, 무료는 `FREE`(입금자명 무시)
 * - 동의 기록(#840, 모두 선택): `hostProvisionAgreed`·`dudoongTicketNoticeConfirmed`(두둥만)·`agreementVersion`.
 *   사용자가 체크했을 때만 `true`로 싣고(`src/api/shared/agreement.ts`), `agreementVersion`은 동의 필드가 하나라도 있을 때만.
 *   칸은 체크아웃 동의 영역 · 주문 확인 다이얼로그(#101, 2026-11-01 — design-requests Q42 답 전 잠정 위치)
 * - `expectedTotalAmount`(Api 2.5.30, 백엔드 #1073): 화면이 보여 준 총액(원, 무료 0). 서버 계산과 다르면 주문을 만들지 않고 400 `Order_400_31`.
 *   서버에서는 선택이지만 이 앱은 늘 보낸다
 */
export const CreateOrderRequestSchema = z
  .strictObject({
    eventId: z.number().int().positive(),
    ticketItemId: z.number().int().positive(),
    quantity: z.number().int().min(1).max(MAX_ORDER_QUANTITY),
    options: z.strictObject({
      applyToAll: z.boolean(),
      answers: z.array(OrderAnswerSchema).max(MAX_ANSWERS),
    }),
    perTicketOptions: z
      .array(z.array(OrderAnswerSchema).max(MAX_ANSWERS))
      .max(MAX_ORDER_QUANTITY)
      .optional(),
    paymentChannel: z.enum(PAYMENT_CHANNELS),
    depositorName: z.string().trim().min(1).max(DEPOSITOR_NAME_MAX).optional(),
    agreeRefundPolicy: z.literal(true),
    hostProvisionAgreed: z.literal(true).optional(),
    dudoongTicketNoticeConfirmed: z.literal(true).optional(),
    agreementVersion: z.string().min(1).max(AGREEMENT_VERSION_MAX).optional(),
    expectedTotalAmount: z.number().int().min(0),
  })
  .superRefine((body, ctx) => {
    if (body.options.applyToAll) {
      if (body.perTicketOptions !== undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['perTicketOptions'],
          message: '일괄이면 보내지 않는다',
        });
      }
    } else if (body.perTicketOptions?.length !== body.quantity) {
      ctx.addIssue({ code: 'custom', path: ['perTicketOptions'], message: '길이 = 수량' });
    }
    const transfer = body.paymentChannel !== 'FREE';
    if (transfer && body.depositorName === undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['depositorName'],
        message: '계좌이체는 입금자명 필수',
      });
    }
    const agreed =
      body.hostProvisionAgreed !== undefined || body.dudoongTicketNoticeConfirmed !== undefined;
    if (agreed !== (body.agreementVersion !== undefined)) {
      ctx.addIssue({
        code: 'custom',
        path: ['agreementVersion'],
        message: '동의 필드를 보낼 때만 같이 보낸다',
      });
    }
  });
export type CreateOrderRequest = z.infer<typeof CreateOrderRequestSchema>;

// ─── 환불 계좌 · 취소 요청(P9) — `V2RefundAccountRequest`·`V2CancelMyOrderRequest` @432cce4 ───

/**
 * 환불 계좌 길이(`OrderRefundAccount.*_MAX_LENGTH` — 은행명 20 · 예금주 20 · 계좌번호 30). 티켓 입금 계좌(30/30/50)와 다르다
 * (api-contract §4). 은행명은 프론트가 보내지 않는다(아래 — 코드만).
 */
export const REFUND_ACCOUNT_HOLDER_MAX = 20;
export const REFUND_ACCOUNT_NUMBER_MAX = 30;
/** 계좌번호: 숫자·하이픈·공백(`@Pattern`). 서버는 저장 때 공백을 지운다 */
export const REFUND_ACCOUNT_NUMBER_PATTERN = /^[0-9][0-9 -]*[0-9]$/;
/** 은행 코드(금융결제원 3자리 — `GET /api/v2/banks`의 `code`) */
const BANK_CODE_PATTERN = /^[0-9]{3}$/;

/**
 * 환불 계좌 본문(엄격 — P11/O-4의 `refundAccount`, P11/O-5 본문). 서버는 `bankCode`와 `bankName` 중 하나를 받지만
 * **프론트는 은행 목록(`GET /banks`)에서 고른 `bankCode`만 보낸다**(plan P9, #804·#813). `bankName`은 서버가 코드의 표시 이름으로 채운다.
 * 예금주는 `@NotBlank` + 20자, 계좌번호는 `@NotBlank` + 30자 + 형식. 앞뒤 공백은 화면이 지우고 보낸다.
 */
export const RefundAccountRequestSchema = z.strictObject({
  bankCode: z.string().regex(BANK_CODE_PATTERN),
  accountHolder: z
    .string()
    .min(1)
    .max(REFUND_ACCOUNT_HOLDER_MAX)
    .regex(/[^\u0000-\u0020]/),
  accountNumber: z.string().max(REFUND_ACCOUNT_NUMBER_MAX).regex(REFUND_ACCOUNT_NUMBER_PATTERN),
});
export type RefundAccountRequest = z.infer<typeof RefundAccountRequestSchema>;

/**
 * P11/O-4 본문. 유료(총액 > 0) 주문은 `refundAccount` 필수(없으면 `Order_400_25`), 무료는 무시되므로 본문 없이 보낸다
 * (`@RequestBody(required = false)`).
 */
export const CancelMyOrderRequestSchema = z.strictObject({
  refundAccount: RefundAccountRequestSchema,
});
export type CancelMyOrderRequest = z.infer<typeof CancelMyOrderRequestSchema>;

// ─── 호스트 주문 관리(P13a) — GR-1·GR-2·PR-3~PR-5·GR-6·GF-1·PF-2 ───
// 기준: 백엔드 `v2/operation/dto/response/V2OrderResponses.kt`·`dto/V2OperationTypes.kt`·`dto/request/V2OperationRequests.kt`,
// `V2OrderManageController`·`V2ReadOrdersUseCase`·`V2ChangeOrderUseCase`(dev cb8d24e — 432cce4 이후 이 API 변경 없음)

/** 호스트 주문 상태(`V2OrderStatus`). 사용자 분류와 달리 사용자 취소·환불도 `CANCELED`, 주문 실패 `FAILED`가 있다 */
export const HOST_ORDER_STATUSES = [
  'PENDING_APPROVE',
  'APPROVED',
  'REFUSED',
  'CANCELED',
  'FAILED',
] as const;
export const HostOrderStatusSchema = openEnum('HostOrderStatus', HOST_ORDER_STATUSES);
export type HostOrderStatus = z.infer<typeof HostOrderStatusSchema>;

/** GR-1·GR-6 `status`(`V2OrderStatusFilter`, 기본 ALL — ALL에는 FAILED도 들어간다) */
export const HOST_ORDER_STATUS_FILTERS = ['ALL', ...HOST_ORDER_STATUSES] as const;
export type HostOrderStatusFilter = (typeof HOST_ORDER_STATUS_FILTERS)[number];

/**
 * GR-1·GR-6·GF-1·GF-1b·GF-3 `searchType`(`V2OrderSearchType`, 기본 NAME). 일반 멤버의 PHONE·DEPOSITOR_NAME은 완전 일치만(#822).
 * `ORDER_NO`(주문 번호, 대소문자 무시 부분 일치)는 백엔드 #929(B36 — 2.5.7 스테이징, 운영 2.5.3은 400)
 */
export const ORDER_SEARCH_TYPES = ['NAME', 'PHONE', 'DEPOSITOR_NAME', 'ORDER_NO'] as const;
export type OrderSearchType = (typeof ORDER_SEARCH_TYPES)[number];

/** GF-1 `status`(`V2RefundStatusFilter`, 기본 ALL) */
export const REFUND_STATUS_FILTERS = ['ALL', 'REQUESTED', 'COMPLETED'] as const;
export type RefundStatusFilter = (typeof REFUND_STATUS_FILTERS)[number];

/** 운영 표(GR-1·GF-1·GI-1) 페이지 기본 20 · 상한 100, 검색어 50자(`V2Paging`) */
export const OPERATION_PAGE_SIZE = 20;
export const OPERATION_PAGE_SIZE_MAX = 100;
export const OPERATION_KEYWORD_MAX = 50;

/**
 * 호스트 센터 구매자 정보 가림 기간이 지난 공연(공연 종료 1주 뒤, 취소 공연은 취소 시각과 종료 시각 중 이른 쪽 + 1주 — 백엔드
 * #1013 · #1029, 프론트 #447)의 추가 질문 응답 값(`HostPrivacyPolicy.EXPIRED_ANSWER`). 응답이 없던 칸은 그대로 null
 */
export const BUYER_INFO_EXPIRED_ANSWER = '기간 만료로 가려짐';

/**
 * GR-1 행·GR-2 `order`(`V2OrderElement`). 일반 멤버에게 `buyerPhone`·`depositorName`은 가린 값.
 * 가림 기간이 지난 공연(#447)은 매니저 이상에게도 `buyerName`·`buyerPhone`·`depositorName`(과 GR-2 `buyerEmail`·환불 계좌)이 가린 값 —
 * 필드 · 타입은 그대로(값만). 환불 요청 중인 유료 주문은 3년까지 원본
 */
export const HostOrderElementSchema = z.object({
  orderUuid: z.string(),
  orderNo: z.string().nullable(),
  buyerName: z.string().nullable(),
  buyerPhone: z.string().nullable(),
  ticketName: z.string().nullable(),
  quantity: z.number().int(),
  totalAmount: z.number().int(),
  orderedAt: z.string().nullable(),
  status: HostOrderStatusSchema.nullable(),
  refundStatus: RefundStatusSchema,
  /** v1에서 거절한 주문은 null */
  refuseReasonType: RefuseReasonTypeSchema.nullable(),
  /** REFUSED일 때만(서버가 종류 문구 또는 기타 입력값을 넣는다) */
  refuseReason: z.string().nullable(),
  /** CANCELED일 때만 */
  cancelReason: z.string().nullable(),
  /** v1 주문은 null */
  paymentChannel: PaymentChannelSchema.nullable(),
  /** 주문 방식(#888). v1 주문도 값이 있다. 서버 타입은 nullable(도메인 값이 없을 때) */
  orderMethod: OrderMethodSchema.nullable(),
  depositorName: z.string().nullable(),
});
export type HostOrderElement = z.infer<typeof HostOrderElementSchema>;

/** 상태별 건수(검색어 반영, 상태 필터 무시) */
export const HostOrderCountsSchema = z.object({
  all: z.number().int(),
  pendingApprove: z.number().int(),
  approved: z.number().int(),
  refused: z.number().int(),
  canceled: z.number().int(),
  failed: z.number().int(),
});
export type HostOrderCounts = z.infer<typeof HostOrderCountsSchema>;

/** GR-1 `{counts, orders: V2PageResponse}` */
export const HostOrderListSchema = z.object({
  counts: HostOrderCountsSchema,
  orders: pageSchema(HostOrderElementSchema),
});
export type HostOrderList = z.infer<typeof HostOrderListSchema>;

/** 사용자 환불 계좌(`V2RefundAccountResponse`) — 매니저 이상에게만 값이 있고 가리지 않는다(송금용) */
export const HostRefundAccountSchema = z.object({
  bankName: z.string(),
  bankCode: BankCodeSchema.nullable(),
  accountHolder: z.string(),
  accountNumber: z.string(),
  /** 마지막 입력·수정 시각(송금 직전 확인용) */
  updatedAt: z.string().nullable(),
});
export type HostRefundAccount = z.infer<typeof HostRefundAccountSchema>;

export const HostOrderLineSchema = z.object({
  ticketItemId: z.number().int().nullable(),
  ticketName: z.string().nullable(),
  unitPrice: z.number().int(),
  quantity: z.number().int(),
  linePrice: z.number().int(),
  optionAnswers: z.array(OrderOptionAnswerSchema),
});

/** 호스트 화면 선물 상태(`V2HostGiftState`) — 보는 사람 기준이 아니라 티켓 기준. GI-1·GI-2·GR-2(#929)가 같은 값 */
export const HOST_GIFT_STATES = ['NONE', 'PENDING', 'ACCEPTED'] as const;
export const HostGiftStateSchema = openEnum('HostGiftState', HOST_GIFT_STATES);
export type HostGiftState = z.infer<typeof HostGiftStateSchema>;

/** GR-2 취소 주체(`V2OrderCanceledBy`, #929) — BUYER 예매자 취소 · HOST 호스트 거절·취소(운영자 어드민 취소도 HOST) */
export const ORDER_CANCELED_BY = ['BUYER', 'HOST'] as const;
export const OrderCanceledBySchema = openEnum('OrderCanceledBy', ORDER_CANCELED_BY);
export type OrderCanceledBy = z.infer<typeof OrderCanceledBySchema>;

export const HostOrderIssuedTicketSchema = z.object({
  ticketUuid: z.string().nullable(),
  issuedTicketNo: z.string().nullable(),
  ticketName: z.string().nullable(),
  /**
   * 선물 상태(#929 — B35, 2.5.7). 운영 2.5.3 응답에는 없다(컷오버 때 올라간다) — 없으면 입장만 보고 취소 불가를 판정한다
   */
  giftState: HostGiftStateSchema.optional(),
  entrance: EntranceStateSchema,
  enteredAt: z.string().nullable(),
  optionAnswers: z.array(OrderOptionAnswerSchema),
});

/** GR-2 주문 상세. PR-3·PR-4·PR-5·PF-2 응답도 같다(처리 뒤 다시 읽은 값, 변경 응답은 언제나 원본 연락처·계좌) */
export const HostOrderDetailSchema = z.object({
  order: HostOrderElementSchema,
  /** 일반 멤버에게는 가린 값 */
  buyerEmail: z.string().nullable(),
  approvedAt: z.string().nullable(),
  /** 거절·취소 시각 */
  withdrawnAt: z.string().nullable(),
  refundStatusChangedAt: z.string().nullable(),
  /** 승인 전에도 옵션 응답 확인용 */
  lines: z.array(HostOrderLineSchema),
  /** 승인 후. 승인 대기·거절은 빈 배열 */
  issuedTickets: z.array(HostOrderIssuedTicketSchema),
  /** 매니저 이상만 값, 일반 멤버·계좌 없는 주문은 null */
  refundAccount: HostRefundAccountSchema.nullable(),
  /** 취소 주체(#929 — B35, 2.5.7). 취소·거절되지 않은 주문은 null, 운영 2.5.3 응답에는 없다 */
  canceledBy: OrderCanceledBySchema.nullable().optional(),
  /** 주문할 때의 취소·환불 기준(Api 2.5.44, #848) — O-3과 같은 값 · 같은 null 규칙 */
  refundPolicy: RefundPolicySchema.nullable().optional(),
});
export type HostOrderDetail = z.infer<typeof HostOrderDetailSchema>;

/** GF-1 행(`V2RefundElement`). 환불 상태가 NONE이 아닌 주문만, 최신 순. 검색은 주문 목록과 같은 기준(#929) */
export const RefundElementSchema = z.object({
  orderUuid: z.string().nullable(),
  orderNo: z.string().nullable(),
  buyerName: z.string().nullable(),
  ticketName: z.string().nullable(),
  totalAmount: z.number().int(),
  /** 주문 일시(#929 — B36, 2.5.7). 운영 2.5.3 응답에는 없다 */
  orderedAt: z.string().nullable().optional(),
  status: HostOrderStatusSchema.nullable(),
  refundStatus: RefundStatusSchema,
  /** 거절·취소 사유 문구 */
  reason: z.string().nullable(),
  withdrawnAt: z.string().nullable(),
  refundStatusChangedAt: z.string().nullable(),
  refundAccount: HostRefundAccountSchema.nullable(),
});
export type RefundElement = z.infer<typeof RefundElementSchema>;
export const RefundPageSchema = pageSchema(RefundElementSchema);

/** GF-1b 환불 상태별 건수(`V2RefundCountsResponse`, #929 — B36, 2.5.7). 검색어 반영, 상태 필터 무시(all = 요청 + 완료) */
export const RefundCountsSchema = z.object({
  all: z.number().int(),
  requested: z.number().int(),
  completed: z.number().int(),
});
export type RefundCounts = z.infer<typeof RefundCountsSchema>;

/**
 * 거절 기타 사유(trim 후 1~100자, `V2OrderDomainService.REFUSE_REASON_MAX_LENGTH`) · 승인 후 취소 사유(100자).
 * 백엔드 #921(20 → 100자)이 2.5.6에 들었다(Deploy#100, 스테이징 — B31 닫음). 운영 2.5.3은 20자라 컷오버 때 같이 올린다(cutover-runbook)
 */
export const REFUSE_REASON_TEXT_MAX = 100;
export const HOST_CANCEL_REASON_MAX = 100;

/**
 * PR-4 본문(엄격). `ETC`면 `reasonText` 필수(아니면 `Order_400_18`), 그 밖 종류는 서버가 무시하므로 보내지 않는다.
 * 서버 검사 순서: 본문 `@Valid`(종류 없음 → 400 `BAD_REQUEST`) → 권한 → 사유(`Order_400_18`) → 주문(404) → 시작 후 `Order_400_9` → 상태 `Order_400_5`
 */
export const RefuseOrderRequestSchema = z
  .strictObject({
    reasonType: z.enum(REFUSE_REASON_TYPES),
    reasonText: z.string().trim().min(1).max(REFUSE_REASON_TEXT_MAX).optional(),
  })
  .superRefine((body, ctx) => {
    if ((body.reasonType === 'ETC') !== (body.reasonText !== undefined)) {
      ctx.addIssue({ code: 'custom', path: ['reasonText'], message: '기타일 때만 보낸다' });
    }
  });
export type RefuseOrderRequest = z.infer<typeof RefuseOrderRequestSchema>;

/** PR-5 본문(엄격, 선택). 사유는 trim 후 1~100자 — 비면 본문 없이 보낸다(`@RequestBody(required = false)`) */
export const HostCancelOrderRequestSchema = z.strictObject({
  reason: z.string().trim().min(1).max(HOST_CANCEL_REASON_MAX),
});
export type HostCancelOrderRequest = z.infer<typeof HostCancelOrderRequestSchema>;

// ─── 일괄 승인·거절(R-7 · R-8, 백엔드 #929 — B34, 2.5.7) ─────────────

/** 한 번에 보낼 수 있는 주문 수(`V2OperationRequests.BULK_ORDER_MAX`). 넘으면 나눠 보낸다 */
export const BULK_ORDER_MAX = 50;
/** 20초 상한을 넘어 처리하지 않은 주문의 `errorCode`(`V2ChangeOrderUseCase.BULK_NOT_PROCESSED`) — 그 주문만 다시 보낸다 */
export const BULK_NOT_PROCESSED = 'ORDER_BULK_NOT_PROCESSED';

/** R-7 본문(엄격). uuid 1~50개(각 1~64자), 중복은 서버가 한 번만 처리한다 */
export const BulkApproveOrdersRequestSchema = z.strictObject({
  orderUuids: z.array(z.string().min(1).max(64)).min(1).max(BULK_ORDER_MAX),
});
export type BulkApproveOrdersRequest = z.infer<typeof BulkApproveOrdersRequestSchema>;

/** R-8 본문 = R-7 + PR-4와 같은 사유(처리 전에 한 번 검사 — 틀리면 전체 400 `Order_400_18`) */
export type BulkRefuseOrdersRequest = BulkApproveOrdersRequest & RefuseOrderRequest;

/** 주문 하나의 결과. 실패 코드는 단건 API와 같다(예상 못 한 오류 `GLOBAL_500_1`, 시간 상한 `ORDER_BULK_NOT_PROCESSED`) */
export const BulkOrderResultSchema = z.object({
  orderUuid: z.string(),
  success: z.boolean(),
  errorCode: z.string().nullable(),
  reason: z.string().nullable(),
});
export type BulkOrderResult = z.infer<typeof BulkOrderResultSchema>;

/** R-7 · R-8 응답(`V2BulkOrderResultResponse`). `results`는 요청 순서(중복 제거) 전부 */
export const BulkOrderResultResponseSchema = z.object({
  succeeded: z.number().int(),
  /** 처리했지만 실패한 건수(처리하지 않은 건 제외) */
  failed: z.number().int(),
  /** 시간 상한으로 처리하지 않은 건수 */
  notProcessed: z.number().int().optional(),
  results: z.array(BulkOrderResultSchema),
});
export type BulkOrderResultResponse = z.infer<typeof BulkOrderResultResponseSchema>;
