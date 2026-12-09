import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { PAGE_TRANSLATIONS, type PageTranslations } from './i18nPages';

export type LanguageCode = 'vi' | 'en' | 'es' | 'cn' | 'jp' | 'kr';

export interface LanguageOption {
  id: LanguageCode;
  shortCode: 'VI' | 'EN' | 'ES' | 'CN' | 'JP' | 'KR';
  htmlLang: string;
  label: string;
  nativeName: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { id: 'vi', shortCode: 'VI', htmlLang: 'vi', label: 'Tiếng Việt', nativeName: 'Tiếng Việt' },
  { id: 'en', shortCode: 'EN', htmlLang: 'en', label: 'English', nativeName: 'English' },
  { id: 'es', shortCode: 'ES', htmlLang: 'es', label: 'Español', nativeName: 'Español' },
  { id: 'cn', shortCode: 'CN', htmlLang: 'zh-CN', label: '中文', nativeName: '中文 (简体)' },
  { id: 'jp', shortCode: 'JP', htmlLang: 'ja', label: '日本語', nativeName: '日本語' },
  { id: 'kr', shortCode: 'KR', htmlLang: 'ko', label: '한국어', nativeName: '한국어' },
];

const LANGUAGE_STORAGE_KEY = 'andrenna_language_v1';

export interface AppTranslations {
  nav: {
    discover: string;
    assistant: string;
    intents: string;
    community: string;
    messages: string;
    searchPlaceholder: string;
    clearSearch: string;
    closeSearch: string;
    openSearch: string;
    recentActivity: string;
    noRecentActivity: string;
    chatCountSuffix: string;
    signalCountSuffix: string;
    openUserMenu: string;
    profile: string;
    settings: string;
    switchAccount: string;
    guide: string;
    legal: string;
    themeMode: string;
    language: string;
    logout: string;
    sessionsUnit: string;
  };
  theme: {
    light: string;
    dark: string;
    system: string;
    tooltipPrefix: string;
  };
  language: {
    ariaLabel: string;
    dropdownTitle: string;
  };
  accountSwitcher: {
    title: string;
    subtitle: string;
    currentAccount: string;
    activeBadge: string;
    otherAccounts: string;
    noOtherAccounts: string;
    switchBtn: string;
    switchingBtn: string;
    removeBtn: string;
    signInAnotherBtn: string;
    createNewBtn: string;
    quickSignInTitle: string;
    emailPlaceholder: string;
    passwordPlaceholder: string;
    signInSubmit: string;
    backBtn: string;
    closeBtn: string;
    invalidCredentials: string;
    clerkNote: string;
  };
  assistant: {
    modeDropdownTitle: string;
    modeButtonMobile: string;
    modes: {
      companion: { label: string; shortLabel: string; description: string };
      deep_reasoning: { label: string; shortLabel: string; description: string; badge: string };
      intent_iseo: { label: string; shortLabel: string; description: string };
    };
    deepReasoningBtn: string;
    findMatchesBtn: string;
    homePlaceholder: string;
    chatPlaceholder: string;
    sendAria: string;
    newIntentBtn: string;
    historyBtn: string;
    signals12hBtn: string;
    smallGroupBtn: string;
    slowLetterBtn: string;
    savedSpaceBtn: string;
    incognitoBanner: string;
    incognitoChip: string;
    turnOff: string;
    thinkingBoxTitle: string;
    intentRecorded: string;
    quickFollowUpsTitle: string;
    matchingPeopleTitle: string;
    matchingBadgeSuffix: string;
    matchScoreSuffix: string;
    lifeSuggestionsTitle: string;
    spaceSuggestionsTitle: string;
    difySuggestionsSuffix: string;
    connectBtn: string;
    listeningStatus: string;
    noMatchesMsg: string;
    postSignalBtn: string;
    privateHistoryTitle: string;
    privateHistorySubtitle: string;
    newChatBtn: string;
    incognitoToggleTitle: string;
    incognitoToggleDesc: string;
    recentSavedPrefix: string;
    sessionsCountLabel: string;
    noHistoryMsg: string;
    messagesUnit: string;
    save: string;
    cancel: string;
    stepALabel: string;
    stepBLabel: string;
    connectWithPrefix: string;
    topicPrefix: string;
    stepAQuestion: string;
    skipStepBtn: string;
    continueGreetingsBtn: string;
    recordedNotesPrefix: string;
    stepBIntro: string;
    loadingDrafts: string;
    useTemplateBtn: string;
    sendingBtn: string;
    editAndSendBtn: string;
    ownGreetingLabel: string;
    ownGreetingPlaceholder: string;
    closeEditBtn: string;
    sendThisGreetingBtn: string;
    backToStepABtn: string;
    writeOwnBtn: string;
    starterPrompts: string[];
  };
  settings: {
    title: string;
    subtitle: string;
    viewProfile: string;
    savedToast: string;
    tabs: {
      account: { label: string; description: string };
      appearance: { label: string; description: string };
      privacy: { label: string; description: string };
      legal: { label: string; description: string };
    };
    accountSectionTitle: string;
    accountSectionDesc: string;
    saveAccountBtn: string;
    savingBtn: string;
    switchAccountTitle: string;
    switchAccountDesc: string;
    switchAccountBtn: string;
    languageTitle: string;
    languageDesc: string;
    appearanceTitle: string;
    appearanceDesc: string;
    themeTitle: string;
    themeDesc: string;
  };
  auth: {
    backToWorkspace: string;
    backToLanding: string;
  };
}

