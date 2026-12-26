// 생성 파일 — 직접 고치지 말 것. node src/ui/icons/generate.mjs 로 다시 만든다.
// 원본: src/ui/icons/svg/*.svg (Figma 디자인 시스템 ic 세트 36:178 + 낱개 ic/ticket/filled/24 183:1130)

export type IconName =
  | 'add'
  | 'add-concert'
  | 'add-host'
  | 'archiving'
  | 'backward'
  | 'blank'
  | 'calendar'
  | 'camera'
  | 'camera-disable'
  | 'chat'
  | 'check'
  | 'chevron-down'
  | 'chevron-left'
  | 'chevron-right'
  | 'chevron-up'
  | 'circle-check'
  | 'circle-check-v2'
  | 'circle-reject'
  | 'circle-reject-v2'
  | 'circle-request'
  | 'circle-request-v2'
  | 'clock'
  | 'close'
  | 'dashboard'
  | 'detail'
  | 'diagonal'
  | 'edit'
  | 'edit-2'
  | 'etc'
  | 'expand'
  | 'favorite'
  | 'forward'
  | 'gift'
  | 'gift-cancel'
  | 'gift-done'
  | 'gift-return'
  | 'gift-waiting'
  | 'github'
  | 'home'
  | 'image'
  | 'image-add'
  | 'important'
  | 'info'
  | 'information'
  | 'instagram'
  | 'lightbulb'
  | 'link'
  | 'list'
  | 'location'
  | 'lock'
  | 'log-out'
  | 'mail'
  | 'menu'
  | 'minus'
  | 'more'
  | 'music'
  | 'notification'
  | 'notification-on'
  | 'open-chat'
  | 'order-detail'
  | 'panel-open'
  | 'people'
  | 'phone'
  | 'pop-out'
  | 'preview'
  | 'qr'
  | 'search'
  | 'settings'
  | 'ticket'
  | 'ticket-alert'
  | 'trash'
  | 'up'
  | 'up-down'
  | 'update'
  | 'youtube';

export type IconVariant = 'outline' | 'filled' | 'gray';
export type IconSize = 12 | 16 | 20 | 24;

/** Figma에 있는 (name, variant, size) 조합만 허용한다. variant 기본값 'outline', size 기본값 24. */
export type IconSpec =
  | { name: 'add-concert'; variant: 'filled'; size?: 24 }
  | { name: 'add-concert'; variant?: 'outline'; size?: 24 }
  | { name: 'add-host'; variant: 'filled'; size?: 24 }
  | { name: 'add-host'; variant?: 'outline'; size?: 24 }
  | { name: 'add'; variant?: 'outline'; size: 12 }
  | { name: 'add'; variant?: 'outline'; size?: 24 }
  | { name: 'archiving'; variant: 'filled'; size?: 24 }
  | { name: 'archiving'; variant?: 'outline'; size?: 24 }
  | { name: 'backward'; variant?: 'outline'; size?: 24 }
  | { name: 'blank'; variant?: 'outline'; size?: 24 }
  | { name: 'calendar'; variant?: 'outline'; size: 16 }
  | { name: 'calendar'; variant?: 'outline'; size?: 24 }
  | { name: 'camera-disable'; variant?: 'outline'; size?: 24 }
  | { name: 'camera'; variant?: 'outline'; size?: 24 }
  | { name: 'chat'; variant?: 'outline'; size?: 24 }
  | { name: 'check'; variant?: 'outline'; size: 12 }
  | { name: 'check'; variant?: 'outline'; size: 20 }
  | { name: 'check'; variant?: 'outline'; size?: 24 }
  | { name: 'chevron-down'; variant?: 'outline'; size: 12 }
  | { name: 'chevron-down'; variant?: 'outline'; size?: 24 }
  | { name: 'chevron-left'; variant?: 'outline'; size: 12 }
  | { name: 'chevron-left'; variant?: 'outline'; size: 16 }
  | { name: 'chevron-left'; variant?: 'outline'; size: 20 }
  | { name: 'chevron-left'; variant?: 'outline'; size?: 24 }
  | { name: 'chevron-right'; variant?: 'outline'; size: 12 }
  | { name: 'chevron-right'; variant?: 'outline'; size: 16 }
  | { name: 'chevron-right'; variant?: 'outline'; size: 20 }
  | { name: 'chevron-right'; variant?: 'outline'; size?: 24 }
  | { name: 'chevron-up'; variant?: 'outline'; size: 12 }
  | { name: 'chevron-up'; variant?: 'outline'; size?: 24 }
  | { name: 'circle-check'; variant: 'filled'; size?: 24 }
  | { name: 'circle-check'; variant?: 'outline'; size?: 24 }
  | { name: 'circle-check-v2'; variant: 'filled'; size?: 24 }
  | { name: 'circle-reject'; variant: 'filled'; size?: 24 }
  | { name: 'circle-reject'; variant?: 'outline'; size?: 24 }
  | { name: 'circle-reject-v2'; variant: 'filled'; size?: 24 }
  | { name: 'circle-request'; variant: 'filled'; size?: 24 }
  | { name: 'circle-request'; variant?: 'outline'; size?: 24 }
  | { name: 'circle-request-v2'; variant: 'filled'; size?: 24 }
  | { name: 'clock'; variant: 'filled'; size?: 24 }
  | { name: 'clock'; variant?: 'outline'; size: 16 }
  | { name: 'clock'; variant?: 'outline'; size?: 24 }
  | { name: 'close'; variant?: 'outline'; size: 12 }
  | { name: 'close'; variant?: 'outline'; size?: 24 }
  | { name: 'dashboard'; variant: 'filled'; size?: 24 }
  | { name: 'dashboard'; variant?: 'outline'; size?: 24 }
  | { name: 'detail'; variant?: 'outline'; size?: 24 }
  | { name: 'diagonal'; variant?: 'outline'; size?: 24 }
  | { name: 'edit-2'; variant: 'filled'; size?: 24 }
  | { name: 'edit'; variant?: 'outline'; size?: 24 }
  | { name: 'etc'; variant: 'filled'; size?: 24 }
  | { name: 'expand'; variant?: 'outline'; size?: 24 }
  | { name: 'favorite'; variant: 'filled'; size?: 24 }
  | { name: 'favorite'; variant?: 'outline'; size?: 24 }
  | { name: 'forward'; variant?: 'outline'; size?: 24 }
  | { name: 'gift-cancel'; variant: 'filled'; size?: 24 }
  | { name: 'gift-cancel'; variant?: 'outline'; size?: 24 }
  | { name: 'gift-done'; variant: 'filled'; size?: 24 }
  | { name: 'gift'; variant: 'filled'; size?: 24 }
  | { name: 'gift'; variant?: 'outline'; size?: 24 }
  | { name: 'gift-return'; variant: 'filled'; size?: 24 }
  | { name: 'gift-return'; variant?: 'outline'; size?: 24 }
  | { name: 'gift-waiting'; variant: 'filled'; size?: 24 }
  | { name: 'github'; variant: 'filled'; size?: 24 }
  | { name: 'home'; variant: 'filled'; size?: 24 }
  | { name: 'home'; variant?: 'outline'; size?: 24 }
  | { name: 'image-add'; variant?: 'outline'; size?: 24 }
  | { name: 'image'; variant: 'filled'; size?: 24 }
  | { name: 'important'; variant?: 'outline'; size?: 24 }
  | { name: 'info'; variant?: 'outline'; size?: 24 }
  | { name: 'information'; variant?: 'outline'; size: 16 }
  | { name: 'instagram'; variant: 'gray'; size?: 24 }
  | { name: 'instagram'; variant?: 'outline'; size?: 24 }
  | { name: 'lightbulb'; variant?: 'outline'; size?: 24 }
  | { name: 'link'; variant?: 'outline'; size?: 24 }
  | { name: 'list'; variant: 'filled'; size?: 24 }
  | { name: 'location'; variant?: 'outline'; size?: 24 }
  | { name: 'lock'; variant: 'filled'; size?: 24 }
  | { name: 'log-out'; variant?: 'outline'; size?: 24 }
  | { name: 'mail'; variant: 'filled'; size?: 24 }
  | { name: 'menu'; variant?: 'outline'; size?: 24 }
  | { name: 'minus'; variant?: 'outline'; size: 12 }
  | { name: 'more'; variant?: 'outline'; size: 12 }
  | { name: 'more'; variant?: 'outline'; size: 16 }
  | { name: 'more'; variant?: 'outline'; size: 20 }
  | { name: 'more'; variant?: 'outline'; size?: 24 }
  | { name: 'music'; variant?: 'outline'; size?: 24 }
  | { name: 'notification-on'; variant?: 'outline'; size?: 24 }
  | { name: 'notification'; variant?: 'outline'; size?: 24 }
  | { name: 'open-chat'; variant: 'filled'; size?: 24 }
  | { name: 'order-detail'; variant: 'filled'; size?: 24 }
  | { name: 'order-detail'; variant?: 'outline'; size?: 24 }
  | { name: 'panel-open'; variant?: 'outline'; size?: 24 }
  | { name: 'people'; variant?: 'outline'; size?: 24 }
  | { name: 'phone'; variant: 'filled'; size?: 24 }
  | { name: 'pop-out'; variant?: 'outline'; size?: 24 }
  | { name: 'preview'; variant?: 'outline'; size?: 24 }
  | { name: 'qr'; variant?: 'outline'; size?: 24 }
  | { name: 'search'; variant?: 'outline'; size: 20 }
  | { name: 'search'; variant?: 'outline'; size?: 24 }
  | { name: 'settings'; variant: 'filled'; size?: 24 }
  | { name: 'settings'; variant?: 'outline'; size?: 24 }
  | { name: 'ticket-alert'; variant?: 'outline'; size?: 24 }
  | { name: 'ticket'; variant: 'filled'; size?: 24 }
  | { name: 'ticket'; variant?: 'outline'; size?: 24 }
  | { name: 'trash'; variant: 'filled'; size?: 24 }
  | { name: 'up-down'; variant?: 'outline'; size?: 24 }
  | { name: 'up'; variant?: 'outline'; size?: 24 }
  | { name: 'update'; variant: 'filled'; size?: 24 }
  | { name: 'update'; variant?: 'outline'; size?: 24 }
  | { name: 'youtube'; variant: 'filled'; size?: 24 };

export type IconEntry = {
  viewBox: string;
  body: string;
  /** 배지가 틀 밖으로 나가는 아이콘(ticket-alert) */
  overflow?: true;
  /** 강조색을 원래 색으로 유지하는 다색 아이콘 */
  multicolor?: true;
};