const VI_TRANSLATIONS: AppTranslations = {
  nav: {
    discover: 'Signals',
    assistant: 'AI Assistant',
    intents: 'Kết nối Intent',
    community: 'Cộng đồng & Role-play',
    messages: 'Tin nhắn',
    searchPlaceholder: 'Tìm Signals, Intent, mọi người...',
    clearSearch: 'Xóa tìm kiếm',
    closeSearch: 'Đóng tìm kiếm',
    openSearch: 'Tìm kiếm',
    recentActivity: 'Hoạt động gần đây',
    noRecentActivity: 'Chưa có cuộc trò chuyện hay Signal mới nào lúc này.',
    chatCountSuffix: 'đoạn chat',
    signalCountSuffix: 'Signal',
    openUserMenu: 'Mở User Menu',
    profile: 'Profile · Trang cá nhân',
    settings: 'Settings · Cài đặt',
    switchAccount: 'Chuyển đổi tài khoản',
    guide: 'Hướng dẫn sử dụng',
    legal: 'Pháp lý & Quyền riêng tư',
    themeMode: 'Chế độ giao diện',
    language: 'Ngôn ngữ hiển thị',
    logout: 'Log Out · Đăng xuất',
    sessionsUnit: 'phiên',
  },
  theme: {
    light: 'Sáng',
    dark: 'Tối',
    system: 'Hệ thống',
    tooltipPrefix: 'Giao diện',
  },
  language: {
    ariaLabel: 'Chọn ngôn ngữ',
    dropdownTitle: 'Ngôn ngữ hiển thị',
  },
  accountSwitcher: {
    title: 'Chuyển đổi tài khoản',
    subtitle: 'Chuyển nhanh giữa các tài khoản đã lưu trên thiết bị hoặc thêm tài khoản mới.',
    currentAccount: 'Tài khoản đang sử dụng',
    activeBadge: 'Đang dùng',
    otherAccounts: 'Các tài khoản khác',
    noOtherAccounts: 'Chưa có tài khoản khác được lưu trên trình duyệt này.',
    switchBtn: 'Chuyển sang',
    switchingBtn: 'Đang chuyển...',
    removeBtn: 'Gỡ khỏi danh sách',
    signInAnotherBtn: 'Đăng nhập tài khoản khác',
    createNewBtn: 'Tạo tài khoản mới',
    quickSignInTitle: 'Đăng nhập tài khoản đã có',
    emailPlaceholder: 'Email tài khoản',
    passwordPlaceholder: 'Mật khẩu',
    signInSubmit: 'Đăng nhập & Chuyển',
    backBtn: 'Quay lại',
    closeBtn: 'Đóng',
    invalidCredentials: 'Email hoặc mật khẩu chưa đúng.',
    clerkNote: 'Bạn có thể chuyển giữa các phiên đã đăng nhập hoặc thêm phiên tài khoản mới.',
  },
  assistant: {
    modeDropdownTitle: 'Chế độ trí tuệ Andrenna',
    modeButtonMobile: 'Chế độ',
    modes: {
      companion: {
        label: 'Andrenna Đồng Hành',
        shortLabel: 'Đồng Hành',
        description: 'Mặc định · Lắng nghe nhẹ nhàng, thấu cảm & kết nối đời sống',
      },
      deep_reasoning: {
        label: 'Andrenna Suy Luận Sâu',
        shortLabel: 'Suy Luận Sâu',
        description: 'Phân tích đa chiều tâm lý, hoàn cảnh & ý định phức tạp',
        badge: 'Suy luận',
      },
      intent_iseo: {
        label: 'Andrenna Intent & ISEO',
        shortLabel: 'Intent & ISEO',
        description: 'Tìm kiếm theo ý định & tối ưu hồ sơ ISEO cho cá nhân, nhà sáng tạo, thương hiệu',
      },
    },
    deepReasoningBtn: 'Suy luận sâu',
    findMatchesBtn: 'Tìm người cùng ý định',
    homePlaceholder: 'Nhập ý định, tâm trạng, hoặc kiểu kết nối bạn đang tìm...',
    chatPlaceholder: 'Nhắn tiếp với ANDRENNA AI...',
    sendAria: 'Gửi ý định cho AI Assistant',
    newIntentBtn: 'Ý định mới',
    historyBtn: 'Lịch sử',
    signals12hBtn: 'Signals 12h',
    smallGroupBtn: 'Phòng nhóm nhỏ',
    slowLetterBtn: 'Thư chậm',
    savedSpaceBtn: 'Lưu không gian',
    incognitoBanner: 'Chế độ trò chuyện ẩn danh · Không lưu lịch sử, tự xóa khi đóng trang',
    incognitoChip: 'Chế độ ẩn danh · Không lưu lịch sử',
    turnOff: 'Tắt',
    thinkingBoxTitle: 'Quá trình suy luận của AI',
    intentRecorded: 'Intent ghi nhận',
    quickFollowUpsTitle: 'Gợi ý tiếp nối nhanh',
    matchingPeopleTitle: 'Những người có cùng ý định với bạn',
    matchingBadgeSuffix: 'gợi ý phù hợp nhất',
    matchScoreSuffix: '% đồng điệu',
    lifeSuggestionsTitle: 'Gợi ý kết nối theo nhu cầu cuộc sống cá nhân',
    spaceSuggestionsTitle: 'Các nhóm ý định / không gian đồng điệu khác',
    difySuggestionsSuffix: 'gợi ý',
    connectBtn: 'Kết nối',
    listeningStatus: 'Đang lắng nghe và tìm kết nối phù hợp...',
    noMatchesMsg:
      'Hiện chưa có thành viên nào khác mở Intent trùng nhịp lúc này. Bạn có thể chọn gợi ý kết nối bên dưới hoặc đăng một Signal 12h để người cùng tần số ghé qua.',
    postSignalBtn: 'Đăng Signal 12h',
    privateHistoryTitle: 'Trò chuyện riêng tư',
    privateHistorySubtitle: 'Chỉ lưu trên trình duyệt này, không gửi lên máy chủ công khai.',
    newChatBtn: 'Cuộc trò chuyện mới',
    incognitoToggleTitle: 'Chế độ trò chuyện ẩn danh',
    incognitoToggleDesc: 'Không lưu lịch sử, tự xóa sạch ngay khi đóng trang.',
    recentSavedPrefix: 'Đã lưu gần đây',
    sessionsCountLabel: 'phiên',
    noHistoryMsg:
      'Chưa có cuộc trò chuyện nào được lưu trên trình duyệt này. Khi bạn nhắn ở chế độ bình thường, các phiên sẽ hiện gọn ở đây.',
    messagesUnit: 'tin nhắn',
    save: 'Lưu',
    cancel: 'Hủy',
    stepALabel: 'Bước A · Xác nhận điều kiện & mong muốn',
    stepBLabel: 'Bước B · Chọn hoặc chỉnh lời chào mở đầu',
    connectWithPrefix: 'Kết nối với',
    topicPrefix: 'Chủ đề:',
    stepAQuestion: 'Bạn có yêu cầu, mong muốn hoặc lưu ý cụ thể nào ở đối phương không?',
    skipStepBtn: 'Bỏ qua bước này',
    continueGreetingsBtn: 'Tiếp tục chọn lời chào',
    recordedNotesPrefix: 'Lưu ý đã ghi nhận:',
    stepBIntro:
      'Bạn muốn gửi lời chào theo sắc thái nào? Dưới đây là vài mẫu gợi ý nhẹ nhàng, bạn có thể dùng ngay hoặc chỉnh lại theo ý mình:',
    loadingDrafts: 'AI Assistant đang chuẩn bị 3 lời chào tự nhiên theo điều kiện của bạn...',
    useTemplateBtn: 'Dùng mẫu này',
    sendingBtn: 'Đang gửi...',
    editAndSendBtn: 'Chỉnh sửa rồi gửi',
    ownGreetingLabel: 'Lời chào của riêng bạn',
    ownGreetingPlaceholder: 'Viết lời chào tự nhiên bằng giọng của bạn...',
    closeEditBtn: 'Đóng khung sửa',
    sendThisGreetingBtn: 'Gửi lời chào này',
    backToStepABtn: 'Quay lại Bước A',
    writeOwnBtn: 'Tự viết lời chào khác',
    starterPrompts: [
      'Mình muốn tìm bạn cùng học hoặc làm việc im lặng',
      'Mình đang tìm người collab dự án tối giản, rõ nhịp làm việc',
      'Hôm nay hơi mệt, muốn tâm sự nhẹ nhàng không áp lực',
      'Tìm bạn đi dạo hoặc uống cà phê chậm',
    ],
  },
  settings: {
    title: 'Settings',
    subtitle: 'Cài đặt tài khoản, hiển thị và ranh giới giao tiếp cá nhân của bạn',
    viewProfile: 'Xem trang Profile',
    savedToast: 'Đã lưu cài đặt',
    tabs: {
      account: { label: 'Tài khoản', description: 'Tên, @handle, chuyển tài khoản' },
      appearance: { label: 'Giao diện & Đọc', description: 'Ngôn ngữ, sáng/tối, cỡ chữ' },
      privacy: { label: 'Nhịp & Quyền riêng tư', description: 'Nhịp phản hồi, ghép cặp & nhãn thoải mái' },
      legal: { label: 'Pháp lý & Phiên', description: 'Điều khoản, dữ liệu và đăng xuất' },
    },
    accountSectionTitle: 'Thông tin tài khoản',
    accountSectionDesc:
      'Các thay đổi được lưu trực tiếp vào hồ sơ và đồng bộ cho các lần đăng nhập tiếp theo.',
    saveAccountBtn: 'Lưu thông tin tài khoản',
    savingBtn: 'Đang lưu...',
    switchAccountTitle: 'Chuyển đổi tài khoản',
    switchAccountDesc:
      'Quản lý nhiều tài khoản trên cùng trình duyệt hoặc đăng nhập tài khoản khác.',
    switchAccountBtn: 'Mở trình chuyển tài khoản',
    languageTitle: 'Ngôn ngữ hiển thị & Trợ lý AI',
    languageDesc: 'Chọn ngôn ngữ cho giao diện ANDRENNA và gợi ý phản hồi (EN, VI, ES, CN, JP, KR).',
    appearanceTitle: 'Giao diện & Trải nghiệm đọc',
    appearanceDesc: 'Tùy chỉnh ngôn ngữ, ánh sáng màn hình, cỡ chữ và chuyển động.',
    themeTitle: 'Chế độ Sáng / Tối',
    themeDesc: 'Theo dõi tự động thiết bị hoặc cố định chế độ bạn thích',
  },
  auth: {
    backToWorkspace: 'Quay lại không gian hiện tại',
    backToLanding: 'Trang chủ',
  },
};

const EN_TRANSLATIONS: AppTranslations = {
  nav: {
    discover: 'Signals',
    assistant: 'AI Assistant',
    intents: 'Intent Matches',
    community: 'Community & Role-play',
    messages: 'Messages',
    searchPlaceholder: 'Search Signals, Intents, people...',
    clearSearch: 'Clear search',
    closeSearch: 'Close search',
    openSearch: 'Search',
    recentActivity: 'Recent activity',
    noRecentActivity: 'No active chats or Signals right now.',
    chatCountSuffix: 'chats',
    signalCountSuffix: 'Signals',
    openUserMenu: 'Open User Menu',
    profile: 'Profile',
    settings: 'Settings',
    switchAccount: 'Switch account',
    guide: 'User guide',
    legal: 'Legal & Privacy',
    themeMode: 'Appearance',
    language: 'Language',
    logout: 'Log Out',
    sessionsUnit: 'sessions',
  },
  theme: {
    light: 'Light',
    dark: 'Dark',
    system: 'System',
    tooltipPrefix: 'Theme',
  },
  language: {
    ariaLabel: 'Select language',
    dropdownTitle: 'Display language',
  },
  accountSwitcher: {
    title: 'Switch account',
    subtitle: 'Switch quickly between saved accounts on this device or sign in to another.',
    currentAccount: 'Active account',
    activeBadge: 'Active',
    otherAccounts: 'Other saved accounts',
    noOtherAccounts: 'No other accounts saved on this browser yet.',
    switchBtn: 'Switch',
    switchingBtn: 'Switching...',
    removeBtn: 'Remove',
    signInAnotherBtn: 'Sign in with another account',
    createNewBtn: 'Create new account',
    quickSignInTitle: 'Sign in to an existing account',
    emailPlaceholder: 'Account email',
    passwordPlaceholder: 'Password',
    signInSubmit: 'Sign in & Switch',
    backBtn: 'Back',
    closeBtn: 'Close',
    invalidCredentials: 'Incorrect email or password.',
    clerkNote: 'Switch between signed-in sessions or add another account.',
  },
  assistant: {
    modeDropdownTitle: 'Andrenna Intelligence Mode',
    modeButtonMobile: 'Mode',
    modes: {
      companion: {
        label: 'Andrenna Companion',
        shortLabel: 'Companion',
        description: 'Default · Gentle listening, empathy & everyday life matching',
      },
      deep_reasoning: {
        label: 'Andrenna Deep Reasoning',
        shortLabel: 'Deep Reasoning',
        description: 'Multi-layered emotional, context & complex intent analysis',
        badge: 'Reasoning',
      },
      intent_iseo: {
        label: 'Andrenna Intent & ISEO',
        shortLabel: 'Intent & ISEO',
        description: 'Intent Search Engine & ISEO profile optimization for individuals, creators & brands',
      },
    },
    deepReasoningBtn: 'Deep reasoning',
    findMatchesBtn: 'Find intent matches',
    homePlaceholder: 'Share your intent, mood, or the connection you are looking for...',
    chatPlaceholder: 'Reply to ANDRENNA AI...',
    sendAria: 'Send intent to AI Assistant',
    newIntentBtn: 'New intent',
    historyBtn: 'History',
    signals12hBtn: '12h Signals',
    smallGroupBtn: 'Small rooms',
    slowLetterBtn: 'Slow letters',
    savedSpaceBtn: 'Saved space',
    incognitoBanner: 'Incognito chat · Not saved, cleared automatically when closed',
    incognitoChip: 'Incognito mode · History disabled',
    turnOff: 'Turn off',
    thinkingBoxTitle: 'AI Reasoning Process',
    intentRecorded: 'Detected intent',
    quickFollowUpsTitle: 'Quick follow-ups',
    matchingPeopleTitle: 'People sharing your intent',
    matchingBadgeSuffix: 'best matches',
    matchScoreSuffix: '% match',
    lifeSuggestionsTitle: 'Personal life connection suggestions',
    spaceSuggestionsTitle: 'Other aligned intent groups & spaces',
    difySuggestionsSuffix: 'suggestions',
    connectBtn: 'Connect',
    listeningStatus: 'Listening and finding aligned connections...',
    noMatchesMsg:
      'No other member has an overlapping live Intent right now. Pick a suggestion below or post a 12h Signal so kindred people can reach out.',
    postSignalBtn: 'Post 12h Signal',
    privateHistoryTitle: 'Private conversations',
    privateHistorySubtitle: 'Stored strictly in this browser, never uploaded publicly.',
    newChatBtn: 'New conversation',
    incognitoToggleTitle: 'Incognito chat mode',
    incognitoToggleDesc: 'Do not save history; wiped cleanly when leaving.',
    recentSavedPrefix: 'Saved locally',
    sessionsCountLabel: 'sessions',
    noHistoryMsg: 'No saved conversations yet. Chats in normal mode will appear here.',
    messagesUnit: 'messages',
    save: 'Save',
    cancel: 'Cancel',
    stepALabel: 'Step A · Confirm boundaries & preferences',
    stepBLabel: 'Step B · Choose or customize your greeting',
    connectWithPrefix: 'Connect with',
    topicPrefix: 'Topic:',
    stepAQuestion: 'Do you have any specific preferences, boundaries, or expectations?',
    skipStepBtn: 'Skip this step',
    continueGreetingsBtn: 'Continue to greetings',
    recordedNotesPrefix: 'Noted preferences:',
    stepBIntro:
      'Which tone fits you best? Choose a gentle draft below or edit it in your own voice:',
    loadingDrafts: 'Preparing 3 natural greeting drafts...',
    useTemplateBtn: 'Use this draft',
    sendingBtn: 'Sending...',
    editAndSendBtn: 'Edit & send',
    ownGreetingLabel: 'Your custom greeting',
    ownGreetingPlaceholder: 'Write a natural opening message in your own voice...',
    closeEditBtn: 'Close editor',
    sendThisGreetingBtn: 'Send greeting',
    backToStepABtn: 'Back to Step A',
    writeOwnBtn: 'Write custom greeting',
    starterPrompts: [
      'Looking for a quiet study or coworking partner',
      'Looking for someone to collaborate on a minimal project',
      'Feeling tired today, hoping for a gentle, pressure-free talk',
      'Looking for someone for a slow walk or coffee',
    ],
  },
  settings: {
    title: 'Settings',
    subtitle: 'Manage your account, display language, and personal communication boundaries',
    viewProfile: 'View Profile',
    savedToast: 'Settings saved',
    tabs: {
      account: { label: 'Account', description: 'Name, @handle, account switcher' },
      appearance: { label: 'Appearance & Reading', description: 'Language, theme, font size' },
      privacy: { label: 'Pace & Privacy', description: 'Reply rhythm, matching & comfort tags' },
      legal: { label: 'Legal & Session', description: 'Terms, data & sign out' },
    },
    accountSectionTitle: 'Account information',
    accountSectionDesc: 'Changes are saved to your profile and synced for future sessions.',
    saveAccountBtn: 'Save account info',
    savingBtn: 'Saving...',
    switchAccountTitle: 'Account switching',
    switchAccountDesc: 'Manage multiple accounts on this browser or sign in with another.',
    switchAccountBtn: 'Open account switcher',
    languageTitle: 'Display & Assistant Language',
    languageDesc: 'Choose language for the interface and AI context (EN, VI, ES, CN, JP, KR).',
    appearanceTitle: 'Appearance & Reading',
    appearanceDesc: 'Customize language, light/dark mode, text size, and motion.',
    themeTitle: 'Light / Dark mode',
    themeDesc: 'Follow system preference or lock your preferred look',
  },
  auth: {
    backToWorkspace: 'Back to current workspace',
    backToLanding: 'Home',
  },
};