export const icons: Record<string, IconEntry> = {
  'add-concert/filled/24': {
    viewBox: '0 0 24 24',
    body: '<g clip-path="url(#add-concert-filled-24-clip0_1128_1176)"><path d="M19 7V5H17C16.4477 5 16 4.55228 16 4C16 3.44772 16.4477 3 17 3H19V1C19 0.447715 19.4477 0 20 0C20.5523 0 21 0.447715 21 1V3H23C23.5523 3 24 3.44772 24 4C24 4.55228 23.5523 5 23 5H21V7C21 7.55229 20.5523 8 20 8C19.4477 8 19 7.55229 19 7Z" fill="currentColor"/><path d="M15.8359 6.51367C16.1258 6.46546 16.4223 6.54737 16.6465 6.7373C16.8706 6.9273 17 7.2062 17 7.5V17.5L16.9951 17.6797C16.9014 19.529 15.3726 21 13.5 21C11.5671 21 10.0001 19.4329 10 17.5C10 15.567 11.567 14 13.5 14C14.0367 14 14.5454 14.12 15 14.3359V11.6807L8 12.8467V18.5C7.99986 20.4329 6.43291 22 4.5 22C2.56709 22 1.00014 20.4329 1 18.5C1 16.567 2.567 15 4.5 15C5.0367 15 5.54543 15.12 6 15.3359V9C6 8.51118 6.35377 8.09405 6.83594 8.01367L15.8359 6.51367Z" fill="currentColor"/></g><defs><clipPath id="add-concert-filled-24-clip0_1128_1176"><rect width="24" height="24" fill="currentColor"/></clipPath></defs>',
  },
  'add-concert/outline/24': {
    viewBox: '0 0 24 24',
    body: '<g clip-path="url(#add-concert-outline-24-clip0_805_1183)"><path d="M19 7V5H17C16.4477 5 16 4.55228 16 4C16 3.44772 16.4477 3 17 3H19V1C19 0.447715 19.4477 0 20 0C20.5523 0 21 0.447715 21 1V3H23C23.5523 3 24 3.44772 24 4C24 4.55228 23.5523 5 23 5H21V7C21 7.55229 20.5523 8 20 8C19.4477 8 19 7.55229 19 7Z" fill="currentColor"/><path d="M15.8359 6.51367C16.1258 6.46546 16.4223 6.54737 16.6465 6.7373C16.8706 6.9273 17 7.2062 17 7.5V17.5L16.9951 17.6797C16.9014 19.529 15.3726 21 13.5 21C11.5671 21 10.0001 19.4329 10 17.5C10 15.567 11.567 14 13.5 14C14.0367 14 14.5454 14.12 15 14.3359V11.6807L8 12.8467V18.5C7.99986 20.4329 6.43291 22 4.5 22C2.56709 22 1.00014 20.4329 1 18.5C1 16.567 2.567 15 4.5 15C5.0367 15 5.54543 15.12 6 15.3359V9C6 8.51118 6.35377 8.09405 6.83594 8.01367L15.8359 6.51367ZM4.5 17C3.67157 17 3 17.6716 3 18.5C3.00014 19.3283 3.67166 20 4.5 20C5.32834 20 5.99986 19.3283 6 18.5C6 17.6716 5.32843 17 4.5 17ZM13.5 16C12.6716 16 12 16.6716 12 17.5C12.0001 18.3283 12.6717 19 13.5 19C14.3283 19 14.9999 18.3283 15 17.5C15 16.6716 14.3284 16 13.5 16ZM8 9.84668V10.8193L15 9.65332V8.68066L8 9.84668Z" fill="currentColor"/></g><defs><clipPath id="add-concert-outline-24-clip0_805_1183"><rect width="24" height="24" fill="currentColor"/></clipPath></defs>',
  },
  'add-host/filled/24': {
    viewBox: '0 0 24 24',
    body: '<g clip-path="url(#add-host-filled-24-clip0_1128_1173)"><path d="M19 7V5H17C16.4477 5 16 4.55228 16 4C16 3.44772 16.4477 3 17 3H19V1C19 0.447715 19.4477 0 20 0C20.5523 0 21 0.447715 21 1V3H23C23.5523 3 24 3.44772 24 4C24 4.55228 23.5523 5 23 5H21V7C21 7.55229 20.5523 8 20 8C19.4477 8 19 7.55229 19 7Z" fill="currentColor"/><path d="M10 2.5C12.7614 2.5 15 4.73858 15 7.5C15 10.2614 12.7614 12.5 10 12.5C7.23858 12.5 5 10.2614 5 7.5C5 4.73858 7.23858 2.5 10 2.5Z" fill="currentColor"/><path d="M12 14.5C16.1969 14.5 19.5 17.1507 19.5 21C19.5 21.8261 18.8261 22.5 18 22.5H2C1.17386 22.5 0.5 21.8261 0.5 21C0.5 17.1507 3.80314 14.5 8 14.5H12Z" fill="currentColor"/></g><defs><clipPath id="add-host-filled-24-clip0_1128_1173"><rect width="24" height="24" fill="currentColor"/></clipPath></defs>',
  },
  'add-host/outline/24': {
    viewBox: '0 0 24 24',
    body: '<g clip-path="url(#add-host-outline-24-clip0_805_1168)"><path d="M19 7V5H17C16.4477 5 16 4.55228 16 4C16 3.44772 16.4477 3 17 3H19V1C19 0.447715 19.4477 0 20 0C20.5523 0 21 0.447715 21 1V3H23C23.5523 3 24 3.44772 24 4C24 4.55228 23.5523 5 23 5H21V7C21 7.55229 20.5523 8 20 8C19.4477 8 19 7.55229 19 7Z" fill="currentColor"/><path d="M14 9C14 6.79086 12.2091 5 10 5C7.79086 5 6 6.79086 6 9C6 11.2091 7.79086 13 10 13V15C6.68629 15 4 12.3137 4 9C4 5.68629 6.68629 3 10 3C13.3137 3 16 5.68629 16 9C16 12.3137 13.3137 15 10 15V13C12.2091 13 14 11.2091 14 9Z" fill="currentColor"/><path d="M17 21C17 17.8075 13.9956 15 10 15C6.0044 15 3 17.8075 3 21C3 21.5523 2.55228 22 2 22C1.44772 22 1 21.5523 1 21C1 16.4605 5.15904 13 10 13C14.841 13 19 16.4605 19 21C19 21.5523 18.5523 22 18 22C17.4477 22 17 21.5523 17 21Z" fill="currentColor"/></g><defs><clipPath id="add-host-outline-24-clip0_805_1168"><rect width="24" height="24" fill="currentColor"/></clipPath></defs>',
  },
  'add/outline/12': {
    viewBox: '0 0 12 12',
    body: '<path d="M2.5 6H9.5M6 2.5V9.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'add/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M5 12H19M12 5V19" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'archiving/filled/24': {
    viewBox: '0 0 24 24',
    body: '<g clip-path="url(#archiving-filled-24-clip0_1128_1167)"><path d="M11 2V10.2929C11 11.1838 12.0771 11.63 12.7071 11L14 9.7071L15.2929 11C15.9229 11.63 17 11.1838 17 10.2929V2H19C20.6569 2 22 3.34315 22 5V19C22 20.6569 20.6569 22 19 22H5C3.34315 22 2 20.6569 2 19V5C2 3.34315 3.34315 2 5 2H11Z" fill="currentColor"/></g><defs><clipPath id="archiving-filled-24-clip0_1128_1167"><rect width="24" height="24" fill="currentColor"/></clipPath></defs>',
  },
  'archiving/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M5 3H19C20.1046 3 21 3.89543 21 5V19C21 20.1046 20.1046 21 19 21H5C3.89543 21 3 20.1046 3 19V5C3 3.89543 3.89543 3 5 3Z" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/><path d="M11 3V11L14 8L17 11V3" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/>',
  },
  'backward/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M12 5L5 12L12 19M5 12H19" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'blank/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M9.34484 3.2501C9.34484 2.75304 9.74778 2.3501 10.2448 2.3501H13.7422C14.2393 2.3501 14.6422 2.75304 14.6422 3.2501C14.6422 3.74715 14.2393 4.1501 13.7422 4.1501H10.2448C9.74778 4.1501 9.34484 3.74715 9.34484 3.2501Z" fill="currentColor"/><path d="M7.64703 3.23579C7.66208 3.73262 7.27153 4.14758 6.7747 4.16264C5.9179 4.1886 5.56098 4.25649 5.30673 4.38724L5.29764 4.39192C4.91176 4.58486 4.59075 4.90691 4.37296 5.32224C4.24303 5.57633 4.17551 5.93372 4.14963 6.78772C4.13458 7.28455 3.71961 7.6751 3.22279 7.66005C2.72596 7.64499 2.33541 7.23003 2.35046 6.7332C2.37631 5.88016 2.43796 5.149 2.77352 4.49652L2.77626 4.49119C3.15355 3.76941 3.73717 3.16088 4.48817 2.78414C5.13947 2.45067 5.86917 2.38925 6.72018 2.36346C7.21701 2.34841 7.63197 2.73896 7.64703 3.23579Z" fill="currentColor"/><path d="M16.34 3.23579C16.3551 2.73896 16.7701 2.34841 17.2669 2.36346C18.1179 2.38925 18.8476 2.45067 19.4989 2.78413C20.2499 3.16088 20.8335 3.76942 21.2108 4.4912L21.2136 4.49651C21.5491 5.14899 21.6108 5.88016 21.6366 6.7332C21.6517 7.23003 21.2611 7.64499 20.7643 7.66005C20.2675 7.6751 19.8525 7.28455 19.8374 6.78772C19.8116 5.93372 19.744 5.57634 19.6141 5.32225C19.3963 4.90691 19.0753 4.58481 18.6895 4.39187L18.6803 4.3873C18.4261 4.25654 18.0692 4.1886 17.2124 4.16264C16.7155 4.14758 16.325 3.73262 16.34 3.23579Z" fill="currentColor"/><path d="M3.25005 9.34492C3.7471 9.34492 4.15004 9.74786 4.15004 10.2449V13.7423C4.15004 14.2394 3.7471 14.6423 3.25005 14.6423C2.75299 14.6423 2.35005 14.2394 2.35005 13.7423V10.2449C2.35005 9.74786 2.75299 9.34492 3.25005 9.34492Z" fill="currentColor"/><path d="M20.737 9.34492C21.2341 9.34492 21.637 9.74786 21.637 10.2449V13.7423C21.637 14.2394 21.2341 14.6423 20.737 14.6423C20.24 14.6423 19.837 14.2394 19.837 13.7423V10.2449C19.837 9.74786 20.24 9.34492 20.737 9.34492Z" fill="currentColor"/><path d="M20.7772 16.3401C21.2741 16.3552 21.6646 16.7702 21.6496 17.267C21.6237 18.12 21.5621 18.8512 21.2265 19.5037L21.2237 19.509C20.8464 20.2308 20.2628 20.8394 19.5117 21.2161C18.8604 21.5495 18.1308 21.6109 17.2798 21.6367C16.783 21.6518 16.3681 21.2612 16.353 20.7644C16.3379 20.2676 16.7285 19.8526 17.2253 19.8376C18.0821 19.8116 18.439 19.7437 18.6933 19.6129L18.7024 19.6083C19.0883 19.4153 19.4093 19.0933 19.6271 18.6779C19.757 18.4239 19.8245 18.0665 19.8504 17.2125C19.8654 16.7156 20.2804 16.3251 20.7772 16.3401Z" fill="currentColor"/><path d="M3.22279 16.3531C3.71961 16.338 4.13458 16.7286 4.14963 17.2254C4.17559 18.0822 4.24348 18.4392 4.37424 18.6934L4.37891 18.7025C4.57185 19.0884 4.8939 19.4094 5.30923 19.6272C5.56333 19.7571 5.92071 19.8246 6.7747 19.8505C7.27153 19.8656 7.66208 20.2805 7.64703 20.7774C7.63197 21.2742 7.21701 21.6647 6.72018 21.6497C5.86714 21.6238 5.13599 21.5622 4.48351 21.2266L4.47819 21.2239C3.75642 20.8466 3.14788 20.263 2.77113 19.512C2.43767 18.8607 2.37625 18.131 2.35046 17.2799C2.33541 16.7831 2.72596 16.3682 3.22279 16.3531Z" fill="currentColor"/><path d="M9.34484 20.7371C9.34484 20.2401 9.74778 19.8371 10.2448 19.8371H13.7422C14.2393 19.8371 14.6422 20.2401 14.6422 20.7371C14.6422 21.2342 14.2393 21.6371 13.7422 21.6371H10.2448C9.74778 21.6371 9.34484 21.2342 9.34484 20.7371Z" fill="currentColor"/>',
  },
  'calendar/outline/16': {
    viewBox: '0 0 16 16',
    body: '<path d="M5.33333 1.33334V4M10.6667 1.33334V4M2 6.66667H14M3.33333 2.66667H12.6667C13.403 2.66667 14 3.26362 14 4V13.3333C14 14.0697 13.403 14.6667 12.6667 14.6667H3.33333C2.59695 14.6667 2 14.0697 2 13.3333V4C2 3.26362 2.59695 2.66667 3.33333 2.66667Z" stroke-width="1.33333" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/>',
  },
  'calendar/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M8 2V6M16 2V6M3 10H21M5 4H19C20.1046 4 21 4.89543 21 6V20C21 21.1046 20.1046 22 19 22H5C3.89543 22 3 21.1046 3 20V6C3 4.89543 3.89543 4 5 4Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'camera-disable/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M2 2L22 22M7 7H4C3.46957 7 2.96086 7.21071 2.58579 7.58579C2.21071 7.96086 2 8.46957 2 9V18C2 18.5304 2.21071 19.0391 2.58579 19.4142C2.96086 19.7893 3.46957 20 4 20H20M9.5 4H14.5L17 7H20C20.5304 7 21.0391 7.21071 21.4142 7.58579C21.7893 7.96086 22 8.46957 22 9V16.5M14.1209 15.1209C13.8453 15.4122 13.5142 15.6453 13.147 15.8065C12.7798 15.9676 12.3841 16.0535 11.9831 16.0591C11.5822 16.0647 11.1842 15.9898 10.8127 15.8389C10.4411 15.6881 10.1036 15.4642 9.82009 15.1807C9.53654 14.8972 9.31272 14.5596 9.16185 14.1881C9.01098 13.8166 8.93612 13.4186 8.9417 13.0177C8.94727 12.6167 9.03317 12.2209 9.19431 11.8538C9.35546 11.4866 9.58858 11.1554 9.8799 10.8799" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/>',
  },
  'camera/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M14.5 4H9.5L7 7H4C3.46957 7 2.96086 7.21071 2.58579 7.58579C2.21071 7.96086 2 8.46957 2 9V18C2 18.5304 2.21071 19.0391 2.58579 19.4142C2.96086 19.7893 3.46957 20 4 20H20C20.5304 20 21.0391 19.7893 21.4142 19.4142C21.7893 19.0391 22 18.5304 22 18V9C22 8.46957 21.7893 7.96086 21.4142 7.58579C21.0391 7.21071 20.5304 7 20 7H17L14.5 4ZM15 13C15 14.6569 13.6569 16 12 16C10.3431 16 9 14.6569 9 13C9 11.3431 10.3431 10 12 10C13.6569 10 15 11.3431 15 13Z" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/>',
  },
  'chat/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M18 3.5625C19.6569 3.5625 21 4.88267 21 6.51118V15.3572C21 16.9857 19.6569 18.3059 18 18.3059H7.37153C6.91572 18.3059 6.47358 18.4616 6.11835 18.7472L4.22461 20.2697C3.73491 20.6631 3 20.3206 3 19.6989V6.51118C3 4.88267 4.34315 3.5625 6 3.5625H18Z" fill="currentColor" stroke="currentColor" stroke-width="1.5"/><path d="M8.625 10.875C8.625 11.4963 8.12132 12 7.5 12C6.87868 12 6.375 11.4963 6.375 10.875C6.375 10.2537 6.87868 9.75 7.5 9.75C8.12132 9.75 8.625 10.2537 8.625 10.875Z" fill="white"/><path d="M13.125 10.875C13.125 11.4963 12.6213 12 12 12C11.3787 12 10.875 11.4963 10.875 10.875C10.875 10.2537 11.3787 9.75 12 9.75C12.6213 9.75 13.125 10.2537 13.125 10.875Z" fill="white"/><path d="M17.7757 10.875C17.7757 11.4963 17.272 12 16.6507 12C16.0294 12 15.5257 11.4963 15.5257 10.875C15.5257 10.2537 16.0294 9.75 16.6507 9.75C17.272 9.75 17.7757 10.2537 17.7757 10.875Z" fill="white"/>',
    multicolor: true,
  },
  'check/outline/12': {
    viewBox: '0 0 12 12',
    body: '<path d="M10 3L4.5 8.5L2 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'check/outline/20': {
    viewBox: '0 0 20 20',
    body: '<path d="M6.25 10.375L9.25 13.375L13.75 6.625" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/>',
  },
  'check/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M20 6L9 17L4 12" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'chevron-down/outline/12': {
    viewBox: '0 0 12 12',
    body: '<path d="M9 4.5L6 7.5L3 4.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'chevron-down/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M18 9L12 15L6 9" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'chevron-left/outline/12': {
    viewBox: '0 0 12 12',
    body: '<path d="M7.5 9L4.5 6L7.5 3" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/>',
  },
  'chevron-left/outline/16': {
    viewBox: '0 0 16 16',
    body: '<path d="M10 12L6 8L10 4" stroke-width="1.33333" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/>',
  },
  'chevron-left/outline/20': {
    viewBox: '0 0 20 20',
    body: '<path d="M12.5 15L7.5 10L12.5 5" stroke-width="1.66667" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/>',
  },
  'chevron-left/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M15 18L9 12L15 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'chevron-right/outline/12': {
    viewBox: '0 0 12 12',
    body: '<path d="M4.5 3L7.5 6L4.5 9" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/>',
  },
  'chevron-right/outline/16': {
    viewBox: '0 0 16 16',
    body: '<path d="M6 4L10 8L6 12" stroke-width="1.33333" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/>',
  },
  'chevron-right/outline/20': {
    viewBox: '0 0 20 20',
    body: '<path d="M7.5 5L12.5 10L7.5 15" stroke-width="1.66667" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/>',
  },
  'chevron-right/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M9 6L15 12L9 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'chevron-up/outline/12': {
    viewBox: '0 0 12 12',
    body: '<path d="M3 7.5L6 4.5L9 7.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'chevron-up/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M6 15L12 9L18 15" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'circle-check/filled/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M12 1C18.0751 1 23 5.92487 23 12C23 18.0751 18.0751 23 12 23C5.92487 23 1 18.0751 1 12C1 5.92487 5.92487 1 12 1ZM15.707 9.29297C15.3165 8.90245 14.6835 8.90245 14.293 9.29297L11 12.5859L9.70703 11.293C9.31651 10.9024 8.68349 10.9025 8.29297 11.293C7.90244 11.6835 7.90244 12.3165 8.29297 12.707L10.293 14.707C10.6835 15.0975 11.3165 15.0976 11.707 14.707L15.707 10.707C16.0975 10.3165 16.0975 9.68349 15.707 9.29297Z" fill="currentColor"/>',
  },
  'circle-check/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M9 12L11 14L15 10M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'circle-check-v2/filled/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M23.1092 12.912C23.089 13.7036 22.968 13.7819 22.7828 14.4957C21.4133 19.7733 16.2183 22.8628 10.9335 22.4659C10.7673 22.4534 10.5143 22.3026 10.3386 22.2765C7.22389 21.7862 4.46449 19.9675 2.74358 17.3285C2.37391 16.7625 2.05124 16.3725 1.79469 15.7433C0.753344 13.2143 0.697992 10.4788 1.8513 7.9772C2.69432 6.14854 4.41723 4.52174 6.06186 3.42312C7.35101 2.56198 9.4109 1.79921 10.9527 1.59199C13.02 1.31415 15.427 1.67758 17.3361 2.52138C19.8223 3.55087 21.553 5.64814 22.5054 8.13606C22.6406 8.6207 22.8228 9.18903 22.9341 9.66743C23.1832 10.7302 23.2425 11.8286 23.1092 12.912ZM8.29924 14.6665C9.29936 15.7407 10.7827 17.5989 12.3767 16.2005C12.6683 15.9281 12.9079 15.6071 13.1669 15.3046C14.0611 14.2722 14.8712 13.1367 15.7643 12.1025C16.2853 11.4992 16.9189 11.0035 17.4454 10.3588C18.0756 9.58697 17.4442 8.56019 16.5758 8.55529C16.5335 8.55472 16.4911 8.55741 16.4492 8.56332C15.268 8.89379 15.0714 9.48468 14.2882 10.2363C13.2095 11.2715 12.4111 12.8466 11.3469 13.7673C10.6325 14.3854 9.03666 11.4707 7.92205 11.8642C6.07518 12.5161 7.54916 13.8727 8.29924 14.6665Z" fill="currentColor"/>',
  },
  'circle-reject/filled/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M12 1C18.0751 1 23 5.92487 23 12C23 18.0751 18.0751 23 12 23C5.92487 23 1 18.0751 1 12C1 5.92487 5.92487 1 12 1ZM15.5352 8.46484C15.1446 8.07432 14.5116 8.07432 14.1211 8.46484L12 10.5859L9.87891 8.46484C9.48838 8.07432 8.85537 8.07432 8.46484 8.46484C8.07432 8.85537 8.07432 9.48838 8.46484 9.87891L10.5859 12L8.46484 14.1211C8.07432 14.5116 8.07432 15.1446 8.46484 15.5352C8.85537 15.9257 9.48838 15.9257 9.87891 15.5352L12 13.4141L14.1211 15.5352C14.5116 15.9257 15.1446 15.9257 15.5352 15.5352C15.9257 15.1446 15.9257 14.5116 15.5352 14.1211L13.4141 12L15.5352 9.87891C15.9257 9.48838 15.9257 8.85537 15.5352 8.46484Z" fill="currentColor"/>',
  },
  'circle-reject/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.17157 14.8284L12 12L14.8284 9.17157M9.17157 9.17157L14.8284 14.8284" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'circle-reject-v2/filled/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M1.24279 10.4404C1.30947 9.86887 1.85218 8.07343 2.18738 7.59388C2.73798 6.8062 3.25687 5.85449 3.92791 5.15313C4.33119 4.73163 4.75945 4.42879 5.22677 4.08498C5.71613 3.72496 6.20112 3.37331 6.72443 3.06398C6.95663 2.92674 7.2042 2.84794 7.43371 2.73316C8.1292 2.38537 8.82189 2.14789 9.57143 1.94711C9.83292 1.87707 10.1136 1.82628 10.3823 1.76312C10.5595 1.7215 10.7875 1.62041 10.9526 1.5921C11.8971 1.43003 12.9477 1.49252 13.8809 1.69624C14.06 1.73536 14.2509 1.86832 14.4026 1.90074C14.9608 2.00541 15.5127 2.15339 16.0569 2.3146C16.4091 2.41894 16.7254 2.58554 17.0519 2.75384C17.4383 2.953 17.8418 3.12199 18.2156 3.34844C19.5337 4.14713 20.5857 5.37205 21.2842 6.73721C21.5686 7.29325 21.8397 7.82728 22.0396 8.42058C22.2006 8.93375 22.3523 9.58737 22.4762 10.1216C22.6819 11.2359 22.9351 12.2536 22.5281 13.3765C22.4899 13.4821 22.492 13.8763 22.4605 14.0242C22.3426 14.5775 22.2335 15.1482 22.0493 15.6834C21.8542 16.1515 21.5781 16.5738 21.3735 17.0778C21.2535 17.2359 21.0498 17.7002 20.9254 17.9047C20.6037 18.4335 20.2364 18.9158 19.81 19.3631C17.9397 21.2986 15.3847 22.4229 12.6942 22.4946C11.8698 22.5135 10.5425 22.4882 9.74926 22.3259C8.35229 22.04 6.84282 21.3463 5.68923 20.5124C5.15514 20.1263 4.74336 19.8738 4.25584 19.4065C2.22773 17.4922 1.05446 14.8429 1 12.0546C1.04548 11.4947 1.18777 11.0277 1.24279 10.4404ZM9.95476 12.0432C9.89032 12.2192 9.76682 12.3652 9.65312 12.5116C9.48952 12.7245 9.31572 12.9293 9.13237 13.1253C8.69008 13.5906 7.80737 14.2797 7.90456 14.9647C8.02756 15.8316 8.86057 16.4648 9.68085 15.9461C9.9155 15.7899 10.1089 15.5827 10.3114 15.3878C10.781 14.936 11.2719 14.3984 11.8392 14.0707C11.9773 14.1074 12.2777 14.1807 12.3856 14.2641C13.2123 14.9031 13.8742 15.9461 14.9773 16.1249C15.5874 16.2237 16.1932 15.6056 16.3608 15.0658C16.396 14.954 16.3947 14.7315 16.3926 14.6071C15.8363 13.7556 14.7184 12.911 13.9807 12.145C13.9883 12.0255 13.9924 11.8781 14.0202 11.7641C14.4211 11.2589 14.9585 10.8047 15.4006 10.3453C15.7824 9.94847 16.3199 9.60191 16.1966 8.97798C16.0408 8.18952 15.4381 7.87274 14.6968 7.94662C14.0955 8.08785 13.2019 8.9716 12.7594 9.42641C11.8051 10.4072 11.709 10.0651 10.8179 9.29874C10.2938 8.84798 9.57982 7.99772 8.80983 8.1848C8.50333 8.25926 8.19419 8.4811 8.02178 8.74501C7.43304 9.80832 8.68024 10.5785 9.29847 11.2387C9.55243 11.5099 9.7487 11.7647 9.95476 12.0432Z" fill="currentColor"/>',
  },
  'circle-request/filled/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M12 1C18.0751 1 23 5.92487 23 12C23 18.0751 18.0751 23 12 23C5.92487 23 1 18.0751 1 12C1 5.92487 5.92487 1 12 1ZM12 15C11.4477 15 11 15.4477 11 16C11 16.5523 11.4477 17 12 17H12.0098C12.562 17 13.0098 16.5523 13.0098 16C13.0098 15.4477 12.562 15 12.0098 15H12ZM12 7C11.4477 7 11 7.44772 11 8V12C11 12.5523 11.4477 13 12 13C12.5523 13 13 12.5523 13 12V8C13 7.44772 12.5523 7 12 7Z" fill="currentColor"/>',
  },
  'circle-request/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M12 8V12M12 16H12.01M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'circle-request-v2/filled/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M11.6016 1.5149C11.6304 1.51312 11.6591 1.51162 11.6879 1.5104C12.3153 1.48312 12.9954 1.50709 13.6143 1.61132C13.986 1.67391 14.3103 1.81617 14.669 1.91737C15.0184 2.01596 15.3786 2.05966 15.7279 2.16539C16.6378 2.44079 18.2269 3.18446 18.9202 3.82522C20.8997 5.65452 22.4883 8.96444 22.5944 11.6671C22.6457 12.9754 22.2619 14.7438 21.7384 15.937C21.5121 16.453 21.2201 16.9402 20.9398 17.4281C20.549 18.1085 20.1358 18.7639 19.5999 19.3415C18.9478 20.0443 18.2075 20.5368 17.3948 21.0286C17.1455 21.1795 16.8929 21.3453 16.6306 21.4717C16.1971 21.6806 15.1657 22.0459 14.6943 22.1642C14.4385 22.2281 14.1643 22.2381 13.9031 22.2753C13.2692 22.3659 12.6436 22.4759 12.0022 22.4995C8.92735 22.5276 6.21447 21.3443 3.98974 19.2631C3.4607 18.7224 2.76371 17.9418 2.41527 17.2696C1.63755 15.7693 1.0497 13.9892 1.00297 12.2907C0.986389 11.6882 1.03886 10.3793 1.16829 9.80939C1.39597 8.80693 1.90351 7.57362 2.42668 6.68895C2.59756 6.43082 3.46478 5.31252 3.72733 5.05928C4.95355 3.8765 6.83526 2.89638 8.38923 2.20897C8.73776 2.04096 9.2641 2.04554 9.59998 1.9264C10.3446 1.6623 10.8101 1.55012 11.6016 1.5149ZM11.9832 12.9101C12.3088 12.839 12.6401 12.6069 12.8108 12.2887C13.1884 11.5537 13.0803 10.5901 13.2405 9.77908C13.3008 9.47375 13.2357 8.95461 13.2748 8.62911C13.3921 7.65388 13.0409 6.30476 11.7861 6.45652C11.3665 6.5703 11.0095 6.84621 10.7935 7.22346C10.4506 7.81992 10.3869 10.9419 10.6483 11.7363C10.7748 12.1209 11.023 12.6137 11.4074 12.8187C11.6218 12.933 11.755 12.9381 11.9832 12.9101ZM12.2102 17.4442C12.5326 17.36 12.784 17.1714 12.9511 16.8807C13.1059 16.6074 13.1469 16.2842 13.0653 15.981C12.9952 15.7198 12.8239 15.4973 12.5892 15.3629C12.2601 15.1756 11.7683 15.1924 11.4003 15.2324C10.8411 15.4282 10.3895 15.9811 10.6019 16.5987C10.7193 16.9315 10.9642 17.2038 11.2825 17.3559C11.5895 17.5042 11.8839 17.4884 12.2102 17.4442Z" fill="currentColor"/>',
  },
  'clock/filled/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M12 1C18.0751 1 23 5.92487 23 12C23 18.0751 18.0751 23 12 23C5.92487 23 1 18.0751 1 12C1 5.92487 5.92487 1 12 1ZM12 5C11.4477 5 11 5.44772 11 6V12C11 12.3788 11.214 12.7251 11.5527 12.8945L15.5527 14.8945C16.0467 15.1415 16.6475 14.9412 16.8945 14.4473C17.1415 13.9533 16.9412 13.3525 16.4473 13.1055L13 11.3818V6C13 5.44772 12.5523 5 12 5Z" fill="currentColor"/>',
  },
  'clock/outline/16': {
    viewBox: '0 0 16 16',
    body: '<g clip-path="url(#clock-outline-16-clip0_721_1983)"><path d="M8.00001 4V8L10.6667 9.33333M14.6667 8C14.6667 11.6819 11.6819 14.6667 8.00001 14.6667C4.31811 14.6667 1.33334 11.6819 1.33334 8C1.33334 4.3181 4.31811 1.33333 8.00001 1.33333C11.6819 1.33333 14.6667 4.3181 14.6667 8Z" stroke-width="1.33333" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/></g><defs><clipPath id="clock-outline-16-clip0_721_1983"><rect width="16" height="16" fill="currentColor"/></clipPath></defs>',
  },
  'clock/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M12 6V12L16 14M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'close/outline/12': {
    viewBox: '0 0 12 12',
    body: '<path d="M3.52513 3.52514L8.47487 8.47488M8.47487 3.52514L3.52513 8.47488" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'close/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M7.05025 7.05026L16.9497 16.9498M16.9497 7.05026L7.05025 16.9498" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'dashboard/filled/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M9 3H4C3.44772 3 3 3.44772 3 4V20C3 20.5523 3.44772 21 4 21H9C9.55228 21 10 20.5523 10 20V4C10 3.44772 9.55228 3 9 3Z" fill="currentColor"/><path d="M20 3H15C14.4477 3 14 3.44772 14 4V9C14 9.55228 14.4477 10 15 10H20C20.5523 10 21 9.55228 21 9V4C21 3.44772 20.5523 3 20 3Z" fill="currentColor"/><path d="M20 14H15C14.4477 14 14 14.4477 14 15V20C14 20.5523 14.4477 21 15 21H20C20.5523 21 21 20.5523 21 20V15C21 14.4477 20.5523 14 20 14Z" fill="currentColor"/><path d="M9 3H4C3.44772 3 3 3.44772 3 4V20C3 20.5523 3.44772 21 4 21H9C9.55228 21 10 20.5523 10 20V4C10 3.44772 9.55228 3 9 3Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 3H15C14.4477 3 14 3.44772 14 4V9C14 9.55228 14.4477 10 15 10H20C20.5523 10 21 9.55228 21 9V4C21 3.44772 20.5523 3 20 3Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 14H15C14.4477 14 14 14.4477 14 15V20C14 20.5523 14.4477 21 15 21H20C20.5523 21 21 20.5523 21 20V15C21 14.4477 20.5523 14 20 14Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'dashboard/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M9 3H4C3.44772 3 3 3.44772 3 4V20C3 20.5523 3.44772 21 4 21H9C9.55228 21 10 20.5523 10 20V4C10 3.44772 9.55228 3 9 3Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 3H15C14.4477 3 14 3.44772 14 4V9C14 9.55228 14.4477 10 15 10H20C20.5523 10 21 9.55228 21 9V4C21 3.44772 20.5523 3 20 3Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 14H15C14.4477 14 14 14.4477 14 15V20C14 20.5523 14.4477 21 15 21H20C20.5523 21 21 20.5523 21 20V15C21 14.4477 20.5523 14 20 14Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'detail/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M4 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V7L15 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V8M14 2V6C14 6.53043 14.2107 7.03914 14.5858 7.41421C14.9609 7.78929 15.4696 8 16 8H20M2 13V12H8V13M5 12V18M4 18H6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'diagonal/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M7 7H17V17" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/><path d="M7 17L17 7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/>',
  },
  'edit-2/filled/24': {
    viewBox: '0 0 24 24',
    body: '<g transform="scale(0.6666667)"><path d="M18 30H31.5" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/><path d="M24.75 5.2501C25.3467 4.65336 26.1561 4.31812 27 4.31812C27.4179 4.31812 27.8316 4.40042 28.2177 4.56033C28.6037 4.72024 28.9545 4.95462 29.25 5.2501C29.5455 5.54557 29.7799 5.89635 29.9398 6.2824C30.0997 6.66846 30.182 7.08223 30.182 7.5001C30.182 7.91796 30.0997 8.33173 29.9398 8.71779C29.7799 9.10384 29.5455 9.45462 29.25 9.7501L10.5 28.5001L4.5 30.0001L6 24.0001L24.75 5.2501Z" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/></g>',
  },
  'edit/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M18.1911 10.7149C18.4476 10.4584 18.651 10.1539 18.7898 9.81884C18.9286 9.48375 19 9.1246 19 8.7619C19 8.39921 18.9286 8.04006 18.7898 7.70497C18.651 7.36988 18.4476 7.06541 18.1911 6.80894C17.9347 6.55248 17.6303 6.34904 17.2952 6.21024C16.9601 6.07144 16.601 6 16.2384 6C15.8757 6 15.5166 6.07144 15.1815 6.21024C14.8465 6.34904 14.542 6.55248 14.2856 6.80894L7.77205 13.3258C7.46295 13.6347 7.23669 14.0166 7.11419 14.4362L6.026 18.1678C5.99337 18.2797 5.99142 18.3983 6.02034 18.5112C6.04926 18.6241 6.108 18.7272 6.1904 18.8096C6.2728 18.892 6.37584 18.9507 6.48872 18.9797C6.60161 19.0086 6.7202 19.0066 6.83207 18.974L10.5634 17.8857C10.9829 17.7632 11.3647 17.5369 11.6737 17.2278L18.1911 10.7149Z" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/><path d="M13.5 8.5L16.5 11.5" stroke-width="2" stroke="currentColor"/>',
  },
  'etc/filled/24': {
    viewBox: '0 0 24 24',
    body: '<circle cx="5.5" cy="12.5" r="1.5" fill="currentColor"/><circle cx="11.5" cy="12.5" r="1.5" fill="currentColor"/><circle cx="17.5" cy="12.5" r="1.5" fill="currentColor"/>',
  },
  'expand/outline/24': {
    viewBox: '0 0 24 24',
    body: '<g transform="translate(0 -2)"><path d="M21 23L15 17M16.2 23H21V18.2M7.8 23H3V18.2M3 23L9 17M16.2 5H21V9.8M21 5L15 11M7.8 5H3V9.8M3 5L9 11" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/></g>',
  },
  'favorite/filled/24': {
    viewBox: '0 0 24 24',
    body: '<g clip-path="url(#favorite-filled-24-clip0_791_2061)"><path d="M23 8.50006C23 11.2397 21.1925 13.2488 19.7061 14.7061L19.707 14.7071L12.707 21.7071C12.3165 22.0976 11.6835 22.0976 11.293 21.7071L4.30469 14.7188C2.79906 13.2633 1 11.253 1 8.50006C1 6.77615 1.68433 5.12237 2.90332 3.90338C4.12231 2.68439 5.77609 2.00006 7.5 2.00006C8.48018 2.00006 9.37344 2.14007 10.2471 2.52057C10.8603 2.78767 11.4318 3.16128 12 3.64166C12.5682 3.16128 13.1397 2.78767 13.7529 2.52057C14.6266 2.14007 15.5198 2.00006 16.5 2.00006C18.2239 2.00006 19.8777 2.6844 21.0967 3.90338C22.3157 5.12237 23 6.77615 23 8.50006Z" fill="currentColor"/></g><defs><clipPath id="favorite-filled-24-clip0_791_2061"><rect width="24" height="24" fill="currentColor"/></clipPath></defs>',
  },
  'favorite/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M19 14C20.49 12.54 22 10.79 22 8.5C22 7.04131 21.4205 5.64236 20.3891 4.61091C19.3576 3.57946 17.9587 3 16.5 3C14.74 3 13.5 3.5 12 5C10.5 3.5 9.26 3 7.5 3C6.04131 3 4.64236 3.57946 3.61091 4.61091C2.57946 5.64236 2 7.04131 2 8.5C2 10.8 3.5 12.55 5 14L12 21L19 14Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'forward/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M12 5L19 12L12 19M19 12H5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'gift-cancel/filled/24': {
    viewBox: '0 0 24 24',
    body: '<g clip-path="url(#gift-cancel-filled-24-clip0_739_1318)"><path d="M15.999 2.5C17.3176 2.5 18.3641 2.96109 18.9453 3.81055C19.5165 4.64565 19.5051 5.67705 19.0654 6.48047C19.0618 6.48713 19.0574 6.49339 19.0537 6.5H20C21.3807 6.5 22 7.61929 22 9C22 10.3807 21.3807 11.5 20 11.5V13.5C20 17.2712 19.9997 19.1566 18.8281 20.3281C17.6566 21.4997 15.7712 21.5 12 21.5C8.22876 21.5 6.34345 21.4997 5.17188 20.3281C4.0003 19.1566 4 17.2712 4 13.5V11.5L3.75 11.4873C2.54428 11.3593 2 10.2944 2 9C2 7.61929 2.61929 6.5 4 6.5H4.94531C4.9416 6.4934 4.93723 6.48712 4.93359 6.48047C4.49398 5.67709 4.48257 4.64562 5.05371 3.81055C5.63484 2.96101 6.68138 2.50004 8 2.5C9.50915 2.50016 10.8607 3.48934 11.6416 4.41309C11.8246 4.62955 12.1744 4.62953 12.3574 4.41309C13.1382 3.48939 14.49 2.50033 15.999 2.5ZM9.81152 9.40625C9.24096 8.97535 8.31318 9.15215 8.16016 9.85059C8.08877 10.1767 8.19202 10.5408 8.5 10.9668C9.15199 11.8686 9.99745 12.6747 10.7275 13.5088C10.0847 14.2112 7.38151 16.6549 8.34668 17.6396C8.75134 18.0524 9.42443 17.7594 9.83496 17.3525C10.598 16.5962 11.795 15.4046 12.1045 15.0703C12.7297 15.7884 14.4054 17.9795 15.1611 17.999C15.2937 18.0008 15.4238 17.9566 15.5283 17.875C16.7715 16.9037 15.5402 15.791 14.7803 14.9199C14.3605 14.4387 13.9189 13.9705 13.4893 13.5C14.1054 12.8062 16.8002 10.615 15.9863 9.51074C15.6173 9.01081 14.858 9.28384 14.4082 9.71289C13.6184 10.4664 12.4244 11.6185 12.1045 12C11.5598 11.3426 10.6786 10.0613 9.81152 9.40625ZM8 4.5C7.12985 4.50003 6.807 4.78903 6.7041 4.93945C6.5915 5.10417 6.58028 5.32317 6.6875 5.51953C6.70272 5.54735 6.80776 5.68429 7.10156 5.8584C7.37564 6.02076 7.74512 6.17386 8.1748 6.27832C8.70834 6.40799 9.28705 6.45151 9.8457 6.37793C10.1815 6.3334 10.333 5.96289 10.1143 5.7041C9.52389 5.00575 8.67953 4.50019 8 4.5ZM15.999 4.5C15.3195 4.50038 14.475 5.00585 13.8848 5.7041C13.666 5.96302 13.8182 6.33367 14.1543 6.37793C14.7128 6.45142 15.2909 6.4079 15.8242 6.27832C16.2538 6.1739 16.6234 6.02072 16.8975 5.8584C17.1908 5.6846 17.296 5.54773 17.3115 5.51953C17.4188 5.32312 17.4076 5.10419 17.2949 4.93945C17.1919 4.78897 16.8689 4.5 15.999 4.5Z" fill="currentColor"/></g><defs><clipPath id="gift-cancel-filled-24-clip0_739_1318"><rect width="24" height="24" fill="currentColor"/></clipPath></defs>',
  },
  'gift-cancel/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M20.134 11.5V19.5C20.134 20.6046 19.2385 21.5 18.134 21.5H6.13397C5.02941 21.5 4.13397 20.6046 4.13397 19.5V11.5M20.134 11.5H4.13397M20.134 11.5C21.2385 11.5 22.134 10.6046 22.134 9.5V8.5C22.134 7.39543 21.2385 6.5 20.134 6.5H4.13397C3.02941 6.5 2.13397 7.39543 2.13397 8.5V9.5C2.13397 10.6046 3.02941 11.5 4.13397 11.5M12.134 21.5V6.5M12.134 6.5H16.634C17.297 6.5 17.9329 6.28929 18.4017 5.91421C18.8706 5.53914 19.134 5.03043 19.134 4.5C19.134 3.96957 18.8706 3.46086 18.4017 3.08579C17.9329 2.71071 17.297 2.5 16.634 2.5C13.134 2.5 12.134 6.5 12.134 6.5ZM12.134 6.5H7.63397C6.97093 6.5 6.33505 6.28929 5.86621 5.91421C5.39737 5.53914 5.13397 5.03043 5.13397 4.5C5.13397 3.96957 5.39737 3.46086 5.86621 3.08579C6.33505 2.71071 6.97093 2.5 7.63397 2.5C11.134 2.5 12.134 6.5 12.134 6.5Z" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/><path d="M22 3.41421L3.41421 22" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="#E84230"/>',
    multicolor: true,
  },
  'gift-done/filled/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M15.999 2C17.3176 2 18.3641 2.46109 18.9453 3.31055C19.5165 4.14565 19.5051 5.17705 19.0654 5.98047C19.0618 5.98713 19.0574 5.99339 19.0537 6H20C21.3807 6 22 7.11929 22 8.5C22 9.88071 21.3807 11 20 11V13C20 16.7712 19.9997 18.6566 18.8281 19.8281C17.6566 20.9997 15.7712 21 12 21C8.22876 21 6.34345 20.9997 5.17188 19.8281C4.0003 18.6566 4 16.7712 4 13V11L3.75 10.9873C2.54428 10.8593 2 9.79442 2 8.5C2 7.11929 2.61929 6 4 6H4.94531C4.9416 5.9934 4.93723 5.98712 4.93359 5.98047C4.49398 5.17709 4.48257 4.14562 5.05371 3.31055C5.63484 2.46101 6.68138 2.00004 8 2C9.50915 2.00016 10.8607 2.98934 11.6416 3.91309C11.8246 4.12955 12.1744 4.12953 12.3574 3.91309C13.1382 2.98939 14.49 2.00033 15.999 2ZM15.0879 11.1572C14.8721 10.948 14.5225 10.948 14.3066 11.1572L10.6445 14.707L9.19336 13.2998C8.97759 13.0906 8.62794 13.0907 8.41211 13.2998C8.19629 13.509 8.19629 13.8484 8.41211 14.0576L10.2539 15.8428C10.4697 16.052 10.8193 16.052 11.0352 15.8428L15.0879 11.9141C15.3036 11.7049 15.3036 11.3664 15.0879 11.1572ZM8 4C7.12985 4.00003 6.807 4.28903 6.7041 4.43945C6.5915 4.60417 6.58028 4.82317 6.6875 5.01953C6.70272 5.04735 6.80776 5.18429 7.10156 5.3584C7.37564 5.52076 7.74512 5.67386 8.1748 5.77832C8.70834 5.90799 9.28705 5.95151 9.8457 5.87793C10.1815 5.8334 10.333 5.46289 10.1143 5.2041C9.52389 4.50575 8.67953 4.00019 8 4ZM15.999 4C15.3195 4.00038 14.475 4.50585 13.8848 5.2041C13.666 5.46302 13.8182 5.83367 14.1543 5.87793C14.7128 5.95142 15.2909 5.9079 15.8242 5.77832C16.2538 5.6739 16.6234 5.52072 16.8975 5.3584C17.1908 5.1846 17.296 5.04773 17.3115 5.01953C17.4188 4.82312 17.4076 4.60419 17.2949 4.43945C17.1919 4.28897 16.8689 4 15.999 4Z" fill="currentColor"/>',
  },
  'gift/filled/24': {
    viewBox: '0 0 24 24',
    body: '<g clip-path="url(#gift-filled-24-clip0_739_1928)"><path d="M15.999 2.5C17.3176 2.5 18.3641 2.96109 18.9453 3.81055C19.5165 4.64565 19.5051 5.67705 19.0654 6.48047C19.0618 6.48713 19.0574 6.49339 19.0537 6.5H20C21.3807 6.5 22 7.61929 22 9C22 10.3807 21.3807 11.5 20 11.5V13.5C20 17.2712 19.9997 19.1566 18.8281 20.3281C17.6566 21.4997 15.7712 21.5 12 21.5C8.22876 21.5 6.34345 21.4997 5.17188 20.3281C4.0003 19.1566 4 17.2712 4 13.5V11.5L3.75 11.4873C2.54428 11.3593 2 10.2944 2 9C2 7.61929 2.61929 6.5 4 6.5H4.94531C4.9416 6.4934 4.93723 6.48712 4.93359 6.48047C4.49398 5.67709 4.48257 4.64562 5.05371 3.81055C5.63484 2.96101 6.68138 2.50004 8 2.5C9.50915 2.50016 10.8607 3.48934 11.6416 4.41309C11.8246 4.62955 12.1744 4.62953 12.3574 4.41309C13.1382 3.48939 14.49 2.50033 15.999 2.5ZM12 7.5C11.4477 7.5 11 7.75592 11 8.30821V19.6855C11 20.2378 11.4477 20.5 12 20.5C12.5523 20.5 13 20.2378 13 19.6855V8.30821C13 7.75592 12.5523 7.5 12 7.5ZM8 4.5C7.12985 4.50003 6.807 4.78903 6.7041 4.93945C6.5915 5.10417 6.58028 5.32317 6.6875 5.51953C6.70272 5.54735 6.80776 5.68429 7.10156 5.8584C7.37564 6.02076 7.74512 6.17386 8.1748 6.27832C8.70834 6.40799 9.28705 6.45151 9.8457 6.37793C10.1815 6.3334 10.333 5.96289 10.1143 5.7041C9.52389 5.00575 8.67953 4.50019 8 4.5ZM15.999 4.5C15.3195 4.50038 14.475 5.00585 13.8848 5.7041C13.666 5.96302 13.8182 6.33367 14.1543 6.37793C14.7128 6.45142 15.2909 6.4079 15.8242 6.27832C16.2538 6.1739 16.6234 6.02072 16.8975 5.8584C17.1908 5.6846 17.296 5.54773 17.3115 5.51953C17.4188 5.32312 17.4076 5.10419 17.2949 4.93945C17.1919 4.78897 16.8689 4.5 15.999 4.5Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/></g><defs><clipPath id="gift-filled-24-clip0_739_1928"><rect width="24" height="24" fill="currentColor"/></clipPath></defs>',
  },
  'gift/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M20.134 11.5V19.5C20.134 20.6046 19.2385 21.5 18.134 21.5H6.13397C5.02941 21.5 4.13397 20.6046 4.13397 19.5V11.5M20.134 11.5H4.13397M20.134 11.5C21.2385 11.5 22.134 10.6046 22.134 9.5V8.5C22.134 7.39543 21.2385 6.5 20.134 6.5H4.13397C3.02941 6.5 2.13397 7.39543 2.13397 8.5V9.5C2.13397 10.6046 3.02941 11.5 4.13397 11.5M12.134 21.5V6.5M12.134 6.5H16.634C17.297 6.5 17.9329 6.28929 18.4017 5.91421C18.8706 5.53914 19.134 5.03043 19.134 4.5C19.134 3.96957 18.8706 3.46086 18.4017 3.08579C17.9329 2.71071 17.297 2.5 16.634 2.5C13.134 2.5 12.134 6.5 12.134 6.5ZM12.134 6.5H7.63397C6.97093 6.5 6.33505 6.28929 5.86621 5.91421C5.39737 5.53914 5.13397 5.03043 5.13397 4.5C5.13397 3.96957 5.39737 3.46086 5.86621 3.08579C6.33505 2.71071 6.97093 2.5 7.63397 2.5C11.134 2.5 12.134 6.5 12.134 6.5Z" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/>',
  },
  'gift-return/filled/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M15.999 3C17.3176 3 18.3641 3.46109 18.9453 4.31055C19.5165 5.14565 19.5051 6.17705 19.0654 6.98047C19.0618 6.98713 19.0574 6.99339 19.0537 7H20C21.3807 7 22 8.11929 22 9.5C22 10.8807 21.3807 12 20 12V14C20 17.7712 19.9997 19.6566 18.8281 20.8281C17.6566 21.9997 15.7712 22 12 22C8.22876 22 6.34345 21.9997 5.17188 20.8281C4.0003 19.6566 4 17.7712 4 14V12L3.75 11.9873C2.54428 11.8593 2 10.7944 2 9.5C2 8.11929 2.61929 7 4 7H4.94531C4.9416 6.9934 4.93723 6.98712 4.93359 6.98047C4.49398 6.17709 4.48257 5.14562 5.05371 4.31055C5.63484 3.46101 6.68138 3.00004 8 3C9.50915 3.00016 10.8607 3.98934 11.6416 4.91309C11.8246 5.12955 12.1744 5.12953 12.3574 4.91309C13.1382 3.98939 14.49 3.00033 15.999 3ZM10.1123 9.5C9.28443 9.71364 8.16721 11.1282 7.57715 11.7939C7.44677 11.9407 7.36595 12.2085 7.36816 12.3838C7.67172 12.9575 8.41398 13.5149 8.86914 13.9902C9.1579 14.2921 9.60486 14.7055 9.9834 14.8369C10.809 15.1234 11.1545 14.058 10.6309 13.5205C10.4909 13.3767 10.348 13.2064 10.1992 13.0605C10.7944 13.0504 12.2266 13.0361 12.2266 13.0361C14.1105 13.0528 15.2829 14.1031 14.8311 15.5029C14.6553 16.0472 14.2376 16.51 13.6826 16.6484C12.3619 16.9777 10.1673 16.5807 9.75 17.3994C9.43412 18.0198 10.3558 18.478 11.0518 18.46L13.1543 18.4053C13.1695 18.4052 14.0343 18.4008 14.876 17.9287C15.7925 17.4146 16.2654 16.3538 16.3535 15.3066C16.4096 14.6405 16.3156 13.976 16 13.3027C15.6199 12.4768 14.9243 11.8426 14.0742 11.5469C13.0967 11.1967 11.2632 11.3125 10.1592 11.3076C10.6336 10.8551 11.3039 10.2966 10.624 9.62598C10.5061 9.50983 10.2706 9.46812 10.1123 9.5ZM8 5C7.12985 5.00003 6.807 5.28903 6.7041 5.43945C6.5915 5.60417 6.58028 5.82317 6.6875 6.01953C6.70272 6.04735 6.80776 6.18429 7.10156 6.3584C7.37564 6.52076 7.74512 6.67386 8.1748 6.77832C8.70834 6.90799 9.28705 6.95151 9.8457 6.87793C10.1815 6.8334 10.333 6.46289 10.1143 6.2041C9.52389 5.50575 8.67953 5.00019 8 5ZM15.999 5C15.3195 5.00038 14.475 5.50585 13.8848 6.2041C13.666 6.46302 13.8182 6.83367 14.1543 6.87793C14.7128 6.95142 15.2909 6.9079 15.8242 6.77832C16.2538 6.6739 16.6234 6.52072 16.8975 6.3584C17.1908 6.1846 17.296 6.04773 17.3115 6.01953C17.4188 5.82312 17.4076 5.60419 17.2949 5.43945C17.1919 5.28897 16.8689 5 15.999 5Z" fill="currentColor"/>',
  },
  'gift-return/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M4.13398 11.5V19.5C4.13398 20.6046 5.02941 21.5 6.13398 21.5H12.134V6.5M4.13398 11.5H20.134C21.2386 11.5 22.134 10.6046 22.134 9.5V8.5C22.134 7.39543 21.2385 6.5 20.134 6.5H4.13398C3.02941 6.5 2.13398 7.39543 2.13398 8.5V9.5C2.13398 10.6046 3.02941 11.5 4.13398 11.5ZM12.134 6.5H16.634C17.297 6.5 17.9329 6.28929 18.4017 5.91421C18.8706 5.53914 19.134 5.03043 19.134 4.5C19.134 3.96957 18.8706 3.46086 18.4017 3.08579C17.9329 2.71071 17.297 2.5 16.634 2.5C13.134 2.5 12.134 6.5 12.134 6.5ZM12.134 6.5H7.63398C6.97094 6.5 6.33505 6.28929 5.86621 5.91421C5.39737 5.53914 5.13398 5.03043 5.13398 4.5C5.13398 3.96957 5.39737 3.46086 5.86621 3.08579C6.33505 2.71071 6.97094 2.5 7.63398 2.5C11.134 2.5 12.134 6.5 12.134 6.5Z" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/><path d="M16.5 21.5H19.5C21.1569 21.5 22.5 20.1569 22.5 18.5C22.5 16.8431 21.1569 15.5 19.5 15.5H16.5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="#E84230"/><path d="M15.2036 15.0573C14.9321 15.29 14.9321 15.71 15.2036 15.9426L17.8059 18.1732C18.1841 18.4973 18.7683 18.2286 18.7683 17.7305V13.2695C18.7683 12.7714 18.1841 12.5027 17.8059 12.8268L15.2036 15.0573Z" fill="#E84230"/>',
    multicolor: true,
  },
  'gift-waiting/filled/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M15.999 2C17.3176 2 18.3641 2.46109 18.9453 3.31055C19.5165 4.14565 19.5051 5.17705 19.0654 5.98047C19.0618 5.98713 19.0574 5.99339 19.0537 6H20C21.3807 6 22 7.11929 22 8.5C22 9.88071 21.3807 11 20 11V13C20 16.7712 19.9997 18.6566 18.8281 19.8281C17.6566 20.9997 15.7712 21 12 21C8.22876 21 6.34345 20.9997 5.17188 19.8281C4.0003 18.6566 4 16.7712 4 13V11L3.75 10.9873C2.54428 10.8593 2 9.79442 2 8.5C2 7.11929 2.61929 6 4 6H4.94531C4.9416 5.9934 4.93723 5.98712 4.93359 5.98047C4.49398 5.17709 4.48257 4.14562 5.05371 3.31055C5.63484 2.46101 6.68138 2.00004 8 2C9.50915 2.00016 10.8607 2.98934 11.6416 3.91309C11.8246 4.12955 12.1744 4.12953 12.3574 3.91309C13.1382 2.98939 14.49 2.00033 15.999 2ZM8 13C7.44772 13 7 13.4477 7 14C7 14.5523 7.44772 15 8 15C8.55228 15 9 14.5523 9 14C9 13.4477 8.55228 13 8 13ZM12 13C11.4477 13 11 13.4477 11 14C11 14.5523 11.4477 15 12 15C12.5523 15 13 14.5523 13 14C13 13.4477 12.5523 13 12 13ZM16 13C15.4477 13 15 13.4477 15 14C15 14.5523 15.4477 15 16 15C16.5523 15 17 14.5523 17 14C17 13.4477 16.5523 13 16 13ZM8 4C7.12985 4.00003 6.807 4.28903 6.7041 4.43945C6.5915 4.60417 6.58028 4.82317 6.6875 5.01953C6.70272 5.04735 6.80776 5.18429 7.10156 5.3584C7.37564 5.52076 7.74512 5.67386 8.1748 5.77832C8.70834 5.90799 9.28705 5.95151 9.8457 5.87793C10.1815 5.8334 10.333 5.46289 10.1143 5.2041C9.52389 4.50575 8.67953 4.00019 8 4ZM15.999 4C15.3195 4.00038 14.475 4.50585 13.8848 5.2041C13.666 5.46302 13.8182 5.83367 14.1543 5.87793C14.7128 5.95142 15.2909 5.9079 15.8242 5.77832C16.2538 5.6739 16.6234 5.52072 16.8975 5.3584C17.1908 5.1846 17.296 5.04773 17.3115 5.01953C17.4188 4.82312 17.4076 4.60419 17.2949 4.43945C17.1919 4.28897 16.8689 4 15.999 4Z" fill="currentColor"/>',
  },
  'github/filled/24': {
    viewBox: '0 0 24 24',
    body: '<g clip-path="url(#github-filled-24-clip0_863_49)"><path d="M12 2C6.475 2 2 6.475 2 12C2 16.425 4.8625 20.1625 8.8375 21.4875C9.3375 21.575 9.525 21.275 9.525 21.0125C9.525 20.775 9.5125 19.9875 9.5125 19.15C7 19.6125 6.35 18.5375 6.15 17.975C6.0375 17.6875 5.55 16.8 5.125 16.5625C4.775 16.375 4.275 15.9125 5.1125 15.9C5.9 15.8875 6.4625 16.625 6.65 16.925C7.55 18.4375 8.9875 18.0125 9.5625 17.75C9.65 17.1 9.9125 16.6625 10.2 16.4125C7.975 16.1625 5.65 15.3 5.65 11.475C5.65 10.3875 6.0375 9.4875 6.675 8.7875C6.575 8.5375 6.225 7.5125 6.775 6.1375C6.775 6.1375 7.6125 5.875 9.525 7.1625C10.325 6.9375 11.175 6.825 12.025 6.825C12.875 6.825 13.725 6.9375 14.525 7.1625C16.4375 5.8625 17.275 6.1375 17.275 6.1375C17.825 7.5125 17.475 8.5375 17.375 8.7875C18.0125 9.4875 18.4 10.375 18.4 11.475C18.4 15.3125 16.0625 16.1625 13.8375 16.4125C14.2 16.725 14.5125 17.325 14.5125 18.2625C14.5125 19.6 14.5 20.675 14.5 21.0125C14.5 21.275 14.6875 21.5875 15.1875 21.4875C19.1375 20.1625 22 16.4125 22 12C22 6.475 17.525 2 12 2Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/></g><defs><clipPath id="github-filled-24-clip0_863_49"><rect width="20" height="20" fill="currentColor" transform="translate(2 2)"/></clipPath></defs>',
  },
  'home/filled/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M11.3861 2.47751L4.15818 8.09919C3.42742 8.66756 3 9.54148 3 10.4673V20C3 20.5304 3.21071 21.0391 3.58579 21.4142C3.96086 21.7893 4.46957 22 5 22H7.5C8.32843 22 9 21.3284 9 20.5V13.5C9 12.6716 9.67157 12 10.5 12H13.5C14.3284 12 15 12.6716 15 13.5V20.5C15 21.3284 15.6716 22 16.5 22H19C19.5304 22 20.0391 21.7893 20.4142 21.4142C20.7893 21.0391 21 20.5304 21 20V10.4673C21 9.54148 20.5726 8.66756 19.8418 8.0992L12.6139 2.47751C12.2528 2.19665 11.7472 2.19665 11.3861 2.47751Z" fill="currentColor" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'home/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M11.3861 2.47751L4.15818 8.09919C3.42742 8.66756 3 9.54148 3 10.4673V20C3 20.5304 3.21071 21.0391 3.58579 21.4142C3.96086 21.7893 4.46957 22 5 22H7.5C8.32843 22 9 21.3284 9 20.5V13.5C9 12.6716 9.67157 12 10.5 12H13.5C14.3284 12 15 12.6716 15 13.5V20.5C15 21.3284 15.6716 22 16.5 22H19C19.5304 22 20.0391 21.7893 20.4142 21.4142C20.7893 21.0391 21 20.5304 21 20V10.4673C21 9.54148 20.5726 8.66756 19.8418 8.0992L12.6139 2.47751C12.2528 2.19665 11.7472 2.19665 11.3861 2.47751Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'image-add/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M21 12V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V5C3 4.46957 3.21071 3.96086 3.58579 3.58579C3.96086 3.21071 4.46957 3 5 3H12M16 5H22M19 2V8M21 14.9999L17.914 11.9139C17.5389 11.539 17.0303 11.3284 16.5 11.3284C15.9697 11.3284 15.4611 11.539 15.086 11.9139L6 20.9999M11 9C11 10.1046 10.1046 11 9 11C7.89543 11 7 10.1046 7 9C7 7.89543 7.89543 7 9 7C10.1046 7 11 7.89543 11 9Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'image/filled/24': {
    viewBox: '0 0 24 24',
    body: '<g transform="scale(0.6666667)"><path d="M7.5 4H28.5C30.1569 4 31.5 5.34315 31.5 7V28C31.5 29.6569 30.1569 31 28.5 31H7.5C5.84315 31 4.5 29.6569 4.5 28V7C4.5 5.34315 5.84315 4 7.5 4Z" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/><path d="M16.5 13.5C16.5 15.1569 15.1569 16.5 13.5 16.5C11.8431 16.5 10.5 15.1569 10.5 13.5C10.5 11.8431 11.8431 10.5 13.5 10.5C15.1569 10.5 16.5 11.8431 16.5 13.5Z" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/><path d="M31.5 22.5L26.871 17.871C26.3084 17.3086 25.5455 16.9927 24.75 16.9927C23.9545 16.9927 23.1915 17.3086 22.629 17.871L10 30.5" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/></g>',
  },
  'important/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M5.00397 14C5.71917 14.1664 7.0733 13.9797 7.87345 14.0873C8.0894 15.0315 9.00954 17.6441 8.99993 18.3396C8.99477 18.7123 8.86173 19.0615 8.65816 19.3129C8.2709 19.7912 7.59833 20.0243 7.07937 19.998C6.78499 19.9831 6.48125 19.847 6.27943 19.5498C6.1523 19.3626 6.06104 19.133 5.98739 18.9023C5.81102 18.3496 5.69842 17.7393 5.55977 17.1672C5.38044 16.4272 5.15588 15.6718 5.04421 14.9077C4.99905 14.5985 4.99476 14.3145 5.00397 14Z" fill="#FED756"/><path d="M14.4271 5.93426C14.7315 5.195 15.196 4.81883 16.0524 5.08572C16.2847 5.15814 16.5621 5.43009 16.6603 5.66507C16.8216 6.41446 16.757 7.55301 16.7565 8.29285L16.756 12.1204L16.7565 15.1358C16.7565 15.6441 16.7688 16.1668 16.7501 16.6735C16.7338 17.1157 16.409 17.5264 15.9975 17.6707C15.6811 17.7807 15.3337 17.759 15.0335 17.6103C14.6943 17.44 14.5558 17.1365 14.4246 16.8056C13.992 16.5527 13.532 16.3469 13.0883 16.1169C11.6142 15.3527 10.3778 14.8199 8.70249 14.6816C8.29134 14.7175 7.22436 14.6859 6.75842 14.6853C5.94215 14.6028 4.56073 14.746 3.83111 14.6184C2.2306 14.3165 0.930998 13.0693 1.00284 11.3681C1.0405 10.5024 1.4221 9.68749 2.06295 9.10422C3.33004 7.93924 4.82817 8.18386 6.4138 8.13535C7.15928 8.11256 7.9849 8.06192 8.72363 8.0929C10.2618 8.02264 11.6926 7.30965 13.0505 6.64457C13.4777 6.43536 14.0235 6.17225 14.4271 5.93426Z" fill="#FEC2B7"/><path d="M1.00284 11.368C0.930998 13.0693 2.2306 14.3165 3.83111 14.6183C4.56073 14.7459 5.94215 14.6027 6.75842 14.6853C7.22436 14.6859 8.29134 14.7175 8.70249 14.6816V8.09198C7.96917 8.06283 7.15217 8.11273 6.4138 8.1353C4.82817 8.18381 3.33004 7.93919 2.06295 9.10417C1.4221 9.68744 1.0405 10.5023 1.00284 11.368Z" fill="#FE4E42"/><path d="M4.96686 8.75613C5.52406 8.71893 5.77465 8.98335 5.9151 9.48018C5.67522 10.4116 5.05174 10.0896 4.37551 10.4426C3.95644 10.6614 3.77515 11.0579 3.35249 11.2529C3.32121 11.2642 3.24194 11.2894 3.21105 11.2897C2.3092 11.2964 2.31701 10.3913 2.7607 9.85282C3.36101 9.1243 4.07531 8.873 4.96686 8.75613Z" fill="#FEC2B7"/><path d="M2.31664 11.61C2.49273 11.5501 2.68677 11.5767 2.84018 11.6819C2.99359 11.787 3.08844 11.9584 3.09606 12.1443C3.10712 12.4138 2.93393 12.6565 2.67545 12.7337C2.36742 12.8257 2.04244 12.6542 1.94463 12.3479C1.84685 12.0417 2.01229 11.7135 2.31664 11.61Z" fill="#FEC2B7"/><path d="M14.4271 5.93426C14.7315 5.195 15.1959 4.81883 16.0524 5.08572C16.2847 5.15814 16.5621 5.43009 16.6603 5.66507C16.8216 6.41446 16.757 7.55301 16.7564 8.29285L16.756 12.1204L16.7564 15.1358C16.7565 15.6441 16.7688 16.1668 16.7501 16.6735C16.7338 17.1157 16.409 17.5264 15.9975 17.6707C15.6811 17.7807 15.3337 17.759 15.0335 17.6103C14.6942 17.44 14.5558 17.1365 14.4246 16.8056C14.4404 16.7055 14.4268 16.1762 14.4256 16.0542C14.4185 15.503 14.4147 14.9518 14.4141 14.4005L14.4238 8.28452L14.432 6.74914C14.4338 6.57404 14.4546 6.07872 14.4271 5.93426Z" fill="#FE4E42"/><path d="M21.0904 6.42188C21.2637 6.40468 21.4984 6.47814 21.6416 6.57901C21.8062 6.69468 21.9179 6.87121 21.9519 7.06949C21.9896 7.29033 21.9202 7.50398 21.7896 7.68218C21.6179 7.91642 19.4453 9.2413 19.0775 9.4169C18.9969 9.45538 18.9052 9.47075 18.8176 9.48436C18.6339 9.5006 18.4533 9.46847 18.2928 9.37488C18.1119 9.26946 18.0038 9.08937 17.9534 8.88953C17.9088 8.71267 17.9232 8.5073 18.0229 8.3506C18.2189 8.04274 20.2621 6.77313 20.7096 6.55105C20.8332 6.48972 20.9566 6.45255 21.0904 6.42188Z" fill="#FED756"/><path d="M21.5172 10.6515C21.9366 10.6409 22.4782 10.5643 22.7819 10.8583C22.9207 10.9923 22.9994 11.1768 23 11.3697C23.0016 11.8681 22.5382 12.1406 22.0852 12.1452C21.3717 12.1525 20.6574 12.1468 19.9437 12.1461C19.1561 12.1551 18.4827 12.1862 18.5075 11.1729C18.667 10.9032 18.7611 10.8038 19.0317 10.6631L21.5172 10.6515Z" fill="#FED756"/><path d="M18.6251 13.4073C19.1378 13.3853 20.357 14.3652 20.8755 14.6187C20.9786 14.6691 21.2391 14.8518 21.3322 14.9344C21.4328 15.0254 21.5098 15.1396 21.5566 15.2669C21.7333 15.7614 21.365 16.1047 20.9344 16.2555C20.6874 16.2667 20.4749 16.2235 20.2727 16.0828C19.849 15.788 18.473 15.0249 18.1511 14.7162C18.0526 14.6217 17.9821 14.5018 17.9476 14.3697C17.8082 13.8443 18.1575 13.5291 18.6251 13.4073Z" fill="#FED756"/>',
    multicolor: true,
  },
  'info/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M12.5 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V7L15 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V13.5M14 2V6C14 6.53043 14.2107 7.03914 14.5858 7.41421C14.9609 7.78929 15.4696 8 16 8H20M13.378 15.6259C13.5752 15.4287 13.7317 15.1945 13.8384 14.9368C13.9452 14.6791 14.0001 14.4029 14.0001 14.1239C14.0001 13.845 13.9452 13.5687 13.8384 13.311C13.7317 13.0533 13.5752 12.8191 13.378 12.6219C13.1807 12.4247 12.9466 12.2682 12.6889 12.1614C12.4311 12.0547 12.1549 11.9998 11.876 11.9998C11.597 11.9998 11.3208 12.0547 11.0631 12.1614C10.8054 12.2682 10.5712 12.4247 10.374 12.6219L5.36398 17.6339C5.12622 17.8715 4.9522 18.1652 4.85798 18.4879L4.02098 21.3579C3.99588 21.444 3.99437 21.5352 4.01662 21.622C4.03887 21.7088 4.08404 21.7881 4.14742 21.8515C4.2108 21.9148 4.29006 21.96 4.37689 21.9823C4.46372 22.0045 4.55493 22.003 4.64098 21.9779L7.51098 21.1409C7.83364 21.0467 8.12735 20.8727 8.36498 20.6349L13.378 15.6259Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'information/outline/16': {
    viewBox: '0 0 16 16',
    body: '<g clip-path="url(#information-outline-16-clip0_513_2067)"><path d="M7.99999 10.6667L7.99999 8M7.99999 5.33333L7.99332 5.33333M1.33332 8C1.33332 4.3181 4.31809 1.33333 7.99999 1.33333C11.6819 1.33333 14.6667 4.3181 14.6667 8C14.6667 11.6819 11.6819 14.6667 7.99999 14.6667C4.31809 14.6667 1.33332 11.6819 1.33332 8Z" stroke="currentColor" stroke-width="1.33333" stroke-linecap="round" stroke-linejoin="round"/></g><defs><clipPath id="information-outline-16-clip0_513_2067"><rect width="16" height="16" fill="currentColor"/></clipPath></defs>',
  },
  'instagram/gray/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M16.3086 2.00781C19.4789 2.16843 22 4.78979 22 8V16L21.9922 16.3086C21.8368 19.3767 19.3767 21.8368 16.3086 21.9922L16 22H8C4.78979 22 2.16843 19.4789 2.00781 16.3086L2 16V8C2 4.68629 4.68629 2 8 2H16L16.3086 2.00781ZM8 4C5.79086 4 4 5.79086 4 8V16C4 18.2091 5.79086 20 8 20H16C18.2091 20 20 18.2091 20 16V8C20 5.79086 18.2091 4 16 4H8ZM12 7C14.7614 7 17 9.23858 17 12C17 14.7614 14.7614 17 12 17C9.23858 17 7 14.7614 7 12C7 9.23858 9.23858 7 12 7ZM12 9C10.3431 9 9 10.3431 9 12C9 13.6569 10.3431 15 12 15C13.6569 15 15 13.6569 15 12C15 10.3431 13.6569 9 12 9ZM17 6C17.5523 6 18 6.44772 18 7C18 7.55228 17.5523 8 17 8C16.4477 8 16 7.55228 16 7C16 6.44772 16.4477 6 17 6Z" fill="currentColor"/>',
  },
  'instagram/outline/24': {
    viewBox: '0 0 24 24',
    body: '<rect x="3" y="3" width="18" height="18" rx="5" stroke="url(#instagram-outline-24-paint0_linear_473_1613)" stroke-width="2"/><circle cx="12" cy="12" r="4" stroke="url(#instagram-outline-24-paint1_linear_473_1613)" stroke-width="2"/><circle cx="17" cy="7" r="1" fill="#EE07AE"/><defs><linearGradient id="instagram-outline-24-paint0_linear_473_1613" x1="-4.99965" y1="5.39791" x2="-1.50035" y2="25.1021" gradientUnits="userSpaceOnUse"><stop offset="0.00296149" stop-color="#9309E1"/><stop offset="0.216523" stop-color="#EA02C9"/><stop offset="0.558577" stop-color="#F6114F"/><stop offset="1" stop-color="#FDB203"/></linearGradient><linearGradient id="instagram-outline-24-paint1_linear_473_1613" x1="12" y1="7" x2="12" y2="15.5" gradientUnits="userSpaceOnUse"><stop stop-color="#CD0BAB"/><stop offset="0.524038" stop-color="#F40D59"/><stop offset="1" stop-color="#FB6A1B"/></linearGradient></defs>',
    multicolor: true,
  },
  'lightbulb/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M11.1338 15.5876C10.9399 15.6511 10.0685 15.5876 9.8091 15.5915C9.57625 15.5951 9.24911 15.6373 9.02379 15.6035C8.65225 15.5478 8.59078 15.0848 8.40913 14.768C8.21283 14.4257 8.06146 14.1803 7.77667 13.8913C7.48002 13.5902 7.1145 13.3224 6.79766 13.0492C6.46838 12.7597 6.17656 12.4306 5.92889 12.0696C5.54869 11.5223 5.26228 10.6577 5.18486 9.99563C5.07487 9.05504 5.12694 8.01354 5.47041 7.12367C5.63315 6.70203 5.7451 6.36697 5.96742 5.97123C7.83693 2.64355 12.741 2.07942 15.7947 4.02656C16.7113 4.60939 17.4968 5.37408 18.1021 6.27272C18.8842 7.41233 19.1772 8.8146 18.9162 10.1694C18.6569 11.5383 18.0308 12.5326 16.9278 13.3962C16.5805 13.6681 16.1725 13.9325 15.8764 14.2588C15.7142 14.4375 15.5298 14.6567 15.4022 14.8637C15.3036 15.0237 15.2177 15.3216 15.0629 15.4394C15.0092 15.4803 14.8262 15.5428 14.7579 15.5473C14.3312 15.5751 12.9594 15.6692 12.608 15.5925C12.4817 15.6253 11.4338 15.6196 11.2331 15.6217C11.2076 15.622 11.1586 15.6002 11.1338 15.5876Z" fill="#FBE27E"/><path d="M12.0858 11.4181C12.3258 11.0552 12.4831 10.6467 12.8159 10.3555C13.1834 10.0339 13.5803 9.8639 14.0753 9.89822C14.4588 9.92481 14.8343 10.0872 15.0964 10.3718C16.0973 11.6046 15.0875 13.1671 13.6679 13.3935C13.367 13.4415 13.087 13.4146 12.786 13.4254C12.7456 13.4269 12.7111 13.4334 12.6812 13.4591C12.6263 13.6148 12.6209 14.1526 12.6195 14.3419C12.6176 14.5998 12.5191 15.3821 12.608 15.5925C12.4817 15.6253 11.4338 15.6196 11.2331 15.6217C11.2076 15.622 11.1586 15.6002 11.1337 15.5876C11.1405 15.5761 11.147 15.5645 11.1533 15.5528C11.2577 15.3562 11.1953 14.4443 11.2088 14.1852C11.2189 13.992 11.2135 13.75 11.222 13.5522C11.2237 13.5115 11.209 13.3802 11.155 13.3732C10.7169 13.3027 10.2926 13.2992 9.88611 13.0918C9.40181 12.8446 8.94364 12.4517 8.77469 11.9168C8.6202 11.4277 8.58411 11.0115 8.80614 10.5419C9.22418 9.65758 10.1927 9.3833 11.0466 9.83682C11.6975 10.181 11.8788 10.7606 12.0858 11.4181Z" fill="#FABA0A"/><path d="M10.326 10.6068C10.5253 10.6366 10.7105 10.7679 10.8348 10.9221C10.9203 11.0302 10.9897 11.1499 11.0408 11.2776C11.1477 11.5452 11.2214 12.0168 11.2313 12.3087C11.2381 12.5107 10.7919 12.378 10.6584 12.3533C10.3868 12.2938 10.0814 12.1292 9.88227 11.9297C9.5937 11.6406 9.52227 11.0449 9.83816 10.7463C9.97686 10.6152 10.1457 10.6008 10.326 10.6068Z" fill="#FBE27E"/><path d="M14.07 10.8781C14.6244 10.9802 14.6824 11.6284 14.3718 12.0072C14.1158 12.3194 13.7662 12.4489 13.3758 12.5001C13.2597 12.506 12.9578 12.5172 12.8635 12.4734C12.742 12.329 13.0419 11.684 13.1221 11.535C13.3295 11.1491 13.5903 10.8477 14.07 10.8781Z" fill="#FBE27E"/><path d="M10.9895 4.29279C11.1699 4.30655 11.3146 4.33502 11.4455 4.4716C11.6126 4.6459 11.7446 4.84914 11.7426 5.09662C11.7377 5.47365 11.473 5.798 11.1028 5.8805C10.9063 5.92577 10.674 5.91123 10.4769 5.96226C10.0396 6.07553 9.55726 6.32581 9.25799 6.66456C8.92951 7.03638 8.81922 7.30399 8.26497 7.29722C7.7808 7.22786 7.47836 6.96212 7.4869 6.46221C7.49402 6.04539 7.92783 5.6085 8.22143 5.34178C8.80919 4.80784 9.59884 4.44309 10.3889 4.34599C10.6262 4.31776 10.7363 4.28399 10.9895 4.29279Z" fill="#FEF6E2"/><path d="M7.26553 7.5726C7.71485 7.56992 8.08244 7.92754 8.08927 8.37401C8.0961 8.82049 7.73963 9.18904 7.29043 9.19993C6.83535 9.21097 6.45854 8.85108 6.45161 8.39876C6.4447 7.94644 6.81032 7.57532 7.26553 7.5726Z" fill="#FEF6E2"/><path d="M15.0938 15.8353C15.1116 15.837 15.1294 15.8394 15.1471 15.8425C15.7103 15.9422 16.0081 16.4227 15.9087 16.9734C15.8618 17.2472 15.7067 17.4911 15.4779 17.6507C15.3091 17.7671 15.1499 17.8293 14.9455 17.8508C14.2481 17.9312 13.5311 17.8793 12.8315 17.9149C12.0852 17.9529 11.337 17.9776 10.5896 17.9827C10.08 17.9862 9.33003 18.0935 8.84492 18.0051C8.31918 17.8381 8.07388 17.4953 8.04672 16.9457C8.03818 16.7068 8.19502 16.4265 8.35897 16.2579C8.72025 15.8863 9.43226 15.9672 9.90461 15.9825L10.8793 16.0058C11.32 16.0157 11.7419 15.9977 12.1763 15.9971C12.9651 15.9961 13.7284 16.0571 14.5105 15.9125C14.6949 15.8784 14.907 15.8379 15.0938 15.8353Z" fill="#5B8FF5"/><path d="M14.3502 18.2658C14.5845 18.2822 14.7457 18.4464 14.8013 18.6695C14.8854 19.0069 14.8193 19.2571 14.6433 19.5496C14.512 19.7939 14.2032 20.093 13.9062 20.1386C13.0495 20.2704 12.1031 20.2609 11.2386 20.2691C10.681 20.2745 10.1102 20.3892 9.61919 20.0958C9.21136 19.7762 8.97728 19.4106 9.10711 18.8607C9.14326 18.7076 9.27237 18.5311 9.42174 18.466C9.59983 18.3885 9.87179 18.4345 10.0665 18.4136C10.6064 18.3781 11.1471 18.3809 11.6877 18.3724C11.9991 18.3677 12.3034 18.348 12.6137 18.3275C13.2082 18.3197 13.7563 18.3031 14.3502 18.2658Z" fill="#5B8FF5"/>',
    multicolor: true,
  },
  'link/outline/24': {
    viewBox: '0 0 24 24',
    body: '<g clip-path="url(#link-outline-24-clip0_760_2838)"><path d="M16.1088 3.00812C17.4024 3.01945 18.6402 3.53895 19.555 4.45375C20.4697 5.3686 20.9886 6.60633 20.9998 7.89996C21.011 9.19349 20.5138 10.4397 19.6152 11.3703L17.1376 13.8479C16.6374 14.3483 16.0352 14.7355 15.3723 14.9827C14.7094 15.23 14.0011 15.3312 13.2954 15.2807C12.5897 15.2301 11.9029 15.0288 11.282 14.6896C10.6611 14.3503 10.1204 13.8812 9.69662 13.3146C9.42471 12.9509 9.49921 12.4358 9.86286 12.1638C10.2266 11.8919 10.7417 11.9664 11.0137 12.33C11.2963 12.7076 11.6568 13.0203 12.0707 13.2464C12.4845 13.4725 12.9423 13.607 13.4127 13.6407C13.8831 13.6744 14.3554 13.6063 14.7973 13.4415C15.2392 13.2767 15.6412 13.0186 15.9747 12.685L18.4314 10.2282C19.0306 9.6078 19.3625 8.77614 19.355 7.91362C19.3474 7.05136 19.0017 6.22649 18.3921 5.61668C17.7822 5.00679 16.9568 4.66046 16.0943 4.65292C15.2318 4.64543 14.4009 4.97733 13.7805 5.57652L13.7797 5.57572L12.3742 6.97396C12.0521 7.29419 11.5315 7.29285 11.2113 6.97075C10.8911 6.64864 10.8924 6.12804 11.2145 5.80782L12.6288 4.40155C12.6316 4.39878 12.6348 4.39624 12.6377 4.39351C13.5683 3.49467 14.815 2.99688 16.1088 3.00812Z" fill="currentColor"/><path d="M10.7044 8.71895C11.4101 8.76949 12.0969 8.97084 12.7178 9.31005C13.3388 9.6493 13.8794 10.1184 14.3032 10.685C14.5752 11.0486 14.5012 11.5638 14.1377 11.8359C13.7741 12.1079 13.2581 12.034 12.9861 11.6704C12.7035 11.2927 12.3431 10.9794 11.9291 10.7533C11.5153 10.5272 11.0575 10.3926 10.5871 10.3589C10.1167 10.3252 9.64442 10.3933 9.20253 10.5581C8.76057 10.723 8.35864 10.981 8.02515 11.3147L5.56758 13.7714C4.96838 14.3918 4.6373 15.2235 4.64479 16.086C4.65233 16.9485 4.99866 17.7739 5.60854 18.3838C6.21835 18.9934 7.04323 19.3391 7.90548 19.3467C8.76801 19.3542 9.59967 19.0224 10.2201 18.4231L11.6159 17.0273C11.9371 16.7061 12.4577 16.7061 12.7789 17.0273C13.1 17.3485 13.1 17.8691 12.7789 18.1902L11.3621 19.6069C10.4316 20.5055 9.18535 21.0027 7.89183 20.9915C6.5982 20.9803 5.36046 20.4614 4.44562 19.5467C3.53081 18.6319 3.01132 17.3941 2.99999 16.1005C2.98875 14.8067 3.48654 13.56 4.38538 12.6294L4.39502 12.6189L6.86222 10.1517C7.36244 9.65137 7.9646 9.26419 8.62749 9.01691C9.29035 8.76967 9.99872 8.66843 10.7044 8.71895Z" fill="currentColor"/></g><defs><clipPath id="link-outline-24-clip0_760_2838"><rect width="24" height="24" fill="currentColor"/></clipPath></defs>',
  },
  'list/filled/24': {
    viewBox: '0 0 24 24',
    body: '<g transform="scale(0.6666667)"><path d="M12 9H31.5M12 18H31.5M12 27H31.5M4.5 9H4.515M4.5 18H4.515M4.5 27H4.515" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/></g>',
  },
  'location/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M20 10C20 16.4183 12 21.5 12 21.5C12 21.5 4 16.4183 4 10C4 5.58172 7.58172 2 12 2C16.4183 2 20 5.58172 20 10Z" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/><path d="M15.25 9.75C15.25 11.5449 13.7949 13 12 13C10.2051 13 8.75 11.5449 8.75 9.75C8.75 7.95507 10.2051 6.5 12 6.5C13.7949 6.5 15.25 7.95507 15.25 9.75Z" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/>',
  },
  'lock/filled/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M11.6448 0.136597C15.5165 -0.0652738 17.8968 2.32247 18.2659 6.13074C18.312 6.60684 18.3456 7.14018 18.4592 7.60339C18.6381 7.70656 18.9205 7.79689 19.1243 7.83777C20.09 8.03161 20.908 8.72645 21.3411 9.6239C21.737 10.4444 21.9522 11.696 21.9915 12.6219C22.0371 13.7009 21.8902 14.8484 21.7874 15.9218C21.6274 17.4035 21.5462 19.1468 20.553 20.3446C20.326 20.6182 19.5592 21.1297 19.2297 21.2557C18.1665 21.6626 16.9691 21.7632 15.845 21.868C14.6099 22.0089 13.576 22.068 12.3391 22.1014C11.3626 22.1323 10.3849 22.1331 9.40845 22.1024C6.06019 21.9975 2.82073 21.7673 2.25317 17.5878C1.94303 15.3038 1.8466 12.9071 2.37915 10.6503C2.4721 10.2565 2.76439 9.79968 2.93774 9.4325C3.53081 8.45665 4.44254 8.02813 5.48755 7.75183C5.5428 7.35488 5.56036 6.82633 5.59399 6.40417C5.7124 4.91751 6.18684 3.44468 7.14771 2.29089C8.339 0.860455 9.82802 0.271656 11.6448 0.136597ZM11.9954 11.9784C11.0542 12.0797 10.666 12.743 10.6067 13.6415C10.5871 13.9383 10.5706 14.2347 10.5745 14.5331C10.6077 15.3395 10.4606 17.3254 11.176 17.8827C11.4159 18.0687 11.7665 18.2177 12.0618 18.2274C12.4718 18.178 13.0316 17.8904 13.2131 17.4999C13.4121 17.0715 13.4284 15.5161 13.4377 15.0487C13.4603 13.922 13.7195 11.8747 11.9954 11.9784ZM11.3713 3.04968C10.6839 3.14837 10.1009 3.36725 9.58423 3.85632C8.56911 4.8175 8.17429 6.42808 8.36157 7.79968C9.71488 7.90393 10.9545 7.94578 12.3157 7.8407C12.9792 7.81462 13.6145 7.72135 14.2698 7.62292C14.6065 7.57237 15.1217 7.54204 15.4368 7.46863C15.5921 5.28385 14.3326 3.19262 12.051 3.03699C11.8245 3.02297 11.5972 3.02696 11.3713 3.04968Z" fill="currentColor"/>',
  },
  'log-out/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M9 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V5C3 4.46957 3.21071 3.96086 3.58579 3.58579C3.96086 3.21071 4.46957 3 5 3H9" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/><path d="M16 17L21 12L16 7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/><path d="M21 12H9" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/>',
  },
  'mail/filled/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M21 18C21 18.5523 20.5523 19 20 19H4C3.44772 19 3 18.5523 3 18V8.81934L10.4336 13.5439L10.4395 13.5479C10.9072 13.8408 11.4481 13.9961 12 13.9961C12.5519 13.9961 13.0928 13.8408 13.5605 13.5479L13.5664 13.5439L21 8.81934V18ZM20 5C20.5523 5 21 5.44771 21 6V6.4502L12.499 11.8525C12.3494 11.9463 12.1765 11.9961 12 11.9961C11.8235 11.9961 11.6496 11.9463 11.5 11.8525L3 6.4502V6C3 5.44772 3.44772 5 4 5H20Z" fill="currentColor"/>',
  },
  'menu/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M3 6H21M3 12H21M3 18H21" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'minus/outline/12': {
    viewBox: '0 0 12 12',
    body: '<path d="M2.5 6H9.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'more/outline/12': {
    viewBox: '0 0 12 12',
    body: '<path d="M6 6.5C6.27614 6.5 6.5 6.27614 6.5 6C6.5 5.72386 6.27614 5.5 6 5.5C5.72386 5.5 5.5 5.72386 5.5 6C5.5 6.27614 5.72386 6.5 6 6.5Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 3C6.27614 3 6.5 2.77614 6.5 2.5C6.5 2.22386 6.27614 2 6 2C5.72386 2 5.5 2.22386 5.5 2.5C5.5 2.77614 5.72386 3 6 3Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 10C6.27614 10 6.5 9.77614 6.5 9.5C6.5 9.22386 6.27614 9 6 9C5.72386 9 5.5 9.22386 5.5 9.5C5.5 9.77614 5.72386 10 6 10Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'more/outline/16': {
    viewBox: '0 0 16 16',
    body: '<path d="M8.66668 8C8.66668 8.36819 8.3682 8.66667 8.00001 8.66667C7.63182 8.66667 7.33334 8.36819 7.33334 8C7.33334 7.63181 7.63182 7.33333 8.00001 7.33333C8.3682 7.33333 8.66668 7.63181 8.66668 8ZM8.66668 3.33333C8.66668 3.70152 8.3682 4 8.00001 4C7.63182 4 7.33334 3.70152 7.33334 3.33333C7.33334 2.96514 7.63182 2.66667 8.00001 2.66667C8.3682 2.66667 8.66668 2.96514 8.66668 3.33333ZM8.66668 12.6667C8.66668 13.0349 8.3682 13.3333 8.00001 13.3333C7.63182 13.3333 7.33334 13.0349 7.33334 12.6667C7.33334 12.2985 7.63182 12 8.00001 12C8.3682 12 8.66668 12.2985 8.66668 12.6667Z" stroke-width="1.33333" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/>',
  },
  'more/outline/20': {
    viewBox: '0 0 20 20',
    body: '<path d="M10.8333 10C10.8333 10.4602 10.4602 10.8333 10 10.8333C9.53977 10.8333 9.16667 10.4602 9.16667 10C9.16667 9.53976 9.53977 9.16667 10 9.16667C10.4602 9.16667 10.8333 9.53976 10.8333 10ZM10.8333 4.16667C10.8333 4.6269 10.4602 5 10 5C9.53977 5 9.16667 4.6269 9.16667 4.16667C9.16667 3.70643 9.53977 3.33333 10 3.33333C10.4602 3.33333 10.8333 3.70643 10.8333 4.16667ZM10.8333 15.8333C10.8333 16.2936 10.4602 16.6667 10 16.6667C9.53977 16.6667 9.16667 16.2936 9.16667 15.8333C9.16667 15.3731 9.53977 15 10 15C10.4602 15 10.8333 15.3731 10.8333 15.8333Z" stroke-width="1.66667" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/>',
  },
  'more/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M12 13C12.5523 13 13 12.5523 13 12C13 11.4477 12.5523 11 12 11C11.4477 11 11 11.4477 11 12C11 12.5523 11.4477 13 12 13Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 6C12.5523 6 13 5.55228 13 5C13 4.44772 12.5523 4 12 4C11.4477 4 11 4.44772 11 5C11 5.55228 11.4477 6 12 6Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 20C12.5523 20 13 19.5523 13 19C13 18.4477 12.5523 18 12 18C11.4477 18 11 18.4477 11 19C11 19.5523 11.4477 20 12 20Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'music/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M9 18V5L21 3V16" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/><path d="M9 9L21 7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/><path d="M9 18C9 19.6569 7.65685 21 6 21C4.34315 21 3 19.6569 3 18C3 16.3431 4.34315 15 6 15C7.65685 15 9 16.3431 9 18Z" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/><path d="M21 16C21 17.6569 19.6569 19 18 19C16.3431 19 15 17.6569 15 16C15 14.3431 16.3431 13 18 13C19.6569 13 21 14.3431 21 16Z" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/>',
  },
  'notification-on/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M6 9C6 7.4087 6.63214 5.88258 7.75736 4.75736C8.88258 3.63214 10.4087 3 12 3C13.5913 3 15.1174 3.63214 16.2426 4.75736C17.3679 5.88258 18 7.4087 18 9C18 13.1262 19.0424 15.5151 19.8983 16.7812C20.1754 17.191 19.8433 18 19.3486 18H4.65139C4.15668 18 3.82465 17.191 4.10171 16.7812C4.9576 15.5151 6 13.1262 6 9Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 20.5C11.5 21.5 12.5 21.5 14 20.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><rect x="14" y="2" width="8" height="8" rx="4" fill="#E84230"/>',
    multicolor: true,
  },
  'notification/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M6 9C6 7.4087 6.63214 5.88258 7.75736 4.75736C8.88258 3.63214 10.4087 3 12 3C13.5913 3 15.1174 3.63214 16.2426 4.75736C17.3679 5.88258 18 7.4087 18 9C18 13.1262 19.0424 15.5151 19.8983 16.7812C20.1754 17.191 19.8433 18 19.3486 18H4.65139C4.15668 18 3.82465 17.191 4.10171 16.7812C4.9576 15.5151 6 13.1262 6 9Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 20.5C11.5 21.5 12.5 21.5 14 20.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  },
  'open-chat/filled/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M9.85278 4.01057C10.0952 3.99792 10.338 3.99663 10.5805 4.00666C12.6967 4.09626 14.7313 4.87129 16.1968 6.44023C17.2989 7.62026 17.7351 9.01111 17.6432 10.6041C17.5402 12.3896 16.6282 13.8397 15.3102 15.0204C13.7364 16.4301 11.5872 17.1125 9.4968 17.1778C8.9314 17.1955 8.34639 17.0794 7.78564 17.0531L7.60395 17.1932C6.98005 17.6769 6.40068 18.2464 5.73403 18.6849C5.42434 18.8887 5.01824 19.1757 4.63005 19.1115C4.38215 19.0705 4.13982 18.7782 4.14956 18.5221C4.19155 17.9938 4.28396 17.4433 4.37139 16.9186C4.43594 16.5313 4.46455 16.0836 4.54963 15.7087C3.13672 14.813 2.10234 13.0323 2.00752 11.3662C1.92495 9.66462 2.52519 8.00049 3.67493 6.74336C5.30288 4.92964 7.4686 4.14245 9.85278 4.01057Z" fill="currentColor"/><path d="M18.9915 9.53273C19.1982 9.66071 19.4593 9.75639 19.6742 9.88046C20.4671 10.3382 21.1044 11.0598 21.5269 11.8644C21.9822 12.7315 22.0891 13.6601 21.9601 14.6201C21.7536 16.1567 20.7854 17.3848 19.5444 18.2492C19.5645 19.0004 19.7941 19.7087 19.8328 20.4471C19.8459 20.6967 19.384 21.0199 19.1927 20.9613C18.5286 20.758 17.3586 19.7517 16.9357 19.2553C16.8849 19.221 16.0945 19.2707 15.9541 19.2713C14.8717 19.2771 13.8018 19.0623 12.8009 18.652C12.5168 18.5354 12.1986 18.3515 11.9222 18.2088C13.5648 17.8877 15.4899 16.8588 16.6732 15.6731C17.7854 14.5587 18.6454 13.113 18.9196 11.5402C19.0178 10.9772 18.9885 10.1214 18.9915 9.53273Z" fill="currentColor"/>',
  },
  'order-detail/filled/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M18.1543 3.00391C19.7394 3.08421 21 4.39489 21 6V20C21 21.6569 19.6569 23 18 23H6C4.34315 23 3 21.6569 3 20V6C3 4.34315 4.34315 3 6 3V5C6 6.65685 7.34315 8 9 8H15C16.6569 8 18 6.65685 18 5V3L18.1543 3.00391ZM8 15C7.44772 15 7 15.4477 7 16C7 16.5523 7.44772 17 8 17C8.55228 17 9 16.5523 9 16C9 15.4477 8.55228 15 8 15ZM12 15C11.4477 15 11 15.4477 11 16C11 16.5523 11.4477 17 12 17H16C16.5523 17 17 16.5523 17 16C17 15.4477 16.5523 15 16 15H12ZM8 10C7.44772 10 7 10.4477 7 11C7 11.5523 7.44772 12 8 12C8.55228 12 9 11.5523 9 11C9 10.4477 8.55228 10 8 10ZM12 10C11.4477 10 11 10.4477 11 11C11 11.5523 11.4477 12 12 12H16C16.5523 12 17 11.5523 17 11C17 10.4477 16.5523 10 16 10H12Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/><path d="M15 1C16.1046 1 17 1.89543 17 3V5C17 6.10457 16.1046 7 15 7H9C7.89543 7 7 6.10457 7 5V3C7 1.89543 7.89543 1 9 1H15Z" fill="currentColor"/>',
  },
  'order-detail/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M15 2H9C8.44772 2 8 2.44772 8 3V5C8 5.55228 8.44772 6 9 6H15C15.5523 6 16 5.55228 16 5V3C16 2.44772 15.5523 2 15 2Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 4H18C18.5304 4 19.0391 4.21071 19.4142 4.58579C19.7893 4.96086 20 5.46957 20 6V20C20 20.5304 19.7893 21.0391 19.4142 21.4142C19.0391 21.7893 18.5304 22 18 22H6C5.46957 22 4.96086 21.7893 4.58579 21.4142C4.21071 21.0391 4 20.5304 4 20V6C4 5.46957 4.21071 4.96086 4.58579 4.58579C4.96086 4.21071 5.46957 4 6 4H8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 11H16" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 16H16" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 11H8.01" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 16H8.01" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'panel-open/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M9 21L9 3M19 21L5 21C3.89543 21 3 20.1046 3 19L3 5C3 3.89543 3.89543 3 5 3L19 3C20.1046 3 21 3.89543 21 5L21 19C21 20.1046 20.1046 21 19 21Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'people/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M18 21C18 18.8783 17.1571 16.8434 15.6569 15.3431C14.1566 13.8429 12.1217 13 10 13M10 13C7.87827 13 5.84344 13.8429 4.34315 15.3431C2.84285 16.8434 2 18.8783 2 21M10 13C12.7614 13 15 10.7614 15 8C15 5.23858 12.7614 3 10 3C7.23858 3 5 5.23858 5 8C5 10.7614 7.23858 13 10 13ZM22 20C22 16.63 20 13.5 18 12C18.6575 11.5067 19.1832 10.859 19.5306 10.1142C19.8781 9.3694 20.0366 8.55042 19.9921 7.72975C19.9476 6.90908 19.7015 6.11204 19.2755 5.40915C18.8496 4.70626 18.2569 4.11921 17.55 3.69995" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'phone/filled/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M7.51367 3.00547C8.55699 2.93357 8.90895 3.58049 9.39352 4.34886C10.3564 5.87566 11.7916 7.59503 9.76516 9.01081C9.60054 9.12581 9.24157 9.41126 9.12893 9.5722L9.11613 9.59077C9.76078 11.2781 11.5168 13.2557 12.988 14.273C13.4793 14.6127 13.9065 14.8247 14.3822 15.1359C14.4317 15.0617 14.5347 14.9358 14.5968 14.8688C15.1211 14.2978 15.5554 13.6644 16.4056 13.6232C17.087 13.5901 17.6481 14.0906 18.2133 14.4185C18.9365 14.8381 19.6973 15.2709 20.3527 15.7882C20.6247 16.0029 20.856 16.5042 20.8671 16.8492C20.8984 17.706 20.0787 18.7468 19.5425 19.3427C19.0342 19.9341 18.4507 20.3067 17.6643 20.3869C15.6941 20.5879 13.3818 19.3911 11.7602 18.3833C11.414 18.1598 11.0239 17.9673 10.7016 17.712C9.13291 16.4695 7.72198 15.1884 6.5939 13.5232C5.37701 11.7269 4.37155 10.0449 4.05712 7.85647C3.70666 5.41726 5.00519 4.22342 6.95824 3.15825C7.12362 3.06904 7.32788 3.03 7.51367 3.00547Z" fill="currentColor"/>',
  },
  'pop-out/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M21 13V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V5C3 4.46957 3.21071 3.96086 3.58579 3.58579C3.96086 3.21071 4.46957 3 5 3H11M21 3L12 12M21 9V3H15" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/>',
  },
  'preview/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M21 17V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V17M21 7V5C21 4.46957 20.7893 3.96086 20.4142 3.58579C20.0391 3.21071 19.5304 3 19 3H5C4.46957 3 3.96086 3.21071 3.58579 3.58579C3.21071 3.96086 3 4.46957 3 5V7M5 12C5 12 7.545 7 12 7C16.454 7 19 12 19 12C19 12 16.454 17 12 17C7.545 17 5 12 5 12ZM12 13C12.2652 13 12.5196 12.8946 12.7071 12.7071C12.8946 12.5196 13 12.2652 13 12C13 11.7348 12.8946 11.4804 12.7071 11.2929C12.5196 11.1054 12.2652 11 12 11C11.7348 11 11.4804 11.1054 11.2929 11.2929C11.1054 11.4804 11 11.7348 11 12C11 12.2652 11.1054 12.5196 11.2929 12.7071C11.4804 12.8946 11.7348 13 12 13Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'qr/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M21 16H18C17.4696 16 16.9609 16.2107 16.5858 16.5858C16.2107 16.9609 16 17.4696 16 18V21M21 21V21.01M12 7V10C12 10.5304 11.7893 11.0391 11.4142 11.4142C11.0391 11.7893 10.5304 12 10 12H7M3 12H3.01M12 3H12.01M12 16V16.01M16 12H17M21 12V12.01M12 21V20M4 3H7C7.55228 3 8 3.44772 8 4V7C8 7.55228 7.55228 8 7 8H4C3.44772 8 3 7.55228 3 7V4C3 3.44772 3.44772 3 4 3ZM17 3H20C20.5523 3 21 3.44772 21 4V7C21 7.55228 20.5523 8 20 8H17C16.4477 8 16 7.55228 16 7V4C16 3.44772 16.4477 3 17 3ZM4 16H7C7.55228 16 8 16.4477 8 17V20C8 20.5523 7.55228 21 7 21H4C3.44772 21 3 20.5523 3 20V17C3 16.4477 3.44772 16 4 16Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'search/outline/20': {
    viewBox: '0 0 20 20',
    body: '<path d="M15.8333 9.16667C15.8333 12.8486 12.8486 15.8333 9.16667 15.8333C5.48477 15.8333 2.5 12.8486 2.5 9.16667C2.5 5.48477 5.48477 2.5 9.16667 2.5C12.8486 2.5 15.8333 5.48477 15.8333 9.16667Z" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/><path d="M17.5 17.5L13.875 13.875" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/>',
  },
  'search/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M11.6667 18.3333C15.3486 18.3333 18.3333 15.3486 18.3333 11.6667C18.3333 7.98477 15.3486 5 11.6667 5C7.98477 5 5 7.98477 5 11.6667C5 15.3486 7.98477 18.3333 11.6667 18.3333Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 20L16.375 16.375" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'settings/filled/24': {
    viewBox: '0 0 24 24',
    body: '<g clip-path="url(#settings-filled-24-clip0_740_1356)"><path d="M15.2197 4.17871C15.2199 4.35407 15.2667 4.52689 15.3545 4.67871C15.4204 4.79256 15.5076 4.89215 15.6113 4.97168L15.7227 5.0459L16.1494 5.29395C16.3014 5.38171 16.4749 5.42773 16.6504 5.42773C16.8258 5.42767 16.9985 5.38165 17.1504 5.29395L17.1797 5.27734L17.3291 5.19727C18.0115 4.81347 18.817 4.71164 19.5742 4.91406C20.3419 5.11935 20.9972 5.62093 21.3955 6.30859L21.6152 6.68945L21.6162 6.69043C22.0132 7.37867 22.1211 8.19629 21.916 8.96387C21.712 9.72683 21.2143 10.3773 20.5332 10.7764L20.5342 10.7773L20.3848 10.8672C20.38 10.8701 20.3749 10.8732 20.3701 10.876C20.2175 10.9641 20.0907 11.0914 20.0029 11.2441C19.9152 11.3968 19.8694 11.57 19.8701 11.7461V12.2539C19.8694 12.43 19.9152 12.6032 20.0029 12.7559C20.089 12.9056 20.2127 13.0303 20.3613 13.1182L20.4902 13.1875C20.5005 13.193 20.5114 13.1992 20.5215 13.2051C21.2089 13.6034 21.7107 14.2579 21.916 15.0254C22.1204 15.7898 22.013 16.6035 21.6201 17.29L21.6211 17.291L21.4014 17.6816L21.3955 17.6914C20.9972 18.3791 20.3419 18.8806 19.5742 19.0859C18.8169 19.2884 18.0116 19.1848 17.3291 18.8008V18.8027L17.1797 18.7227C17.1699 18.7174 17.16 18.7116 17.1504 18.7061C16.9985 18.6183 16.8258 18.5723 16.6504 18.5723C16.475 18.5723 16.3023 18.6184 16.1504 18.7061L16.1494 18.7051L15.7227 18.9541L15.6113 19.0283C15.5076 19.1079 15.4204 19.2074 15.3545 19.3213C15.2667 19.4731 15.2199 19.6459 15.2197 19.8213V20C15.2197 20.7955 14.9042 21.5585 14.3418 22.1211C13.7792 22.6837 13.0154 23 12.2197 23H11.7803C10.9846 23 10.2208 22.6837 9.6582 22.1211C9.09582 21.5585 8.78027 20.7955 8.78027 20V19.8213L8.77148 19.6904C8.75428 19.5609 8.71134 19.4352 8.64551 19.3213C8.57964 19.2074 8.49238 19.1079 8.38867 19.0283L8.27734 18.9541L7.84961 18.7051C7.69776 18.6176 7.52487 18.5723 7.34961 18.5723C7.17421 18.5723 7.00152 18.6183 6.84961 18.7061C6.84 18.7116 6.8301 18.7174 6.82031 18.7227L6.6709 18.8027L6.66992 18.8008C5.98761 19.1844 5.18284 19.2883 4.42578 19.0859C3.65805 18.8806 3.00282 18.3791 2.60449 17.6914L2.38477 17.3115L2.38379 17.3096C1.98681 16.6213 1.87887 15.8037 2.08398 15.0361C2.28797 14.2733 2.78488 13.6217 3.46582 13.2227L3.62988 13.124C3.78249 13.0359 3.90927 12.9086 3.99707 12.7559C4.08476 12.6032 4.13058 12.43 4.12988 12.2539V11.7461L4.12109 11.6162C4.10342 11.4873 4.05996 11.3622 3.99414 11.249C3.90644 11.0984 3.78086 10.9729 3.62988 10.8857C3.61136 10.875 3.59299 10.8634 3.5752 10.8516L3.42578 10.752C2.766 10.351 2.28384 9.71127 2.08398 8.96387C1.87887 8.19629 1.98681 7.37867 2.38379 6.69043L2.38477 6.68848L2.60449 6.30859C3.00282 5.62093 3.65805 5.11935 4.42578 4.91406C5.18268 4.71171 5.9877 4.81479 6.66992 5.19824L6.6709 5.19727L6.82031 5.27734C6.8301 5.28257 6.84 5.2884 6.84961 5.29395C7.00152 5.38165 7.17421 5.42767 7.34961 5.42773C7.52504 5.42773 7.69766 5.38161 7.84961 5.29395L8.27734 5.0459L8.38867 4.97168C8.49238 4.89215 8.57964 4.79256 8.64551 4.67871C8.73315 4.52709 8.77997 4.3548 8.78027 4.17969V4C8.78027 3.20452 9.09581 2.44148 9.6582 1.87891C10.2208 1.3163 10.9846 1 11.7803 1H12.2197C13.0154 1 13.7792 1.3163 14.3418 1.87891C14.9042 2.44148 15.2197 3.20452 15.2197 4V4.17871ZM15 12C15 13.6569 13.6569 15 12 15C10.3431 15 9 13.6569 9 12C9 10.3431 10.3431 9 12 9C13.6569 9 15 10.3431 15 12Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/></g><defs><clipPath id="settings-filled-24-clip0_740_1356"><path d="M0 12C0 5.37258 5.37258 0 12 0C18.6274 0 24 5.37258 24 12C24 18.6274 18.6274 24 12 24C5.37258 24 0 18.6274 0 12Z" fill="currentColor"/></clipPath></defs>',
  },
  'settings/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M12.22 2H11.78C11.2496 2 10.7409 2.21071 10.3658 2.58579C9.99072 2.96086 9.78 3.46957 9.78 4V4.18C9.77964 4.53073 9.68706 4.87519 9.51154 5.17884C9.33602 5.48248 9.08374 5.73464 8.78 5.91L8.35 6.16C8.04596 6.33554 7.70108 6.42795 7.35 6.42795C6.99893 6.42795 6.65404 6.33554 6.35 6.16L6.2 6.08C5.74107 5.81526 5.19584 5.74344 4.684 5.88031C4.17217 6.01717 3.73555 6.35154 3.47 6.81L3.25 7.19C2.98526 7.64893 2.91345 8.19416 3.05031 8.706C3.18717 9.21783 3.52154 9.65445 3.98 9.92L4.13 10.02C4.43228 10.1945 4.68362 10.4451 4.85905 10.7468C5.03448 11.0486 5.1279 11.391 5.13 11.74V12.25C5.1314 12.6024 5.03965 12.949 4.86405 13.2545C4.68844 13.5601 4.43521 13.8138 4.13 13.99L3.98 14.08C3.52154 14.3456 3.18717 14.7822 3.05031 15.294C2.91345 15.8058 2.98526 16.3511 3.25 16.81L3.47 17.19C3.73555 17.6485 4.17217 17.9828 4.684 18.1197C5.19584 18.2566 5.74107 18.1847 6.2 17.92L6.35 17.84C6.65404 17.6645 6.99893 17.5721 7.35 17.5721C7.70108 17.5721 8.04596 17.6645 8.35 17.84L8.78 18.09C9.08374 18.2654 9.33602 18.5175 9.51154 18.8212C9.68706 19.1248 9.77964 19.4693 9.78 19.82V20C9.78 20.5304 9.99072 21.0391 10.3658 21.4142C10.7409 21.7893 11.2496 22 11.78 22H12.22C12.7504 22 13.2591 21.7893 13.6342 21.4142C14.0093 21.0391 14.22 20.5304 14.22 20V19.82C14.2204 19.4693 14.3129 19.1248 14.4885 18.8212C14.664 18.5175 14.9163 18.2654 15.22 18.09L15.65 17.84C15.954 17.6645 16.2989 17.5721 16.65 17.5721C17.0011 17.5721 17.346 17.6645 17.65 17.84L17.8 17.92C18.2589 18.1847 18.8042 18.2566 19.316 18.1197C19.8278 17.9828 20.2645 17.6485 20.53 17.19L20.75 16.8C21.0147 16.3411 21.0866 15.7958 20.9497 15.284C20.8128 14.7722 20.4785 14.3356 20.02 14.07L19.87 13.99C19.5648 13.8138 19.3116 13.5601 19.136 13.2545C18.9604 12.949 18.8686 12.6024 18.87 12.25V11.75C18.8686 11.3976 18.9604 11.051 19.136 10.7455C19.3116 10.4399 19.5648 10.1862 19.87 10.01L20.02 9.92C20.4785 9.65445 20.8128 9.21783 20.9497 8.706C21.0866 8.19416 21.0147 7.64893 20.75 7.19L20.53 6.81C20.2645 6.35154 19.8278 6.01717 19.316 5.88031C18.8042 5.74344 18.2589 5.81526 17.8 6.08L17.65 6.16C17.346 6.33554 17.0011 6.42795 16.65 6.42795C16.2989 6.42795 15.954 6.33554 15.65 6.16L15.22 5.91C14.9163 5.73464 14.664 5.48248 14.4885 5.17884C14.3129 4.87519 14.2204 4.53073 14.22 4.18V4C14.22 3.46957 14.0093 2.96086 13.6342 2.58579C13.2591 2.21071 12.7504 2 12.22 2Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 15C13.6569 15 15 13.6569 15 12C15 10.3431 13.6569 9 12 9C10.3431 9 9 10.3431 9 12C9 13.6569 10.3431 15 12 15Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'ticket-alert/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M13 5V7M13 17V19M13 11V13M2 9C2.79565 9 3.55871 9.31607 4.12132 9.87868C4.68393 10.4413 5 11.2044 5 12C5 12.7956 4.68393 13.5587 4.12132 14.1213C3.55871 14.6839 2.79565 15 2 15V17C2 17.5304 2.21071 18.0391 2.58579 18.4142C2.96086 18.7893 3.46957 19 4 19H20C20.5304 19 21.0391 18.7893 21.4142 18.4142C21.7893 18.0391 22 17.5304 22 17V15C21.2044 15 20.4413 14.6839 19.8787 14.1213C19.3161 13.5587 19 12.7956 19 12C19 11.2044 19.3161 10.4413 19.8787 9.87868C20.4413 9.31607 21.2044 9 22 9V7C22 6.46957 21.7893 5.96086 21.4142 5.58579C21.0391 5.21071 20.5304 5 20 5H4C3.46957 5 2.96086 5.21071 2.58579 5.58579C2.21071 5.96086 2 6.46957 2 7V9Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><rect x="20" y="-4" width="8" height="8" rx="4" fill="#E84230"/>',
    overflow: true,
    multicolor: true,
  },
  'ticket/filled/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M20 4C20.7957 4 21.5585 4.3163 22.1211 4.87891C22.6837 5.44151 23 6.20435 23 7V9C23 9.55228 22.5523 10 22 10C21.4696 10 20.961 10.2109 20.5859 10.5859C20.2109 10.961 20 11.4696 20 12C20 12.5304 20.2109 13.039 20.5859 13.4141C20.961 13.7891 21.4696 14 22 14C22.5523 14 23 14.4477 23 15V17C23 17.7956 22.6837 18.5585 22.1211 19.1211C21.5585 19.6837 20.7957 20 20 20H4C3.20435 20 2.44151 19.6837 1.87891 19.1211C1.3163 18.5585 1 17.7956 1 17V15C1 14.4477 1.44772 14 2 14C2.53043 14 3.03899 13.7891 3.41406 13.4141C3.78913 13.039 4 12.5304 4 12C4 11.4696 3.78914 10.961 3.41406 10.5859C3.03899 10.2109 2.53043 10 2 10C1.44772 10 1 9.55228 1 9V7C1 6.20435 1.3163 5.44152 1.87891 4.87891C2.44152 4.3163 3.20435 4 4 4H20ZM13 16C12.4477 16 12 16.4477 12 17V18C12 18.5523 12.4477 19 13 19C13.5523 19 14 18.5523 14 18V17C14 16.4477 13.5523 16 13 16ZM13 10C12.4477 10 12 10.4477 12 11V13C12 13.5523 12.4477 14 13 14C13.5523 14 14 13.5523 14 13V11C14 10.4477 13.5523 10 13 10ZM13 5C12.4477 5 12 5.44772 12 6V7C12 7.55228 12.4477 8 13 8C13.5523 8 14 7.55228 14 7V6C14 5.44772 13.5523 5 13 5Z" fill="currentColor"/>',
  },
  'ticket/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M13 5V7M13 17V19M13 11V13M2 9C2.79565 9 3.55871 9.31607 4.12132 9.87868C4.68393 10.4413 5 11.2044 5 12C5 12.7956 4.68393 13.5587 4.12132 14.1213C3.55871 14.6839 2.79565 15 2 15V17C2 17.5304 2.21071 18.0391 2.58579 18.4142C2.96086 18.7893 3.46957 19 4 19H20C20.5304 19 21.0391 18.7893 21.4142 18.4142C21.7893 18.0391 22 17.5304 22 17V15C21.2044 15 20.4413 14.6839 19.8787 14.1213C19.3161 13.5587 19 12.7956 19 12C19 11.2044 19.3161 10.4413 19.8787 9.87868C20.4413 9.31607 21.2044 9 22 9V7C22 6.46957 21.7893 5.96086 21.4142 5.58579C21.0391 5.21071 20.5304 5 20 5H4C3.46957 5 2.96086 5.21071 2.58579 5.58579C2.21071 5.96086 2 6.46957 2 7V9Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  'trash/filled/24': {
    viewBox: '0 0 24 24',
    body: '<g transform="scale(0.6666667)"><path d="M4.5 9H31.5" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/><path d="M28.5 9L27 30C27 30.7956 26.6839 31.5587 26.1213 32.1213C25.5587 32.6839 24.7956 33 24 33H12C11.2044 33 10.4413 32.6839 9.87868 32.1213C9.31607 31.5587 9 30.7956 9 30L7.5 9" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/><path d="M12 9V6C12 5.20435 12.3161 4.44129 12.8787 3.87868C13.4413 3.31607 14.2044 3 15 3H21C21.7956 3 22.5587 3.31607 23.1213 3.87868C23.6839 4.44129 24 5.20435 24 6V9" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/></g>',
  },
  'up-down/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M15.5775 15.2441C15.903 14.9186 16.4305 14.9186 16.7559 15.2441C17.0814 15.5695 17.0814 16.097 16.7559 16.4225L12.5892 20.5892C12.2638 20.9147 11.7363 20.9147 11.4108 20.5892L7.24408 16.4225C6.91864 16.097 6.91864 15.5695 7.24408 15.2441C7.56952 14.9186 8.09704 14.9186 8.42249 15.2441L12 18.8216L15.5775 15.2441Z" fill="currentColor"/><path d="M12.5892 3.24395C12.2841 2.93885 11.8016 2.92002 11.4743 3.18698L11.4108 3.24395L7.24408 7.41068C6.91864 7.73612 6.91864 8.26364 7.24408 8.58908C7.56952 8.91453 8.09704 8.91453 8.42249 8.58908L12 5.01155L15.5775 8.58908C15.903 8.91453 16.4305 8.91453 16.7559 8.58908C17.0814 8.26364 17.0814 7.73612 16.7559 7.41068L12.5892 3.24395Z" fill="currentColor"/>',
  },
  'up/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M19 12L12 5L5 12M12 5L12 19" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/>',
  },
  'update/filled/24': {
    viewBox: '0 0 24 24',
    body: '<g clip-path="url(#update-filled-24-clip0_1133_49)"><path d="M11 22V20C11 19.4477 11.4477 19 12 19C12.5523 19 13 19.4477 13 20V22C13 22.5523 12.5523 23 12 23C11.4477 23 11 22.5523 11 22ZM5.63281 16.9531C6.02332 16.5626 6.65635 16.5626 7.04688 16.9531C7.4374 17.3436 7.4374 17.9767 7.04688 18.3672L5.6377 19.7773C5.24717 20.1679 4.61318 20.1679 4.22266 19.7773C3.83232 19.387 3.83259 18.7538 4.22266 18.3633L5.63281 16.9531ZM16.9531 16.9531C17.3436 16.5626 17.9767 16.5626 18.3672 16.9531L19.7773 18.3633C20.1676 18.7538 20.1678 19.3869 19.7773 19.7773C19.3869 20.1677 18.7538 20.1675 18.3633 19.7773L16.9531 18.3672C16.5626 17.9767 16.5627 17.3437 16.9531 16.9531ZM4 11C4.55228 11 5 11.4477 5 12C5 12.5523 4.55228 13 4 13H2C1.44772 13 1 12.5523 1 12C1 11.4477 1.44772 11 2 11H4ZM22 11C22.5523 11 23 11.4477 23 12C23 12.5523 22.5523 13 22 13H20C19.4477 13 19 12.5523 19 12C19 11.4477 19.4477 11 20 11H22ZM4.22266 4.22266C4.61318 3.83213 5.24717 3.83213 5.6377 4.22266L7.04688 5.63281C7.4374 6.02334 7.4374 6.65635 7.04688 7.04688C6.65634 7.43728 6.0233 7.43736 5.63281 7.04688L4.22266 5.63672C3.83254 5.24621 3.83238 4.61307 4.22266 4.22266ZM18.3633 4.22266C18.7538 3.83235 19.3869 3.83224 19.7773 4.22266C20.1678 4.61311 20.1677 5.24618 19.7773 5.63672L18.3672 7.04688C17.9767 7.4374 17.3436 7.4374 16.9531 7.04688C16.5626 6.65635 16.5626 6.02332 16.9531 5.63281L18.3633 4.22266ZM11 4V2C11 1.44772 11.4477 1 12 1C12.5523 1 13 1.44772 13 2V4C13 4.55228 12.5523 5 12 5C11.4477 5 11 4.55228 11 4ZM17 12C17 14.7614 14.7614 17 12 17C9.23858 17 7 14.7614 7 12C7 9.23858 9.23858 7 12 7C14.7614 7 17 9.23858 17 12Z" fill="currentColor"/></g><defs><clipPath id="update-filled-24-clip0_1133_49"><rect width="24" height="24" fill="currentColor"/></clipPath></defs>',
  },
  'update/outline/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M12 2V4M12 20V22M4.93018 4.92993L6.34018 6.33993M17.6602 17.6599L19.0702 19.0699M2 12H4M20 12H22M6.34018 17.6599L4.93018 19.0699M19.0702 4.92993L17.6602 6.33993M16 12C16 14.2091 14.2091 16 12 16C9.79086 16 8 14.2091 8 12C8 9.79086 9.79086 8 12 8C14.2091 8 16 9.79086 16 12Z" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/>',
  },
  'youtube/filled/24': {
    viewBox: '0 0 24 24',
    body: '<path d="M2.52393 17.0664C1.82536 13.7697 1.82536 10.3631 2.52393 7.06641C2.61572 6.73162 2.79307 6.42648 3.03854 6.18101C3.28401 5.93554 3.58914 5.75819 3.92393 5.66641C9.28738 4.77786 14.7605 4.77786 20.1239 5.66641C20.4587 5.75819 20.7639 5.93554 21.0093 6.18101C21.2548 6.42648 21.4321 6.73162 21.5239 7.06641C22.2225 10.3631 22.2225 13.7697 21.5239 17.0664C21.4321 17.4012 21.2548 17.7063 21.0093 17.9518C20.7639 18.1973 20.4587 18.3746 20.1239 18.4664C14.7605 19.3551 9.28737 19.3551 3.92393 18.4664C3.58914 18.3746 3.28401 18.1973 3.03854 17.9518C2.79307 17.7063 2.61572 17.4012 2.52393 17.0664Z" fill="#FF0000"/><path d="M10.0239 15.0664L15.0239 12.0664L10.0239 9.06641V15.0664Z" fill="white"/>',
    multicolor: true,
  },
};