const ES_TRANSLATIONS: AppTranslations = {
  ...EN_TRANSLATIONS,
  nav: {
    ...EN_TRANSLATIONS.nav,
    intents: 'Conexiones Intent',
    community: 'Comunidad & Role-play',
    messages: 'Mensajes',
    searchPlaceholder: 'Buscar Signals, Intents, personas...',
    recentActivity: 'Actividad reciente',
    profile: 'Perfil',
    settings: 'Ajustes',
    switchAccount: 'Cambiar de cuenta',
    guide: 'Guía de uso',
    legal: 'Legal y Privacidad',
    themeMode: 'Apariencia',
    language: 'Idioma',
    logout: 'Cerrar sesión',
    sessionsUnit: 'sesiones',
  },
  theme: { light: 'Claro', dark: 'Oscuro', system: 'Sistema', tooltipPrefix: 'Tema' },
  language: { ariaLabel: 'Seleccionar idioma', dropdownTitle: 'Idioma de visualización' },
  accountSwitcher: {
    ...EN_TRANSLATIONS.accountSwitcher,
    title: 'Cambiar de cuenta',
    subtitle: 'Cambia rápidamente entre cuentas guardadas o inicia sesión en otra.',
    currentAccount: 'Cuenta actual',
    activeBadge: 'Activa',
    otherAccounts: 'Otras cuentas guardadas',
    noOtherAccounts: 'Aún no hay otras cuentas guardadas en este navegador.',
    switchBtn: 'Cambiar',
    switchingBtn: 'Cambiando...',
    removeBtn: 'Quitar',
    signInAnotherBtn: 'Iniciar sesión con otra cuenta',
    createNewBtn: 'Crear cuenta nueva',
    quickSignInTitle: 'Iniciar sesión en cuenta existente',
    emailPlaceholder: 'Correo electrónico',
    passwordPlaceholder: 'Contraseña',
    signInSubmit: 'Entrar y cambiar',
    backBtn: 'Volver',
    closeBtn: 'Cerrar',
    invalidCredentials: 'Correo o contraseña incorrectos.',
  },
  assistant: {
    ...EN_TRANSLATIONS.assistant,
    modeDropdownTitle: 'Modo de inteligencia Andrenna',
    modeButtonMobile: 'Modo',
    deepReasoningBtn: 'Razonamiento profundo',
    findMatchesBtn: 'Buscar afinidad',
    homePlaceholder: 'Escribe tu intención, estado de ánimo o conexión que buscas...',
    chatPlaceholder: 'Escribe a ANDRENNA AI...',
    newIntentBtn: 'Nueva intención',
    historyBtn: 'Historial',
    thinkingBoxTitle: 'Proceso de razonamiento de la IA',
    quickFollowUpsTitle: 'Respuestas rápidas',
    matchingPeopleTitle: 'Personas con tu misma intención',
    lifeSuggestionsTitle: 'Sugerencias para tu vida diaria',
    spaceSuggestionsTitle: 'Otros grupos y espacios afines',
    connectBtn: 'Conectar',
    listeningStatus: 'Escuchando y buscando conexiones afines...',
    starterPrompts: [
      'Busco alguien para estudiar o trabajar en silencio',
      'Busco colaborador para un proyecto minimalista',
      'Hoy estoy cansado y busco conversar sin presión',
      'Busco compañía para caminar o tomar un café tranquilo',
    ],
  },
  settings: {
    ...EN_TRANSLATIONS.settings,
    title: 'Ajustes',
    subtitle: 'Configura tu cuenta, idioma y límites personales de comunicación',
    viewProfile: 'Ver perfil',
    savedToast: 'Ajustes guardados',
    switchAccountTitle: 'Cambio de cuenta',
    switchAccountBtn: 'Abrir selector de cuenta',
    languageTitle: 'Idioma de interfaz y asistente',
    languageDesc: 'Elige el idioma de ANDRENNA (EN, VI, ES, CN, JP, KR).',
  },
  auth: {
    backToWorkspace: 'Volver al espacio actual',
    backToLanding: 'Inicio',
  },
};

const CN_TRANSLATIONS: AppTranslations = {
  ...EN_TRANSLATIONS,
  nav: {
    ...EN_TRANSLATIONS.nav,
    intents: '意图连接',
    community: '社区与角色练习',
    messages: '私信',
    searchPlaceholder: '搜索 Signals、意图、成员...',
    recentActivity: '最近动态',
    profile: '个人主页',
    settings: '设置',
    switchAccount: '切换账号',
    guide: '使用指南',
    legal: '法律与隐私',
    themeMode: '外观模式',
    language: '显示语言',
    logout: '退出登录',
    sessionsUnit: '次连接',
  },
  theme: { light: '浅色', dark: '深色', system: '跟随系统', tooltipPrefix: '主题' },
  language: { ariaLabel: '选择语言', dropdownTitle: '显示语言' },
  accountSwitcher: {
    ...EN_TRANSLATIONS.accountSwitcher,
    title: '切换账号',
    subtitle: '在当前设备已保存的账号间快速切换，或登录新账号。',
    currentAccount: '当前账号',
    activeBadge: '使用中',
    otherAccounts: '其他已保存账号',
    noOtherAccounts: '此浏览器中暂无其他已保存账号。',
    switchBtn: '切换',
    switchingBtn: '切换中...',
    removeBtn: '移除',
    signInAnotherBtn: '登录其他账号',
    createNewBtn: '创建新账号',
    quickSignInTitle: '登录已有账号',
    emailPlaceholder: '邮箱',
    passwordPlaceholder: '密码',
    signInSubmit: '登录并切换',
    backBtn: '返回',
    closeBtn: '关闭',
    invalidCredentials: '邮箱或密码不正确。',
  },
  assistant: {
    ...EN_TRANSLATIONS.assistant,
    modeDropdownTitle: 'Andrenna 智能模式',
    modeButtonMobile: '模式',
    modes: {
      companion: {
        label: 'Andrenna 温柔陪伴',
        shortLabel: '陪伴模式',
        description: '默认 · 轻声倾听、共情理解与日常生活连接',
      },
      deep_reasoning: {
        label: 'Andrenna 深度推理',
        shortLabel: '深度推理',
        description: '多维度心理、情境与复杂意图分析',
        badge: '推理',
      },
      intent_iseo: {
        label: 'Andrenna Intent & ISEO',
        shortLabel: 'Intent & ISEO',
        description: '基于意图的检索与个人、创作者、品牌 ISEO 主页优化',
      },
    },
    deepReasoningBtn: '深度推理',
    findMatchesBtn: '寻找同频伙伴',
    homePlaceholder: '输入你此刻的想法、心情或期待的连接方式...',
    chatPlaceholder: '继续与 ANDRENNA AI 对话...',
    newIntentBtn: '新意图',
    historyBtn: '历史记录',
    signals12hBtn: '12小时 Signal',
    smallGroupBtn: '小组空间',
    slowLetterBtn: '慢信箱',
    savedSpaceBtn: '收藏空间',
    thinkingBoxTitle: 'AI 思考推理过程',
    quickFollowUpsTitle: '快速接话建议',
    matchingPeopleTitle: '与你有相同意图的人',
    lifeSuggestionsTitle: '个人生活连接建议',
    spaceSuggestionsTitle: '其他同频意图空间',
    connectBtn: '连接',
    listeningStatus: '正在倾听并寻找契合的连接...',
    starterPrompts: [
      '想找安静一起自习或远程办公的伙伴',
      '想找极简风格项目的合作共创伙伴',
      '今天有点累，想找人无压力地轻声聊聊',
      '想找人一起慢节奏散步或喝咖啡',
    ],
  },
  settings: {
    ...EN_TRANSLATIONS.settings,
    title: '设置',
    subtitle: '管理账号、显示语言与个人交流边界',
    viewProfile: '查看个人主页',
    savedToast: '设置已保存',
    switchAccountTitle: '账号切换',
    switchAccountBtn: '打开账号切换器',
    languageTitle: '界面与助手语言',
    languageDesc: '选择 ANDRENNA 显示及 AI 辅助语言（EN, VI, ES, CN, JP, KR）。',
  },
  auth: {
    backToWorkspace: '返回当前空间',
    backToLanding: '首页',
  },
};