export const iconList = [
  { name: 'add-concert', variant: 'filled', size: 24 },
  { name: 'add-concert', variant: 'outline', size: 24 },
  { name: 'add-host', variant: 'filled', size: 24 },
  { name: 'add-host', variant: 'outline', size: 24 },
  { name: 'add', variant: 'outline', size: 12 },
  { name: 'add', variant: 'outline', size: 24 },
  { name: 'archiving', variant: 'filled', size: 24 },
  { name: 'archiving', variant: 'outline', size: 24 },
  { name: 'backward', variant: 'outline', size: 24 },
  { name: 'blank', variant: 'outline', size: 24 },
  { name: 'calendar', variant: 'outline', size: 16 },
  { name: 'calendar', variant: 'outline', size: 24 },
  { name: 'camera-disable', variant: 'outline', size: 24 },
  { name: 'camera', variant: 'outline', size: 24 },
  { name: 'chat', variant: 'outline', size: 24 },
  { name: 'check', variant: 'outline', size: 12 },
  { name: 'check', variant: 'outline', size: 20 },
  { name: 'check', variant: 'outline', size: 24 },
  { name: 'chevron-down', variant: 'outline', size: 12 },
  { name: 'chevron-down', variant: 'outline', size: 24 },
  { name: 'chevron-left', variant: 'outline', size: 12 },
  { name: 'chevron-left', variant: 'outline', size: 16 },
  { name: 'chevron-left', variant: 'outline', size: 20 },
  { name: 'chevron-left', variant: 'outline', size: 24 },
  { name: 'chevron-right', variant: 'outline', size: 12 },
  { name: 'chevron-right', variant: 'outline', size: 16 },
  { name: 'chevron-right', variant: 'outline', size: 20 },
  { name: 'chevron-right', variant: 'outline', size: 24 },
  { name: 'chevron-up', variant: 'outline', size: 12 },
  { name: 'chevron-up', variant: 'outline', size: 24 },
  { name: 'circle-check', variant: 'filled', size: 24 },
  { name: 'circle-check', variant: 'outline', size: 24 },
  { name: 'circle-check-v2', variant: 'filled', size: 24 },
  { name: 'circle-reject', variant: 'filled', size: 24 },
  { name: 'circle-reject', variant: 'outline', size: 24 },
  { name: 'circle-reject-v2', variant: 'filled', size: 24 },
  { name: 'circle-request', variant: 'filled', size: 24 },
  { name: 'circle-request', variant: 'outline', size: 24 },
  { name: 'circle-request-v2', variant: 'filled', size: 24 },
  { name: 'clock', variant: 'filled', size: 24 },
  { name: 'clock', variant: 'outline', size: 16 },
  { name: 'clock', variant: 'outline', size: 24 },
  { name: 'close', variant: 'outline', size: 12 },
  { name: 'close', variant: 'outline', size: 24 },
  { name: 'dashboard', variant: 'filled', size: 24 },
  { name: 'dashboard', variant: 'outline', size: 24 },
  { name: 'detail', variant: 'outline', size: 24 },
  { name: 'diagonal', variant: 'outline', size: 24 },
  { name: 'edit-2', variant: 'filled', size: 24 },
  { name: 'edit', variant: 'outline', size: 24 },
  { name: 'etc', variant: 'filled', size: 24 },
  { name: 'expand', variant: 'outline', size: 24 },
  { name: 'favorite', variant: 'filled', size: 24 },
  { name: 'favorite', variant: 'outline', size: 24 },
  { name: 'forward', variant: 'outline', size: 24 },
  { name: 'gift-cancel', variant: 'filled', size: 24 },
  { name: 'gift-cancel', variant: 'outline', size: 24 },
  { name: 'gift-done', variant: 'filled', size: 24 },
  { name: 'gift', variant: 'filled', size: 24 },
  { name: 'gift', variant: 'outline', size: 24 },
  { name: 'gift-return', variant: 'filled', size: 24 },
  { name: 'gift-return', variant: 'outline', size: 24 },
  { name: 'gift-waiting', variant: 'filled', size: 24 },
  { name: 'github', variant: 'filled', size: 24 },
  { name: 'home', variant: 'filled', size: 24 },
  { name: 'home', variant: 'outline', size: 24 },
  { name: 'image-add', variant: 'outline', size: 24 },
  { name: 'image', variant: 'filled', size: 24 },
  { name: 'important', variant: 'outline', size: 24 },
  { name: 'info', variant: 'outline', size: 24 },
  { name: 'information', variant: 'outline', size: 16 },
  { name: 'instagram', variant: 'gray', size: 24 },
  { name: 'instagram', variant: 'outline', size: 24 },
  { name: 'lightbulb', variant: 'outline', size: 24 },
  { name: 'link', variant: 'outline', size: 24 },
  { name: 'list', variant: 'filled', size: 24 },
  { name: 'location', variant: 'outline', size: 24 },
  { name: 'lock', variant: 'filled', size: 24 },
  { name: 'log-out', variant: 'outline', size: 24 },
  { name: 'mail', variant: 'filled', size: 24 },
  { name: 'menu', variant: 'outline', size: 24 },
  { name: 'minus', variant: 'outline', size: 12 },
  { name: 'more', variant: 'outline', size: 12 },
  { name: 'more', variant: 'outline', size: 16 },
  { name: 'more', variant: 'outline', size: 20 },
  { name: 'more', variant: 'outline', size: 24 },
  { name: 'music', variant: 'outline', size: 24 },
  { name: 'notification-on', variant: 'outline', size: 24 },
  { name: 'notification', variant: 'outline', size: 24 },
  { name: 'open-chat', variant: 'filled', size: 24 },
  { name: 'order-detail', variant: 'filled', size: 24 },
  { name: 'order-detail', variant: 'outline', size: 24 },
  { name: 'panel-open', variant: 'outline', size: 24 },
  { name: 'people', variant: 'outline', size: 24 },
  { name: 'phone', variant: 'filled', size: 24 },
  { name: 'pop-out', variant: 'outline', size: 24 },
  { name: 'preview', variant: 'outline', size: 24 },
  { name: 'qr', variant: 'outline', size: 24 },
  { name: 'search', variant: 'outline', size: 20 },
  { name: 'search', variant: 'outline', size: 24 },
  { name: 'settings', variant: 'filled', size: 24 },
  { name: 'settings', variant: 'outline', size: 24 },
  { name: 'ticket-alert', variant: 'outline', size: 24 },
  { name: 'ticket', variant: 'filled', size: 24 },
  { name: 'ticket', variant: 'outline', size: 24 },
  { name: 'trash', variant: 'filled', size: 24 },
  { name: 'up-down', variant: 'outline', size: 24 },
  { name: 'up', variant: 'outline', size: 24 },
  { name: 'update', variant: 'filled', size: 24 },
  { name: 'update', variant: 'outline', size: 24 },
  { name: 'youtube', variant: 'filled', size: 24 },
] as const satisfies readonly IconSpec[];