const JP_TRANSLATIONS: AppTranslations = {
  ...EN_TRANSLATIONS,
  nav: {
    ...EN_TRANSLATIONS.nav,
    intents: 'インテント接続',
    community: 'コミュニティ & ロールプレイ',
    messages: 'メッセージ',
    searchPlaceholder: 'Signals・インテント・人を検索...',
    recentActivity: '最近のアクティビティ',
    profile: 'プロフィール',
    settings: '設定',
    switchAccount: 'アカウント切り替え',
    guide: '使い方ガイド',
    legal: '規約とプライバシー',
    themeMode: 'テーマ',
    language: '言語',
    logout: 'ログアウト',
    sessionsUnit: '件',
  },
  theme: { light: 'ライト', dark: 'ダーク', system: 'システム', tooltipPrefix: 'テーマ' },
  language: { ariaLabel: '言語を選択', dropdownTitle: '表示言語' },
  accountSwitcher: {
    ...EN_TRANSLATIONS.accountSwitcher,
    title: 'アカウント切り替え',
    subtitle: 'この端末に保存されたアカウントを切り替えたり、別のアカウントを追加できます。',
    currentAccount: '現在のアカウント',
    activeBadge: '使用中',
    otherAccounts: '保存済みのアカウント',
    noOtherAccounts: '他に保存されているアカウントはありません。',
    switchBtn: '切り替える',
    switchingBtn: '切り替え中...',
    removeBtn: '削除',
    signInAnotherBtn: '別のアカウントでログイン',
    createNewBtn: '新しいアカウントを作成',
    quickSignInTitle: '既存アカウントにログイン',
    emailPlaceholder: 'メールアドレス',
    passwordPlaceholder: 'パスワード',
    signInSubmit: 'ログインして切り替え',
    backBtn: '戻る',
    closeBtn: '閉じる',
    invalidCredentials: 'メールアドレスまたはパスワードが正しくありません。',
  },
  assistant: {
    ...EN_TRANSLATIONS.assistant,
    modeDropdownTitle: 'Andrenna インテリジェンスモード',
    modeButtonMobile: 'モード',
    deepReasoningBtn: '深い推論',
    findMatchesBtn: '同じ意図の人を探す',
    homePlaceholder: '今の気持ちや意図、求めているつながりを入力...',
    chatPlaceholder: 'ANDRENNA AI に返信...',
    newIntentBtn: '新しい意図',
    historyBtn: '履歴',
    thinkingBoxTitle: 'AI の思考プロセス',
    quickFollowUpsTitle: 'クイック返信候補',
    matchingPeopleTitle: '同じ意図を持つ人',
    lifeSuggestionsTitle: 'ライフスタイル接続の提案',
    spaceSuggestionsTitle: '関連する意図グループ・空間',
    connectBtn: 'つながる',
    listeningStatus: '耳を傾け、合うつながりを探しています...',
    starterPrompts: [
      '静かに一緒に勉強・作業できる仲間を探したい',
      'ミニマルなプロジェクトのコラボ相手を探したい',
      '今日は少し疲れていて、気楽に話したい',
      'ゆっくり散歩やカフェができる人を探したい',
    ],
  },
  settings: {
    ...EN_TRANSLATIONS.settings,
    title: '設定',
    subtitle: 'アカウント、表示言語、コミュニケーションのペースを管理します',
    viewProfile: 'プロフィールを見る',
    savedToast: '設定を保存しました',
    switchAccountTitle: 'アカウント切り替え',
    switchAccountBtn: 'アカウント切り替えを開く',
    languageTitle: '表示・AI言語',
    languageDesc: 'ANDRENNA の表示言語を選択します（EN, VI, ES, CN, JP, KR）。',
  },
  auth: {
    backToWorkspace: '現在のスペースに戻る',
    backToLanding: 'ホーム',
  },
};

const KR_TRANSLATIONS: AppTranslations = {
  ...EN_TRANSLATIONS,
  nav: {
    ...EN_TRANSLATIONS.nav,
    intents: '인텐트 연결',
    community: '커뮤니티 & 롤플레이',
    messages: '메시지',
    searchPlaceholder: 'Signals, 인텐트, 사람 검색...',
    recentActivity: '최근 활동',
    profile: '프로필',
    settings: '설정',
    switchAccount: '계정 전환',
    guide: '사용 가이드',
    legal: '약관 및 개인정보',
    themeMode: '테마 모드',
    language: '언어',
    logout: '로그아웃',
    sessionsUnit: '세션',
  },
  theme: { light: '라이트', dark: '다크', system: '시스템', tooltipPrefix: '테마' },
  language: { ariaLabel: '언어 선택', dropdownTitle: '표시 언어' },
  accountSwitcher: {
    ...EN_TRANSLATIONS.accountSwitcher,
    title: '계정 전환',
    subtitle: '이 브라우저에 저장된 계정 간에 빠르게 전환하거나 새 계정을 추가하세요.',
    currentAccount: '현재 사용 중인 계정',
    activeBadge: '사용 중',
    otherAccounts: '저장된 다른 계정',
    noOtherAccounts: '이 브라우저에 저장된 다른 계정이 아직 없습니다.',
    switchBtn: '전환하기',
    switchingBtn: '전환 중...',
    removeBtn: '제거',
    signInAnotherBtn: '다른 계정으로 로그인',
    createNewBtn: '새 계정 만들기',
    quickSignInTitle: '기존 계정으로 로그인',
    emailPlaceholder: '이메일',
    passwordPlaceholder: '비밀번호',
    signInSubmit: '로그인 및 전환',
    backBtn: '뒤로',
    closeBtn: '닫기',
    invalidCredentials: '이메일 또는 비밀번호가 올바르지 않습니다.',
  },
  assistant: {
    ...EN_TRANSLATIONS.assistant,
    modeDropdownTitle: 'Andrenna 지능 모드',
    modeButtonMobile: '모드',
    deepReasoningBtn: '깊은 추론',
    findMatchesBtn: '같은 의도 찾기',
    homePlaceholder: '지금의 마음, 의도, 또는 원하는 연결 방식을 입력해 주세요...',
    chatPlaceholder: 'ANDRENNA AI에게 이어서 말하기...',
    newIntentBtn: '새 의도',
    historyBtn: '기록',
    thinkingBoxTitle: 'AI 추론 과정',
    quickFollowUpsTitle: '빠른 이어가기 제안',
    matchingPeopleTitle: '같은 의도를 가진 사람들',
    lifeSuggestionsTitle: '일상 연결 추천',
    spaceSuggestionsTitle: '어울리는 의도 그룹 / 공간',
    connectBtn: '연결하기',
    listeningStatus: '이야기를 듣고 어울리는 연결을 찾는 중...',
    starterPrompts: [
      '조용히 함께 공부하거나 작업할 친구를 찾고 싶어요',
      '미니멀한 프로젝트에 협업할 파트너를 찾고 있어요',
      '오늘은 조금 지쳐서 부담 없이 편하게 이야기하고 싶어요',
      '천천히 산책하거나 커피 마실 친구를 찾고 있어요',
    ],
  },
  settings: {
    ...EN_TRANSLATIONS.settings,
    title: '설정',
    subtitle: '계정, 표시 언어 및 개인 소통 경계를 관리하세요',
    viewProfile: '프로필 보기',
    savedToast: '설정이 저장되었습니다',
    switchAccountTitle: '계정 전환',
    switchAccountBtn: '계정 전환 열기',
    languageTitle: '표시 및 어시스턴트 언어',
    languageDesc: 'ANDRENNA UI와 AI 응답 언어를 선택합니다 (EN, VI, ES, CN, JP, KR).',
  },
  auth: {
    backToWorkspace: '현재 공간으로 돌아가기',
    backToLanding: '홈',
  },
};

const TRANSLATIONS_BY_CODE: Record<LanguageCode, AppTranslations> = {
  vi: VI_TRANSLATIONS,
  en: EN_TRANSLATIONS,
  es: ES_TRANSLATIONS,
  cn: CN_TRANSLATIONS,
  jp: JP_TRANSLATIONS,
  kr: KR_TRANSLATIONS,
};

interface LanguageContextValue {
  language: LanguageCode;
  languageMeta: LanguageOption;
  setLanguage: (code: LanguageCode) => void;
  t: AppTranslations;
  pages: PageTranslations;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function readStoredLanguage(): LanguageCode {
  if (typeof window === 'undefined') return 'vi';
  try {
    const raw = (window.localStorage.getItem(LANGUAGE_STORAGE_KEY) || '').trim().toLowerCase();
    if (raw === 'en' || raw === 'vi' || raw === 'es' || raw === 'cn' || raw === 'jp' || raw === 'kr') {
      return raw;
    }
  } catch {
    // Ignore storage read errors
  }
  return 'vi';
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<LanguageCode>(() => readStoredLanguage());

  const languageMeta = useMemo(
    () => LANGUAGE_OPTIONS.find((opt) => opt.id === language) || LANGUAGE_OPTIONS[0],
    [language]
  );

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = languageMeta.htmlLang;
    }
  }, [languageMeta.htmlLang]);

  const setLanguage = useCallback((code: LanguageCode) => {
    setLanguageState(code);
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, code);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      languageMeta,
      setLanguage,
      t: TRANSLATIONS_BY_CODE[language] || VI_TRANSLATIONS,
      pages: PAGE_TRANSLATIONS[language] || PAGE_TRANSLATIONS.vi,
    }),
    [language, languageMeta, setLanguage]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      language: 'vi',
      languageMeta: LANGUAGE_OPTIONS[0],
      setLanguage: () => undefined,
      t: VI_TRANSLATIONS,
      pages: PAGE_TRANSLATIONS.vi,
    };
  }
  return ctx;
}
