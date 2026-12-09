import type { LanguageCode } from './i18n';

export interface PageTranslations {
  app: {
    loadingSpace: string;
    difyFallbackNotice: string;
    savedIntentReplyPrefix: string;
    savedIntentNotesLabel: string;
    savedIntentGreetingSuffix: string;
  };
  labels: {
    comfortTags: Record<string, string>;
    gender: Record<string, string>;
    presetCovers: Record<string, string>;
    hoursSoon: string;
    hoursLeftPrefix: string;
    hoursLeftSuffix: string;
    memberFallback: string;
    youBadge: string;
    paceSlow: string;
    paceGentle: string;
  };
  discover: {
    title: string;
    subtitle: string;
    postSignalBtn: string;
    stripAria: string;
    createSignal: string;
    noSignalsYet: string;
    noMatchSearch: string;
    emptyDesc: string;
    openEditorBtn: string;
    allSignalsAria: string;
    showingCount: string;
    deleteSignalAria: string;
    lightboxAria: string;
    signal12h: string;
    replyPlaceholder: string;
    openingChat: string;
    chat1on1: string;
    ownSignalHint: string;
    deleting: string;
    deleteSignalBtn: string;
    directReason: string;
    closeAria: string;
  };
  intents: {
    sectionLabel: string;
    defaultHeading: string;
    noIntentDesc: string;
    paceLabel: string;
    seekingLabel: string;
    updateIntentBtn: string;
    createIntentBtn: string;
    loadingMatches: string;
    emptyTitle: string;
    emptyDesc: string;
    matchScoreSuffix: string;
    openingRoom: string;
    startChatBtn: string;
  };
  community: {
    tabCommunity: string;
    tabRoleplay: string;
    filteringPrefix: string;
    viewAll: string;
    circles: Array<{ title: string; tag: string; note: string }>;
    emptyMembersTitle: string;
    emptyMembersDesc: string;
    sessionsUnit: string;
    bioFallback: string;
    connectReason: string;
    opening: string;
    chat1on1: string;
    backToScenariosAria: string;
    gentleRoleplayLabel: string;
    respondingStatus: string;
    draftPlaceholder: string;
    sendAria: string;
    roleplayIntro: string;
    startPracticeBtn: string;
    scenarios: Array<{ id: string; title: string; subtitle: string; starter: string }>;
    roleplayPromptLang: string;
    roleplayFallback1: string;
    roleplayFallback2: string;
  };
  messages: {
    emptyTitle: string;
    emptyDesc: string;
    listHeader: string;
    backToListAria: string;
    closing: string;
    closeSession: string;
    connectionContextLabel: string;
    icebreakerLabel: string;
    useIcebreakerBtn: string;
    defaultIcebreaker: string;
    loadingMessages: string;
    emptyMessages: string;
    composerPlaceholder: string;
    sendAria: string;
  };
  profile: {
    title: string;
    subtitle: string;
    postSignalBtn: string;
    openSettingsBtn: string;
    coverAlt: string;
    hidePicker: string;
    chooseTheme: string;
    uploadCover: string;
    changeAvatarAria: string;
    avatarIconsLabel: string;
    coverTemplatesLabel: string;
    posTop: string;
    posCenter: string;
    posBottom: string;
    displayNamePlaceholder: string;
    handlePlaceholder: string;
    saving: string;
    saveChanges: string;
    cancel: string;
    editNameHandle: string;
    sessionsLabel: string;
    activeSignalsLabel: string;
    bioTitle: string;
    edit: string;
    bioPlaceholder: string;
    save: string;
    emptyBio: string;
    comfortTagsTitle: string;
    comfortTagsDesc: string;
    activeIntentTitle: string;
    noIntentMsg: string;
    defaultIntentTopic: string;
    mySignalsTitle: string;
    viewList: string;
    noSignals12h: string;
    createNewSignalBtn: string;
    deleteSignalAria: string;
    toastSaved: string;
    toastTags: string;
    toastInfo: string;
    toastBio: string;
    toastAvatar: string;
    toastCover: string;
    toastCoverPos: string;
  };
  settingsFull: {
    savedToast: string;
    prefToast: string;
    accountSavedToast: string;
    tagsSavedToast: string;
    firstName: string;
    lastName: string;
    displayName: string;
    displayNamePlaceholder: string;
    handle: string;
    birthDate: string;
    gender: string;
    fontSizeTitle: string;
    fontSizeDesc: string;
    fontDefault: string;
    fontLarge: string;
    reduceMotionTitle: string;
    reduceMotionDesc: string;
    signalSoundTitle: string;
    signalSoundDesc: string;
    privacyTitle: string;
    privacyDesc: string;
    defaultPaceTitle: string;
    paceSlowLabel: string;
    paceGentleLabel: string;
    paceOpenLabel: string;
    intentMatchTitle: string;
    intentMatchDesc: string;
    signalRepliesTitle: string;
    signalRepliesDesc: string;
    showBirthDateTitle: string;
    showBirthDateDesc: string;
    preferredTagsTitle: string;
    legalSectionTitle: string;
    legalSectionDesc: string;
    consentAcceptedPrefix: string;
    consentTerms: string;
    consentPrivacy: string;
    consentAt: string;
    consentMissing: string;
    btnLegalHub: string;
    btnPrivacyPolicy: string;
    btnDeleteAccount: string;
    btnContactSupport: string;
    replayGuideBtn: string;
    logoutBtn: string;
  };
  authFull: {
    localModeBanner: string;
    verifyLoginTitle: string;
    welcomeBackTitle: string;
    verifyLoginSubtitlePrefix: string;
    loginSubtitle: string;
    otpCodeLabel: string;
    verifying: string;
    verifyAndSignIn: string;
    backToPassword: string;
    emailLabel: string;
    passwordLabel: string;
    forgotPasswordLink: string;
    passwordPlaceholder: string;
    hidePasswordAria: string;
    showPasswordAria: string;
    signingIn: string;
    signInBtn: string;
    noAccountYet: string;
    createNewAccountLink: string;
    forgotTitle: string;
    forgotEmailDesc: string;
    forgotCodeDescPrefix: string;
    yourEmailLabel: string;
    sendingCode: string;
    sendResetCodeBtn: string;
    newPasswordLabel: string;
    min8Chars: string;
    min6Chars: string;
    confirmNewPasswordLabel: string;
    reenterNewPassword: string;
    updating: string;
    resetAndSignInBtn: string;
    backToSignIn: string;
    stepPrefix: string;
    stepLabels: [string, string, string, string];
    createAccountTitle: string;
    step1Subtitle: string;
    lastNameLabel: string;
    firstNameLabel: string;
    confirmPasswordLabel: string;
    reenterPassword: string;
    consentPrefix: string;
    termsLink: string;
    andText: string;
    privacyLink: string;
    ofAndrenna: string;
    checking: string;
    continueBtn: string;
    alreadyHaveAccount: string;
    signInLink: string;
    personalInfoTitle: string;
    step2Subtitle: string;
    birthDateLabel: string;
    dayPlaceholder: string;
    monthPlaceholder: string;
    yearPlaceholder: string;
    genderLabel: string;
    backBtn: string;
    profileSetupTitle: string;
    step3Subtitle: string;
    profilePreviewSub: string;
    avatarLabel: string;
    uploadPhoto: string;
    zoomAvatar: string;
    coverPhotoLabel: string;
    uploadCover: string;
    alignPosition: string;
    posTop: string;
    posCenter: string;
    posBottom: string;
    sendingVerifyCode: string;
    continueEmailOtp: string;
    finishAndEnter: string;
    verifyEmailTitle: string;
    otpSentPrefix: string;
    otpSentSuffix: string;
    confirming: string;
    confirmAndEnter: string;
    changeEmail: string;
    resendAfterPrefix: string;
    resendOtp: string;
    errInvalidEmail: string;
    errFullName: string;
    errPassMinPrefix: string;
    errPassMismatch: string;
    errConsentRequired: string;
    errDuplicateEmail: string;
    errBirthInvalid: string;
    errBirthNotExist: string;
    errOtp6Digits: string;
    localForgotNote: string;
  };
  drawers: {
    titles: {
      'short-signal': string;
      'small-group': string;
      'slow-letter': string;
      'saved-space': string;
    };
    closeAria: string;
    emptyRoom: string;
    roomPlaceholder: string;
    sendRoomAria: string;
    slowLetterIntro: string;
    letterTitlePlaceholder: string;
    moodOptions: string[];
    paceOptions: string[];
    letterContentPlaceholder: string;
    sendLetterBtn: string;
    recentLettersCount: string;
    noLetters: string;
    savedSpaceIntro: string;
    spaceTitlePlaceholder: string;
    spaceContentPlaceholder: string;
    changeImage: string;
    addImage: string;
    saveToSpaceBtn: string;
    savedCount: string;
    noSavedItems: string;
    deleteSavedAria: string;
  };
  storiesEditor: {
    subtitle: string;
    resetBtn: string;
    closeAria: string;
    dragHint: string;
    textLayerPrefix: string;
    stickerPrefix: string;
    deleteLayerAria: string;
    tabs: { media: string; text: string; music: string; effects: string; stickers: string };
    uploadBgTitle: string;
    changePhoto: string;
    uploadPhoto: string;
    removePhoto: string;
    orChooseBackdrop: string;
    signalSymbolTitle: string;
    addTextTitle: string;
    textPlaceholder: string;
    fontStyleLabel: string;
    styles: { clean: string; serif: string; mono: string; highlight: string };
    sizeColorLabel: string;
    sizes: { sm: string; md: string; lg: string };
    addTextBtn: string;
    addedTextLayers: string;
    musicTitle: string;
    uploadAudio: string;
    stopMusic: string;
    filtersTitle: string;
    particlesTitle: string;
    moodStickersTitle: string;
    stampStickersTitle: string;
    captionLabel: string;
    captionPlaceholder: string;
    musicFooterPrefix: string;
    textCountUnit: string;
    stickerCountUnit: string;
    cancel: string;
    publishing: string;
    publishBtn: string;
  };
  onboarding: {
    headerPrefix: string;
    skip: string;
    helloPrefix: string;
    stepPrefix: string;
    back: string;
    skipGuide: string;
    startExplore: string;
    next: string;
    steps: Array<{ step: string; title: string; description: string }>;
  };
  reconsent: {
    title: string;
    introPrefix: string;
    introSuffix: string;
    errRequired: string;
    saving: string;
    acceptBtn: string;
    logoutBtn: string;
  };
  legal: {
    allDocsBtn: string;
    backBtn: string;
    tabHub: string;
    tabAbout: string;
    tabContact: string;
    hubBadge: string;
    hubTitle: string;
    hubDesc: string;
    draftTitle: string;
    draftBadge: string;
    draftDesc: string;
    docsSidebarTitle: string;
    versionPrefix: string;
    updatedPrefix: string;
    aboutTagline: string;
    aboutTitle: string;
    aboutDesc: string;
    aboutCards: Array<{ badge: string; title: string; desc: string }>;
    contactTagline: string;
    contactTitle: string;
    contactDesc: string;
    generalSupport: string;
    privacyDmca: string;
    sendDirectTitle: string;
    nameLabel: string;
    emailLabel: string;
    topicLabel: string;
    messageLabel: string;
    messagePlaceholder: string;
    sendBtn: string;
    topics: string[];
    errMissing: string;
    errEmail: string;
    submittedPrefix: string;
    submittedSuffix: string;
  };
  footer: {
    tagline: string;
    subtitle: string;
    subnote: string;
    about: string;
    contact: string;
    legalHub: string;
    terms: string;
    privacy: string;
    cookies: string;
    aiDisclosure: string;
  };
}

const VI_PAGES: PageTranslations = {
  app: {
    loadingSpace: 'Đang mở không gian của bạn...',
    difyFallbackNotice:
      'Kết nối tới Dify.ai đang tạm gián đoạn, hệ thống tạm dùng chế độ phản hồi dự phòng để giữ mạch trò chuyện.',
    savedIntentReplyPrefix: 'Mình đã lưu ý định',
    savedIntentNotesLabel: 'cùng lưu ý',
    savedIntentGreetingSuffix:
      'và lời chào mở đầu của bạn:\n\nKhi có thành viên cùng tần số ghé qua hoặc bạn mời bạn bè tham gia, lời chào và bối cảnh này sẽ sẵn sàng để mở phòng trò chuyện 1-1 ngay nhé.',
  },
  labels: {
    comfortTags: {
      'Ưu tiên nhắn tin': 'Ưu tiên nhắn tin',
      'Thân thiện Khiếm thính': 'Thân thiện Khiếm thính',
      'LGBTQ+': 'LGBTQ+',
      'Hướng nội / Yên tĩnh': 'Hướng nội / Yên tĩnh',
      'Nhịp độ chậm': 'Nhịp độ chậm',
      'Cú đêm': 'Cú đêm',
      'Không gian an toàn': 'Không gian an toàn',
    },
    gender: {
      female: 'Nữ',
      male: 'Nam',
      non_binary: 'Phi nhị nguyên / Khác',
      prefer_not_to_say: 'Không muốn tiết lộ',
    },
    presetCovers: {
      'cover-1': 'Sương sớm',
      'cover-2': 'Đêm tĩnh',
      'cover-3': 'Giấy mộc',
    },
    hoursSoon: 'sắp hết hạn',
    hoursLeftPrefix: 'còn ',
    hoursLeftSuffix: ' giờ',
    memberFallback: 'Thành viên',
    youBadge: 'Bạn',
    paceSlow: 'chậm rãi',
    paceGentle: 'dịu nhẹ',
  },
  discover: {
    title: 'Signals',
    subtitle: 'Danh sách Signals 12 giờ · Chia sẻ khoảnh khắc kèm ảnh, chữ, nhạc, hiệu ứng & nhãn dán',
    postSignalBtn: 'Đăng Signal',
    stripAria: 'Danh sách Signals 12 giờ',
    createSignal: 'Tạo Signal',
    noSignalsYet: 'Chưa có signals nào',
    noMatchSearch: 'Không tìm thấy signals nào khớp từ khóa',
    emptyDesc:
      'Mở Signals Editor để tạo một Signal mới với ảnh, chữ, nhạc, hiệu ứng và nhãn dán. Signal của bạn sẽ hiển thị ngay trên danh sách này trong 12 giờ.',
    openEditorBtn: 'Mở Signals Editor',
    allSignalsAria: 'Tất cả Signals đang hoạt động',
    showingCount: 'Signals đang hiển thị',
    deleteSignalAria: 'Xóa Signal này',
    lightboxAria: 'Xem Signal 12 giờ',
    signal12h: 'Signal 12 giờ',
    replyPlaceholder: 'Gửi lời chào nhẹ từ Signal này...',
    openingChat: 'Đang mở...',
    chat1on1: 'Nhắn 1-1',
    ownSignalHint: 'Đây là Signal của bạn. Không đếm lượt xem hay lượt thích.',
    deleting: 'Đang xóa...',
    deleteSignalBtn: 'Xóa Signal',
    directReason: 'Mở lời nhẹ nhàng từ Signal 12 giờ.',
    closeAria: 'Đóng',
  },
  intents: {
    sectionLabel: 'Kết nối Intent',
    defaultHeading: 'Những người đang cùng tần số với bạn',
    noIntentDesc:
      'Nói chuyện với AI Assistant để hệ thống hiểu tâm trạng hiện tại và tìm người bổ trợ cho bạn.',
    paceLabel: 'Nhịp độ',
    seekingLabel: 'Đang tìm',
    updateIntentBtn: 'Cập nhật Intent cùng AI',
    createIntentBtn: 'Tạo Intent với AI Assistant',
    loadingMatches: 'Đang tìm kiếm những kết nối đồng điệu...',
    emptyTitle: 'Chưa có kết nối Intent nào',
    emptyDesc: 'Hãy trò chuyện với AI Assistant để thiết lập Intent và tìm những người cùng tần số nhé.',
    matchScoreSuffix: '% phù hợp',
    openingRoom: 'Đang mở phòng...',
    startChatBtn: 'Bắt đầu nhắn 1-1',
  },
  community: {
    tabCommunity: 'Cộng đồng',
    tabRoleplay: 'Role-play',
    filteringPrefix: 'Đang lọc:',
    viewAll: 'Xem tất cả',
    circles: [
      {
        title: 'Không gian ưu tiên chữ',
        tag: 'Ưu tiên nhắn tin',
        note: 'Góc nhỏ không gọi thoại hay video, nơi câu chữ được lắng nghe trọn vẹn.',
      },
      {
        title: 'Thân thiện Khiếm thính',
        tag: 'Thân thiện Khiếm thính',
        note: 'Giao tiếp hoàn toàn bằng văn bản, rõ ràng, bình đẳng và dịu nhẹ.',
      },
      {
        title: 'Góc an toàn LGBTQ+',
        tag: 'LGBTQ+',
        note: 'Thoải mái là chính mình mà không cần giải thích hay phòng thủ.',
      },
      {
        title: 'Cú đêm đồng hành',
        tag: 'Cú đêm',
        note: 'Những tin nhắn check-in nhẹ nhàng lúc khuya khi đọc sách hay làm việc.',
      },
    ],
    emptyMembersTitle: 'Chưa có thành viên nào trong vòng tròn này',
    emptyMembersDesc: 'Hãy chờ thêm thành viên gia nhập hoặc mời bạn bè cùng tham gia nhé.',
    sessionsUnit: 'phiên',
    bioFallback: 'Thành viên yêu sự yên tĩnh và giao tiếp qua chữ.',
    connectReason: 'Kết nối từ vòng tròn Cộng đồng.',
    opening: 'Đang mở...',
    chat1on1: 'Nhắn 1-1',
    backToScenariosAria: 'Quay lại danh sách kịch bản',
    gentleRoleplayLabel: 'Role-play nhẹ nhàng',
    respondingStatus: 'Đang phản hồi dịu dàng...',
    draftPlaceholder: 'Viết câu trả lời thử của bạn...',
    sendAria: 'Gửi câu trả lời Role-play',
    roleplayIntro:
      'Thực hành những cuộc trò chuyện thường ngày bằng chữ trong không gian riêng tư, không phán xét trước khi nhắn tin thật.',
    startPracticeBtn: 'Bắt đầu tập thử',
    scenarios: [
      {
        id: 'boundary',
        title: 'Từ chối khéo khi hết pin xã hội',
        subtitle: 'Tập nói lời từ chối nhẹ nhàng mà không thấy áy náy.',
        starter:
          'Hãy cùng tập thử nhé. Tưởng tượng mình là một người bạn rủ bạn đi ăn tối chỗ rất đông người, còn bạn đang mệt và muốn ở nhà nghỉ ngơi. Bạn sẽ nhắn từ chối thế nào?',
      },
      {
        id: 'hello',
        title: 'Mở lời làm quen qua tin nhắn',
        subtitle: 'Luyện cách bắt chuyện 1-1 tự nhiên mà không cần nghĩ quá nhiều.',
        starter:
          'Mình thử chậm rãi nhé. Giả sử tụi mình vừa kết nối vì cùng thích trà ấm và đọc sách khuya. Bạn thử nhắn một câu chào đầu tiên bất kỳ xem sao.',
      },
      {
        id: 'feelings',
        title: 'Chia sẻ cảm xúc thật nhẹ nhàng',
        subtitle: 'Tập nói ra sự mệt mỏi hay lạc lõng bằng những câu chữ đơn giản.',
        starter:
          'Đây là không gian tập dượt an toàn. Giả sử mình là người bạn tin tưởng hỏi thăm: "Tuần này của bạn trôi qua ổn không?" — bạn cứ trả lời thật lòng nhất có thể nhé.',
      },
    ],
    roleplayPromptLang: 'tiếng Việt',
    roleplayFallback1:
      'Câu trả lời đó vừa rõ ràng lại vừa tinh tế. Bạn thấy cảm giác khi viết ra dòng vừa rồi thế nào?',
    roleplayFallback2:
      'Cảm ơn bạn đã thử tập tình huống này—cách bạn diễn đạt rất nhẹ nhàng và chân thành.',
  },
  messages: {
    emptyTitle: 'Chưa có cuộc trò chuyện 1-1 nào',
    emptyDesc:
      'Chạm vào một Signal hoặc thẻ Intent, hoặc hỏi AI Assistant để kết nối cùng người hợp tần số.',
    listHeader: 'Phiên trò chuyện 1-1',
    backToListAria: 'Quay lại danh sách chat',
    closing: 'Đang đóng...',
    closeSession: 'Đóng phiên',
    connectionContextLabel: 'Bối cảnh & lưu ý kết nối',
    icebreakerLabel: 'Gợi ý mở lời · Nhịp độ nhẹ nhàng',
    useIcebreakerBtn: 'Dùng câu mở lời này',
    defaultIcebreaker: 'Không cần vội—hôm nay có điều gì nhỏ khiến bạn thấy dễ chịu không?',
    loadingMessages: 'Đang tải tin nhắn...',
    emptyMessages: 'Hãy gửi lời chào khi bạn thấy sẵn sàng. Ở đây không ai giục bạn trả lời đâu.',
    composerPlaceholder: 'Viết tin nhắn nhẹ nhàng...',
    sendAria: 'Gửi tin nhắn',
  },
  profile: {
    title: 'Profile',
    subtitle: 'Trang cá nhân của bạn trên ANDRENNA · Tối giản và riêng tư theo nhịp riêng',
    postSignalBtn: 'Đăng Signal',
    openSettingsBtn: 'Mở Settings',
    coverAlt: 'Ảnh bìa hồ sơ',
    hidePicker: 'Ẩn bộ chọn',
    chooseTheme: 'Chọn mẫu bìa & avatar',
    uploadCover: 'Tải ảnh bìa',
    changeAvatarAria: 'Đổi ảnh đại diện',
    avatarIconsLabel: 'Biểu tượng Avatar tối giản',
    coverTemplatesLabel: 'Mẫu ảnh bìa & căn vị trí',
    posTop: 'Trên',
    posCenter: 'Giữa',
    posBottom: 'Dưới',
    displayNamePlaceholder: 'Tên hiển thị',
    handlePlaceholder: 'handle (không dấu)',
    saving: 'Đang lưu...',
    saveChanges: 'Lưu thay đổi',
    cancel: 'Hủy',
    editNameHandle: 'Chỉnh sửa tên / @handle',
    sessionsLabel: 'phiên trò chuyện',
    activeSignalsLabel: 'Signal đang bật',
    bioTitle: 'Giới thiệu nhịp giao tiếp',
    edit: 'Sửa',
    bioPlaceholder: 'Viết vài dòng nhẹ nhàng về sở thích hoặc nhịp độ bạn thích...',
    save: 'Lưu',
    emptyBio: 'Chưa có giới thiệu — bạn có thể thêm vài dòng nhẹ nhàng bất cứ lúc nào.',
    comfortTagsTitle: 'Nhãn thoải mái',
    comfortTagsDesc: 'Giúp AI Assistant và người cùng tần số hiểu ranh giới giao tiếp của bạn',
    activeIntentTitle: 'Intent đang hoạt động',
    noIntentMsg: 'Chưa có Intent nào. Hãy trò chuyện với AI Assistant khi bạn muốn tìm người cùng tần số.',
    defaultIntentTopic: 'Kết nối nhẹ nhàng',
    mySignalsTitle: 'Signals 12h của bạn',
    viewList: 'Xem danh sách',
    noSignals12h: 'Chưa có signals nào bạn đăng trong 12 giờ qua.',
    createNewSignalBtn: 'Tạo Signal mới',
    deleteSignalAria: 'Xóa Signal',
    toastSaved: 'Đã lưu thay đổi',
    toastTags: 'Đã cập nhật nhãn thoải mái',
    toastInfo: 'Đã lưu thông tin hồ sơ',
    toastBio: 'Đã lưu giới thiệu',
    toastAvatar: 'Đã lưu ảnh đại diện',
    toastCover: 'Đã lưu ảnh bìa',
    toastCoverPos: 'Đã căn lại ảnh bìa',
  },
  settingsFull: {
    savedToast: 'Đã lưu cài đặt',
    prefToast: 'Đã cập nhật tùy chọn',
    accountSavedToast: 'Đã lưu thông tin tài khoản',
    tagsSavedToast: 'Đã cập nhật nhãn thoải mái',
    firstName: 'Họ',
    lastName: 'Tên',
    displayName: 'Tên hiển thị trên ANDRENNA',
    displayNamePlaceholder: 'Tên bạn muốn mọi người thấy',
    handle: '@handle định danh',
    birthDate: 'Ngày sinh',
    gender: 'Giới tính',
    fontSizeTitle: 'Cỡ chữ hiển thị',
    fontSizeDesc: 'Phóng nhẹ cỡ chữ giúp đọc tin nhắn và văn bản dài thoải mái hơn',
    fontDefault: 'Tiêu chuẩn',
    fontLarge: 'Chữ lớn',
    reduceMotionTitle: 'Giảm hiệu ứng chuyển động',
    reduceMotionDesc: 'Tắt các hiệu ứng chuyển cảnh nhằm hạn chế mỏi mắt hoặc rối thị giác',
    signalSoundTitle: 'Âm thanh dịu nhẹ trên Signals',
    signalSoundDesc: 'Cho phép tự động phát nhạc nền nhẹ khi bạn mở xem một Signal',
    privacyTitle: 'Nhịp giao tiếp & Quyền riêng tư',
    privacyDesc: 'Kiểm soát cách mọi người nhìn thấy bạn và tốc độ phản hồi mặc định.',
    defaultPaceTitle: 'Nhịp độ phản hồi mong muốn mặc định',
    paceSlowLabel: 'Nhịp chậm 12h–24h',
    paceGentleLabel: 'Dịu nhẹ, không giục rep',
    paceOpenLabel: 'Cởi mở khi rảnh',
    intentMatchTitle: 'Gợi ý tôi trong mục Kết nối Intent',
    intentMatchDesc: 'Cho phép AI Assistant ghép ý định đang mở của bạn với người có cùng tần số',
    signalRepliesTitle: 'Nhận lời chào 1-1 từ Signals 12h',
    signalRepliesDesc: 'Người xem Signal của bạn có thể mở phòng nhắn tin riêng nhẹ nhàng',
    showBirthDateTitle: 'Hiển thị ngày sinh trên trang Profile',
    showBirthDateDesc: 'Mặc định ẩn để giữ riêng tư tối đa',
    preferredTagsTitle: 'Nhãn thoải mái ưu tiên',
    legalSectionTitle: 'Pháp lý, Dữ liệu & Phiên đăng nhập',
    legalSectionDesc: 'Minh bạch quyền dữ liệu và quản lý phiên tài khoản của bạn.',
    consentAcceptedPrefix: 'Bạn đã đồng ý',
    consentTerms: 'Điều khoản',
    consentPrivacy: 'Quyền riêng tư',
    consentAt: 'vào',
    consentMissing: 'Chưa ghi nhận xác nhận điều khoản phiên bản mới nhất.',
    btnLegalHub: 'Trung tâm Pháp lý',
    btnPrivacyPolicy: 'Chính sách Quyền riêng tư',
    btnDeleteAccount: 'Xóa tài khoản & dữ liệu',
    btnContactSupport: 'Liên hệ hỗ trợ',
    replayGuideBtn: 'Xem lại hướng dẫn sử dụng',
    logoutBtn: 'Log Out · Đăng xuất',
  },
  authFull: {
    localModeBanner: 'Đang chạy ở chế độ tài khoản cục bộ trên trình duyệt.',
    verifyLoginTitle: 'Xác minh đăng nhập',
    welcomeBackTitle: 'Chào mừng bạn quay lại',
    verifyLoginSubtitlePrefix: 'Nhập mã xác nhận đã gửi tới',
    loginSubtitle: 'Đăng nhập để vào không gian riêng tư của bạn trên ANDRENNA.',
    otpCodeLabel: 'Mã xác minh (6 chữ số)',
    verifying: 'Đang xác minh...',
    verifyAndSignIn: 'Xác minh & Đăng nhập',
    backToPassword: 'Quay lại nhập mật khẩu',
    emailLabel: 'Email',
    passwordLabel: 'Mật khẩu',
    forgotPasswordLink: 'Quên mật khẩu?',
    passwordPlaceholder: 'Nhập mật khẩu',
    hidePasswordAria: 'Ẩn mật khẩu',
    showPasswordAria: 'Hiển thị mật khẩu',
    signingIn: 'Đang đăng nhập...',
    signInBtn: 'Đăng nhập',
    noAccountYet: 'Chưa có tài khoản?',
    createNewAccountLink: 'Tạo tài khoản mới',
    forgotTitle: 'Khôi phục mật khẩu',
    forgotEmailDesc: 'Nhập email đã đăng ký để nhận mã xác nhận đặt lại mật khẩu.',
    forgotCodeDescPrefix: 'Nhập mã 6 chữ số vừa gửi tới',
    yourEmailLabel: 'Email của bạn',
    sendingCode: 'Đang gửi mã...',
    sendResetCodeBtn: 'Gửi mã đặt lại mật khẩu',
    newPasswordLabel: 'Mật khẩu mới',
    min8Chars: 'Tối thiểu 8 ký tự',
    min6Chars: 'Tối thiểu 6 ký tự',
    confirmNewPasswordLabel: 'Xác nhận mật khẩu mới',
    reenterNewPassword: 'Nhập lại mật khẩu mới',
    updating: 'Đang cập nhật...',
    resetAndSignInBtn: 'Đặt lại mật khẩu & Đăng nhập',
    backToSignIn: 'Quay lại Đăng nhập',
    stepPrefix: 'Bước',
    stepLabels: ['Tạo tài khoản', 'Thông tin cá nhân', 'Thiết lập hồ sơ', 'Xác nhận Email'],
    createAccountTitle: 'Tạo tài khoản',
    step1Subtitle: 'Bắt đầu nhẹ nhàng với họ tên, email và mật khẩu của bạn.',
    lastNameLabel: 'Họ',
    firstNameLabel: 'Tên',
    confirmPasswordLabel: 'Xác nhận mật khẩu',
    reenterPassword: 'Nhập lại mật khẩu',
    consentPrefix: 'Tôi đã đọc và đồng ý với',
    termsLink: 'Điều khoản sử dụng',
    andText: 'và',
    privacyLink: 'Chính sách quyền riêng tư',
    ofAndrenna: 'của ANDRENNA',
    checking: 'Đang kiểm tra...',
    continueBtn: 'Tiếp tục',
    alreadyHaveAccount: 'Đã có tài khoản?',
    signInLink: 'Đăng nhập',
    personalInfoTitle: 'Thông tin cá nhân',
    step2Subtitle: 'Chỉ hai thông tin cơ bản để đảm bảo cộng đồng phù hợp độ tuổi.',
    birthDateLabel: 'Ngày sinh (ngày / tháng / năm)',
    dayPlaceholder: 'Ngày',
    monthPlaceholder: 'Tháng',
    yearPlaceholder: 'Năm',
    genderLabel: 'Giới tính',
    backBtn: 'Quay lại',
    profileSetupTitle: 'Thiết lập hồ sơ',
    step3Subtitle: 'Chọn hoặc tải ảnh đại diện và ảnh bìa, xem trước trước khi hoàn tất.',
    profilePreviewSub: 'Xem trước hồ sơ',
    avatarLabel: 'Ảnh đại diện (Avatar)',
    uploadPhoto: 'Tải ảnh lên',
    zoomAvatar: 'Thu phóng avatar',
    coverPhotoLabel: 'Ảnh bìa',
    uploadCover: 'Tải ảnh bìa',
    alignPosition: 'Căn vị trí:',
    posTop: 'Trên',
    posCenter: 'Giữa',
    posBottom: 'Dưới',
    sendingVerifyCode: 'Đang gửi mã xác nhận...',
    continueEmailOtp: 'Tiếp tục xác nhận Email',
    finishAndEnter: 'Hoàn tất & Vào ANDRENNA',
    verifyEmailTitle: 'Xác nhận Email',
    otpSentPrefix: 'ANDRENNA đã gửi mã OTP gồm 6 chữ số tới',
    otpSentSuffix: 'Hãy kiểm tra hộp thư (kể cả mục Spam) và nhập mã bên dưới.',
    confirming: 'Đang xác nhận...',
    confirmAndEnter: 'Xác nhận & Vào ANDRENNA',
    changeEmail: 'Đổi email khác',
    resendAfterPrefix: 'Gửi lại mã',
    resendOtp: 'Gửi lại mã OTP',
    errInvalidEmail: 'Email chưa đúng định dạng.',
    errFullName: 'Vui lòng nhập đầy đủ Họ và Tên.',
    errPassMinPrefix: 'Mật khẩu cần có ít nhất',
    errPassMismatch: 'Mật khẩu xác nhận chưa khớp.',
    errConsentRequired: 'Vui lòng đọc và đồng ý với Điều khoản sử dụng và Chính sách quyền riêng tư.',
    errDuplicateEmail: 'Email này đã được sử dụng. Bạn thử đăng nhập hoặc dùng email khác nhé.',
    errBirthInvalid: 'Vui lòng nhập ngày sinh hợp lệ (bạn cần đủ 13 tuổi trở lên).',
    errBirthNotExist: 'Ngày sinh không tồn tại trên lịch. Bạn kiểm tra lại nhé.',
    errOtp6Digits: 'Vui lòng nhập đầy đủ mã xác nhận 6 chữ số.',
    localForgotNote:
      'Trong chế độ tài khoản cục bộ trên trình duyệt, hãy tạo tài khoản mới hoặc đăng nhập bằng mật khẩu đã lưu.',
  },
  drawers: {
    titles: {
      'short-signal': 'Tín hiệu ngắn 12 giờ',
      'small-group': 'Phòng nhóm nhỏ cùng nhịp sống',
      'slow-letter': 'Thư chậm không vội vã',
      'saved-space': 'Không gian & ảnh đã lưu',
    },
    closeAria: 'Đóng cửa sổ',
    emptyRoom: 'Phòng nhóm đang yên tĩnh. Bạn có thể gửi vài dòng mở lời nhẹ nhàng bất cứ lúc nào.',
    roomPlaceholder: 'Nhắn vài dòng nhẹ nhàng vào phòng...',
    sendRoomAria: 'Gửi tin vào phòng nhóm',
    slowLetterIntro:
      'Thư chậm dành cho những suy nghĩ muốn viết đầy đủ hơn một dòng chat nhanh. Không có áp lực phải trả lời ngay lập tức.',
    letterTitlePlaceholder: 'Tiêu đề bức thư (ví dụ: Gửi một buổi tối mưa yên tĩnh)',
    moodOptions: ['Nhẹ nhàng', 'Suy ngẫm', 'Tìm đồng điệu', 'Cần lắng nghe'],
    paceOptions: ['Nhịp chậm 12h–24h', 'Không cần hồi âm gấp', 'Chỉ để đọc và thấu hiểu'],
    letterContentPlaceholder: 'Viết những điều bạn muốn gửi gắm thật chậm rãi...',
    sendLetterBtn: 'Gửi vào hòm thư chậm',
    recentLettersCount: 'Thư đã lưu gần đây',
    noLetters: 'Chưa có bức thư chậm nào được gửi.',
    savedSpaceIntro:
      'Lưu lại những ý định, góc nhìn thẩm mỹ, ghi chú cá nhân hoặc hình ảnh cảm hứng để dùng khi trò chuyện hoặc collab.',
    spaceTitlePlaceholder: 'Tiêu đề (ví dụ: Bảng màu tối giản / Ý tưởng collab)',
    spaceContentPlaceholder: 'Ghi chú ngắn, cảm hứng hoặc tiêu chí bạn muốn giữ lại...',
    changeImage: 'Đổi ảnh',
    addImage: 'Thêm ảnh',
    saveToSpaceBtn: 'Lưu vào không gian',
    savedCount: 'Đã lưu',
    noSavedItems:
      'Chưa có mục nào được lưu. Bạn có thể lưu trực tiếp tại đây hoặc bấm lưu trên gợi ý trong khung chat.',
    deleteSavedAria: 'Xóa mục đã lưu',
  },
  storiesEditor: {
    subtitle: 'Thêm ảnh, chữ, nhạc, hiệu ứng & nhãn dán · Signal tự ẩn sau 12 giờ',
    resetBtn: 'Làm mới',
    closeAria: 'Đóng Signals Editor',
    dragHint: 'Kéo thả trực tiếp chữ hoặc nhãn dán trên khung hình để đổi vị trí',
    textLayerPrefix: 'Chữ:',
    stickerPrefix: 'Nhãn dán:',
    deleteLayerAria: 'Xóa lớp đang chọn',
    tabs: { media: 'Ảnh & Nền', text: 'Chữ', music: 'Nhạc', effects: 'Hiệu ứng', stickers: 'Nhãn dán' },
    uploadBgTitle: 'Ảnh nền từ thiết bị',
    changePhoto: 'Đổi ảnh khác',
    uploadPhoto: 'Tải ảnh lên',
    removePhoto: 'Gỡ ảnh',
    orChooseBackdrop: 'Hoặc chọn phông nền tối giản',
    signalSymbolTitle: 'Biểu tượng tín hiệu 12 giờ',
    addTextTitle: 'Thêm chữ lên ảnh / khung Signal',
    textPlaceholder: 'Ví dụ: Một buổi tối yên bình bên ly trà ấm...',
    fontStyleLabel: 'Kiểu chữ',
    styles: { clean: 'Hiện đại', serif: 'Thơ', mono: 'Chữ máy', highlight: 'Nền nổi' },
    sizeColorLabel: 'Cỡ chữ & Màu',
    sizes: { sm: 'Nhỏ', md: 'Vừa', lg: 'Lớn' },
    addTextBtn: 'Thêm chữ lên Signal',
    addedTextLayers: 'Các lớp chữ đã thêm',
    musicTitle: 'Nhạc nền dịu nhẹ cho Signal',
    uploadAudio: 'Tải nhạc riêng',
    stopMusic: 'Tắt nhạc',
    filtersTitle: 'Bộ lọc màu & sắc thái khung hình',
    particlesTitle: 'Hiệu ứng không khí phủ lên Signal',
    moodStickersTitle: 'Biểu tượng tâm trạng',
    stampStickersTitle: 'Nhãn dán nhịp giao tiếp',
    captionLabel: 'Lời nhắn kèm trên Tín hiệu 12h',
    captionPlaceholder: 'Chia sẻ vài dòng nhẹ nhàng kèm theo Signal này (tùy chọn)...',
    musicFooterPrefix: 'Nhạc:',
    textCountUnit: 'chữ',
    stickerCountUnit: 'nhãn dán',
    cancel: 'Hủy',
    publishing: 'Đang đăng...',
    publishBtn: 'Đăng Signal 12h',
  },
  onboarding: {
    headerPrefix: 'Hướng dẫn lần đầu',
    skip: 'Bỏ qua',
    helloPrefix: 'Chào',
    stepPrefix: 'Bước',
    back: 'Quay lại',
    skipGuide: 'Bỏ qua hướng dẫn',
    startExplore: 'Bắt đầu khám phá',
    next: 'Tiếp theo',
    steps: [
      {
        step: '01',
        title: 'Chào mừng đến với ANDRENNA',
        description:
          'Một mạng xã hội tối giản, riêng tư, không lượt thích hay số người theo dõi. Mọi kết nối ở đây đều diễn ra nhẹ nhàng bằng chữ và theo nhịp độ của riêng bạn.',
      },
      {
        step: '02',
        title: 'Signals 12h & Cộng đồng',
        description:
          'Chia sẻ một Signal ngắn kèm ảnh, chữ, nhạc hoặc nhãn dán tồn tại trong 12 giờ rồi biến mất dịu dàng, và tham gia các vòng tròn Cộng đồng an toàn.',
      },
      {
        step: '03',
        title: 'Intent & Kết nối cùng tần số',
        description:
          'Không cần giới thiệu bản thân rườm rà. Hãy nói với ANDRENNA điều bạn đang tìm kiếm hoặc cảm thấy—Intent Graph sẽ gợi ý những người phù hợp để nhắn tin 1-1.',
      },
      {
        step: '04',
        title: 'Role-play & AI Assistant',
        description:
          'Tâm sự bất cứ lúc nào cùng AI Assistant bằng ngôn ngữ bạn chọn, hoặc luyện tập giao tiếp qua các kịch bản Role-play nhẹ nhàng trước khi trò chuyện thật.',
      },
    ],
  },
  reconsent: {
    title: 'Xác nhận Điều khoản & Chính sách mới',
    introPrefix: 'Chào',
    introSuffix:
      'để tiếp tục sử dụng ANDRENNA với đầy đủ minh bạch dữ liệu, bạn vui lòng xem lại và xác nhận đồng ý với phiên bản hiện hành của chúng tôi.',
    errRequired: 'Vui lòng đánh dấu đồng ý với Điều khoản sử dụng và Chính sách quyền riêng tư để tiếp tục.',
    saving: 'Đang lưu xác nhận...',
    acceptBtn: 'Đồng ý và tiếp tục',
    logoutBtn: 'Đăng xuất',
  },
  legal: {
    allDocsBtn: 'Tất cả tài liệu pháp lý',
    backBtn: 'Quay lại',
    tabHub: 'Trung tâm Pháp lý',
    tabAbout: 'Giới thiệu',
    tabContact: 'Liên hệ',
    hubBadge: 'ANDRENNA · Trung tâm Pháp lý · Phiên bản 1.0.0',
    hubTitle: 'Trung tâm Pháp lý & Quyền riêng tư',
    hubDesc:
      'Toàn bộ 10 tài liệu quy định cách ANDRENNA vận hành mạng xã hội tối giản, bảo vệ dữ liệu cá nhân và sử dụng AI có trách nhiệm.',
    draftTitle: 'Lưu ý minh bạch về tình trạng văn bản',
    draftBadge: 'Cần luật sư rà soát',
    draftDesc:
      'Các tài liệu dưới đây là bản dự thảo được xây dựng sát với kiến trúc kỹ thuật thực tế của ANDRENNA tại Việt Nam.',
    docsSidebarTitle: '10 tài liệu pháp lý',
    versionPrefix: 'Phiên bản',
    updatedPrefix: 'Cập nhật',
    aboutTagline: 'ANDRENNA – Phát triển tại Việt Nam 🇻🇳',
    aboutTitle: 'Một không gian xã hội dành cho những người cùng tần số.',
    aboutDesc:
      'ANDRENNA là sản phẩm công nghệ được thiết kế và phát triển tại Việt Nam, với mong muốn tạo ra một không gian mạng dịu nhẹ cho những người cần sự yên tĩnh.',
    aboutCards: [
      {
        badge: '01 · Không ồn ào',
        title: 'Không thuật toán gây nghiện',
        desc: 'Không đếm lượt thích, không bảng xếp hạng công khai và không cuộn vô tận. Bạn chủ động chọn nhịp độ xuất hiện của mình.',
      },
      {
        badge: '02 · Hòa nhập & an toàn',
        title: 'Giao tiếp bằng chữ tự nhiên',
        desc: 'Tôn trọng người hướng nội, thành viên LGBTQ+, người khiếm thính hoặc câm giao tiếp tự nhiên qua văn bản, cùng các vòng tròn Role-play an toàn.',
      },
      {
        badge: '03 · AI Intent Graph',
        title: 'Kết nối theo ý định thật',
        desc: 'AI Assistant lắng nghe nhu cầu trò chuyện hiện tại của bạn để gợi ý người đồng điệu thay vì ghép cặp theo ngoại hình hay độ nổi tiếng.',
      },
      {
        badge: '04 · Minh bạch dữ liệu',
        title: 'Tôn trọng quyền riêng tư',
        desc: 'Xây dựng theo định hướng bảo vệ dữ liệu cá nhân. Bạn luôn có quyền xem lại chấp thuận pháp lý và yêu cầu xóa dữ liệu.',
      },
    ],
    contactTagline: 'Liên hệ ANDRENNA · Phát triển tại Việt Nam 🇻🇳',
    contactTitle: 'Chúng tôi luôn lắng nghe bạn',
    contactDesc:
      'Dù bạn cần hỗ trợ tài khoản, thực hiện quyền xóa dữ liệu cá nhân, báo cáo nội dung không an toàn hay gửi khiếu nại bản quyền, hãy chọn kênh phù hợp bên dưới.',
    generalSupport: 'Hỗ trợ chung & Cộng đồng',
    privacyDmca: 'Quyền riêng tư, Xóa dữ liệu & DMCA',
    sendDirectTitle: 'Gửi yêu cầu trực tiếp',
    nameLabel: 'Tên của bạn',
    emailLabel: 'Email nhận phản hồi',
    topicLabel: 'Chủ đề',
    messageLabel: 'Nội dung chi tiết',
    messagePlaceholder: 'Mô tả điều bạn cần hỗ trợ hoặc phản ánh...',
    sendBtn: 'Gửi yêu cầu',
    topics: [
      'Hỗ trợ tài khoản & kỹ thuật',
      'Quyền riêng tư & Xóa dữ liệu',
      'Báo cáo an toàn / Quấy rối',
      'Khiếu nại bản quyền / DMCA',
      'Góp ý phát triển ANDRENNA',
    ],
    errMissing: 'Vui lòng nhập tên của bạn và nội dung cần trao đổi.',
    errEmail: 'Vui lòng nhập email liên hệ hợp lệ để chúng tôi phản hồi.',
    submittedPrefix: 'Yêu cầu mã',
    submittedSuffix:
      'đã được ghi nhận trên thiết bị của bạn. Đối với yêu cầu pháp lý khẩn cấp, vui lòng gửi thêm tới legal@andrenna.vn.',
  },
  footer: {
    tagline: 'ANDRENNA – Phát triển tại Việt Nam 🇻🇳',
    subtitle: 'Một không gian xã hội dành cho những người cùng tần số.',
    subnote: 'Không thuật toán gây nhiễu · Không lượt thích · Tôn trọng nhịp riêng.',
    about: 'Giới thiệu',
    contact: 'Liên hệ',
    legalHub: 'Trung tâm Pháp lý',
    terms: 'Điều khoản sử dụng',
    privacy: 'Chính sách quyền riêng tư',
    cookies: 'Chính sách Cookie',
    aiDisclosure: 'Thông tin sử dụng AI',
  },
};

const EN_PAGES: PageTranslations = {
  app: {
    loadingSpace: 'Opening your space...',
    difyFallbackNotice:
      'Connection to Dify.ai is temporarily interrupted; using safe fallback mode to keep your conversation flowing.',
    savedIntentReplyPrefix: 'I have saved your intent',
    savedIntentNotesLabel: 'with notes',
    savedIntentGreetingSuffix:
      'and your opening greeting:\n\nWhen a kindred member arrives or you invite a friend, this greeting and context will be ready to start a 1-1 chat right away.',
  },
  labels: {
    comfortTags: {
      'Ưu tiên nhắn tin': 'Text-first',
      'Thân thiện Khiếm thính': 'Deaf-friendly',
      'LGBTQ+': 'LGBTQ+',
      'Hướng nội / Yên tĩnh': 'Introvert / Quiet',
      'Nhịp độ chậm': 'Slow pace',
      'Cú đêm': 'Night owl',
      'Không gian an toàn': 'Safe space',
    },
    gender: {
      female: 'Female',
      male: 'Male',
      non_binary: 'Non-binary / Other',
      prefer_not_to_say: 'Prefer not to say',
    },
    presetCovers: {
      'cover-1': 'Morning Mist',
      'cover-2': 'Quiet Night',
      'cover-3': 'Raw Paper',
    },
    hoursSoon: 'expiring soon',
    hoursLeftPrefix: '',
    hoursLeftSuffix: 'h left',
    memberFallback: 'Member',
    youBadge: 'You',
    paceSlow: 'slow',
    paceGentle: 'gentle',
  },
  discover: {
    title: 'Signals',
    subtitle: '12-hour Signals · Share moments with photos, text, music, effects & stickers',
    postSignalBtn: 'Post Signal',
    stripAria: '12-hour Signals strip',
    createSignal: 'Create Signal',
    noSignalsYet: 'No signals yet',
    noMatchSearch: 'No signals match your search',
    emptyDesc:
      'Open the Signals Editor to share a 12-hour Signal with photos, text, gentle audio, filters, and stickers.',
    openEditorBtn: 'Open Signals Editor',
    allSignalsAria: 'All active Signals',
    showingCount: 'Showing Signals',
    deleteSignalAria: 'Delete this Signal',
    lightboxAria: 'View 12-hour Signal',
    signal12h: '12h Signal',
    replyPlaceholder: 'Send a gentle greeting from this Signal...',
    openingChat: 'Opening...',
    chat1on1: 'Chat 1-1',
    ownSignalHint: 'This is your Signal. Views and likes are never counted.',
    deleting: 'Deleting...',
    deleteSignalBtn: 'Delete Signal',
    directReason: 'Gentle hello from a 12-hour Signal.',
    closeAria: 'Close',
  },
  intents: {
    sectionLabel: 'Intent Connections',
    defaultHeading: 'People currently on your wavelength',
    noIntentDesc:
      'Chat with the AI Assistant so it understands your current mood or goal and suggests kindred peers.',
    paceLabel: 'Pace:',
    seekingLabel: 'Seeking',
    updateIntentBtn: 'Update Intent with AI',
    createIntentBtn: 'Create Intent with AI Assistant',
    loadingMatches: 'Looking for kindred connections...',
    emptyTitle: 'No Intent connections yet',
    emptyDesc: 'Talk with the AI Assistant to set an Intent and discover people who match your pace.',
    matchScoreSuffix: '% match',
    openingRoom: 'Opening room...',
    startChatBtn: 'Start 1-1 chat',
  },
  community: {
    tabCommunity: 'Community',
    tabRoleplay: 'Role-play',
    filteringPrefix: 'Filtering:',
    viewAll: 'View all',
    circles: [
      {
        title: 'Text-first Space',
        tag: 'Ưu tiên nhắn tin',
        note: 'No voice or video calls—just thoughtful written conversation at ease.',
      },
      {
        title: 'Deaf-friendly Circle',
        tag: 'Thân thiện Khiếm thính',
        note: '100% text-based communication, clear, equal, and calm.',
      },
      {
        title: 'LGBTQ+ Safe Corner',
        tag: 'LGBTQ+',
        note: 'Be yourself freely without needing to explain or defend.',
      },
      {
        title: 'Night Owl Companions',
        tag: 'Cú đêm',
        note: 'Gentle late-night check-ins while reading or working quietly.',
      },
    ],
    emptyMembersTitle: 'No members in this circle yet',
    emptyMembersDesc: 'Wait for more members to join or invite friends into this calm circle.',
    sessionsUnit: 'chats',
    bioFallback: 'Quiet soul who enjoys thoughtful text conversations.',
    connectReason: 'Connected from a Community circle.',
    opening: 'Opening...',
    chat1on1: 'Chat 1-1',
    backToScenariosAria: 'Back to scenarios',
    gentleRoleplayLabel: 'Gentle Role-play',
    respondingStatus: 'Responding gently...',
    draftPlaceholder: 'Write your practice reply...',
    sendAria: 'Send role-play reply',
    roleplayIntro:
      'Practice everyday conversations via text in a private, zero-judgment space before messaging someone for real.',
    startPracticeBtn: 'Start practicing',
    scenarios: [
      {
        id: 'boundary',
        title: 'Declining kindly when low on social battery',
        subtitle: 'Practice saying no gently without feeling guilty.',
        starter:
          "Let's practice together. Imagine a friend invites you to a crowded dinner while you're exhausted and want to stay home. How would you text your reply?",
      },
      {
        id: 'hello',
        title: 'Starting a 1-1 conversation naturally',
        subtitle: 'Practice breaking the ice softly without overthinking.',
        starter:
          "Let's take it slow. Suppose we just matched over warm tea and late-night books. Try sending any gentle first message you'd feel comfortable writing.",
      },
      {
        id: 'feelings',
        title: 'Sharing honest feelings calmly',
        subtitle: 'Put tiredness or loneliness into simple, steady words.',
        starter:
          'This is a safe rehearsal space. Suppose a trusted friend asks: "How has your week really been?" — answer as honestly as you like.',
      },
    ],
    roleplayPromptLang: 'English',
    roleplayFallback1: 'That felt both clear and thoughtful. How did writing that line feel for you?',
    roleplayFallback2: 'Thank you for practicing this scenario—your tone is warm and sincere.',
  },
  messages: {
    emptyTitle: 'No 1-1 conversations yet',
    emptyDesc: 'Tap a Signal or Intent card, or ask the AI Assistant to connect with a kindred peer.',
    listHeader: '1-1 Conversations',
    backToListAria: 'Back to chat list',
    closing: 'Closing...',
    closeSession: 'Close session',
    connectionContextLabel: 'Connection context & notes',
    icebreakerLabel: 'Gentle icebreaker · Calm pace',
    useIcebreakerBtn: 'Use this icebreaker',
    defaultIcebreaker: 'No rush at all—has any small moment made today feel calmer for you?',
    loadingMessages: 'Loading messages...',
    emptyMessages: 'Send a hello whenever you feel ready. Nobody rushes replies here.',
    composerPlaceholder: 'Write a gentle message...',
    sendAria: 'Send message',
  },
  profile: {
    title: 'Profile',
    subtitle: 'Your personal space on ANDRENNA · Minimal and private at your own pace',
    postSignalBtn: 'Post Signal',
    openSettingsBtn: 'Open Settings',
    coverAlt: 'Profile cover',
    hidePicker: 'Hide picker',
    chooseTheme: 'Choose cover & avatar',
    uploadCover: 'Upload cover',
    changeAvatarAria: 'Change avatar',
    avatarIconsLabel: 'Minimal Avatar Symbols',
    coverTemplatesLabel: 'Cover Presets & Alignment',
    posTop: 'Top',
    posCenter: 'Center',
    posBottom: 'Bottom',
    displayNamePlaceholder: 'Display name',
    handlePlaceholder: 'handle',
    saving: 'Saving...',
    saveChanges: 'Save changes',
    cancel: 'Cancel',
    editNameHandle: 'Edit name / @handle',
    sessionsLabel: 'chats',
    activeSignalsLabel: 'active Signals',
    bioTitle: 'Communication Bio',
    edit: 'Edit',
    bioPlaceholder: 'Share a few calm words about your interests or preferred pace...',
    save: 'Save',
    emptyBio: 'No bio yet — you can add a few gentle lines anytime.',
    comfortTagsTitle: 'Comfort Tags',
    comfortTagsDesc: 'Help the AI Assistant and kindred peers understand your communication boundaries',
    activeIntentTitle: 'Active Intent',
    noIntentMsg: 'No active Intent yet. Talk with the AI Assistant whenever you want to connect.',
    defaultIntentTopic: 'Gentle connection',
    mySignalsTitle: 'Your 12h Signals',
    viewList: 'View all',
    noSignals12h: 'You have not posted any Signals in the past 12 hours.',
    createNewSignalBtn: 'Create Signal',
    deleteSignalAria: 'Delete Signal',
    toastSaved: 'Changes saved',
    toastTags: 'Comfort tags updated',
    toastInfo: 'Profile updated',
    toastBio: 'Bio saved',
    toastAvatar: 'Avatar saved',
    toastCover: 'Cover saved',
    toastCoverPos: 'Cover position updated',
  },
  settingsFull: {
    savedToast: 'Settings saved',
    prefToast: 'Preference updated',
    accountSavedToast: 'Account info saved',
    tagsSavedToast: 'Comfort tags updated',
    firstName: 'First Name',
    lastName: 'Last Name',
    displayName: 'Display Name on ANDRENNA',
    displayNamePlaceholder: 'Name others see',
    handle: '@handle',
    birthDate: 'Date of birth',
    gender: 'Gender',
    fontSizeTitle: 'Text Size',
    fontSizeDesc: 'Slightly larger font for comfortable reading',
    fontDefault: 'Standard',
    fontLarge: 'Large',
    reduceMotionTitle: 'Reduce Motion',
    reduceMotionDesc: 'Disable transitions to reduce eye strain',
    signalSoundTitle: 'Soft Signal Audio',
    signalSoundDesc: 'Allow soft ambient music playback when viewing a Signal',
    privacyTitle: 'Communication Pace & Privacy',
    privacyDesc: 'Control how others see you and your default reply rhythm.',
    defaultPaceTitle: 'Default preferred reply pace',
    paceSlowLabel: 'Slow pace 12h–24h',
    paceGentleLabel: 'Gentle, no rush',
    paceOpenLabel: 'Open when free',
    intentMatchTitle: 'Include me in Intent Connections',
    intentMatchDesc: 'Allow the AI Assistant to match your open intent with kindred peers',
    signalRepliesTitle: 'Allow 1-1 greetings from 12h Signals',
    signalRepliesDesc: 'Viewers of your Signal can open a gentle private chat',
    showBirthDateTitle: 'Show date of birth on Profile',
    showBirthDateDesc: 'Hidden by default for maximum privacy',
    preferredTagsTitle: 'Preferred Comfort Tags',
    legalSectionTitle: 'Legal, Data & Sessions',
    legalSectionDesc: 'Data transparency and account session management.',
    consentAcceptedPrefix: 'You accepted',
    consentTerms: 'Terms',
    consentPrivacy: 'Privacy',
    consentAt: 'on',
    consentMissing: 'No acceptance recorded for the latest policy version.',
    btnLegalHub: 'Legal Center',
    btnPrivacyPolicy: 'Privacy Policy',
    btnDeleteAccount: 'Account & Data Deletion',
    btnContactSupport: 'Contact Support',
    replayGuideBtn: 'Replay Onboarding Guide',
    logoutBtn: 'Log Out',
  },
  authFull: {
    localModeBanner: 'Running in browser-local account mode.',
    verifyLoginTitle: 'Verify sign in',
    welcomeBackTitle: 'Welcome back',
    verifyLoginSubtitlePrefix: 'Enter the verification code sent to',
    loginSubtitle: 'Sign in to enter your private space on ANDRENNA.',
    otpCodeLabel: 'Verification code (6 digits)',
    verifying: 'Verifying...',
    verifyAndSignIn: 'Verify & Sign In',
    backToPassword: 'Back to password',
    emailLabel: 'Email',
    passwordLabel: 'Password',
    forgotPasswordLink: 'Forgot password?',
    passwordPlaceholder: 'Enter password',
    hidePasswordAria: 'Hide password',
    showPasswordAria: 'Show password',
    signingIn: 'Signing in...',
    signInBtn: 'Sign In',
    noAccountYet: "Don't have an account?",
    createNewAccountLink: 'Create account',
    forgotTitle: 'Reset password',
    forgotEmailDesc: 'Enter your registered email to receive a password reset code.',
    forgotCodeDescPrefix: 'Enter the 6-digit code sent to',
    yourEmailLabel: 'Your email',
    sendingCode: 'Sending code...',
    sendResetCodeBtn: 'Send reset code',
    newPasswordLabel: 'New password',
    min8Chars: 'Minimum 8 characters',
    min6Chars: 'Minimum 6 characters',
    confirmNewPasswordLabel: 'Confirm new password',
    reenterNewPassword: 'Re-enter new password',
    updating: 'Updating...',
    resetAndSignInBtn: 'Reset password & Sign In',
    backToSignIn: 'Back to Sign In',
    stepPrefix: 'Step',
    stepLabels: ['Account', 'Personal Info', 'Profile Setup', 'Verify Email'],
    createAccountTitle: 'Create account',
    step1Subtitle: 'Start gently with your name, email, and password.',
    lastNameLabel: 'Last name',
    firstNameLabel: 'First name',
    confirmPasswordLabel: 'Confirm password',
    reenterPassword: 'Re-enter password',
    consentPrefix: 'I have read and agree to the',
    termsLink: 'Terms of Use',
    andText: 'and',
    privacyLink: 'Privacy Policy',
    ofAndrenna: 'of ANDRENNA',
    checking: 'Checking...',
    continueBtn: 'Continue',
    alreadyHaveAccount: 'Already have an account?',
    signInLink: 'Sign In',
    personalInfoTitle: 'Personal Info',
    step2Subtitle: 'Just basic details to keep our community age-appropriate.',
    birthDateLabel: 'Date of birth (DD / MM / YYYY)',
    dayPlaceholder: 'Day',
    monthPlaceholder: 'Month',
    yearPlaceholder: 'Year',
    genderLabel: 'Gender',
    backBtn: 'Back',
    profileSetupTitle: 'Profile Setup',
    step3Subtitle: 'Choose or upload your avatar and cover photo, preview before continuing.',
    profilePreviewSub: 'Profile preview',
    avatarLabel: 'Avatar',
    uploadPhoto: 'Upload photo',
    zoomAvatar: 'Zoom avatar',
    coverPhotoLabel: 'Cover photo',
    uploadCover: 'Upload cover',
    alignPosition: 'Position:',
    posTop: 'Top',
    posCenter: 'Center',
    posBottom: 'Bottom',
    sendingVerifyCode: 'Sending verification code...',
    continueEmailOtp: 'Continue to Email Verification',
    finishAndEnter: 'Finish & Enter ANDRENNA',
    verifyEmailTitle: 'Verify Email',
    otpSentPrefix: 'ANDRENNA sent a 6-digit OTP code to',
    otpSentSuffix: 'Check your inbox (including Spam) and enter it below.',
    confirming: 'Confirming...',
    confirmAndEnter: 'Verify & Enter ANDRENNA',
    changeEmail: 'Use another email',
    resendAfterPrefix: 'Resend',
    resendOtp: 'Resend OTP',
    errInvalidEmail: 'Please enter a valid email address.',
    errFullName: 'Please enter both first and last name.',
    errPassMinPrefix: 'Password must be at least',
    errPassMismatch: 'Passwords do not match.',
    errConsentRequired: 'Please accept the Terms of Use and Privacy Policy to continue.',
    errDuplicateEmail: 'This email is already registered. Try signing in instead.',
    errBirthInvalid: 'Please enter a valid date of birth (minimum age 13).',
    errBirthNotExist: 'This calendar date does not exist.',
    errOtp6Digits: 'Please enter the full 6-digit code.',
    localForgotNote:
      'In local browser mode, please create a new account or sign in with your saved password.',
  },
  drawers: {
    titles: {
      'short-signal': '12-hour Signal',
      'small-group': 'Small Kindred Rooms',
      'slow-letter': 'Slow Letters · No Rush',
      'saved-space': 'Saved Space & Inspiration',
    },
    closeAria: 'Close drawer',
    emptyRoom: 'The room is peaceful right now. Leave a gentle note anytime.',
    roomPlaceholder: 'Write a gentle note to the room...',
    sendRoomAria: 'Send message to room',
    slowLetterIntro:
      'Slow letters are for thoughts that deserve more space than quick chat—no pressure to reply quickly.',
    letterTitlePlaceholder: 'Letter title (e.g., For a quiet rainy evening)',
    moodOptions: ['Gentle', 'Reflective', 'Seeking connection', 'Need listening'],
    paceOptions: ['Slow pace 12h–24h', 'No rush to reply', 'Just to read and feel understood'],
    letterContentPlaceholder: 'Write what you want to share at a calm pace...',
    sendLetterBtn: 'Send Slow Letter',
    recentLettersCount: 'Recent letters',
    noLetters: 'No slow letters sent yet.',
    savedSpaceIntro:
      'Save intents, aesthetic inspirations, notes, or images to reference during chats or collaborations.',
    spaceTitlePlaceholder: 'Title (e.g., Minimalist palette / Collab idea)',
    spaceContentPlaceholder: 'Short note, inspiration, or criteria to keep...',
    changeImage: 'Change image',
    addImage: 'Add image',
    saveToSpaceBtn: 'Save to space',
    savedCount: 'Saved',
    noSavedItems: 'Nothing saved yet. Add notes or images here anytime.',
    deleteSavedAria: 'Delete saved item',
  },
  storiesEditor: {
    subtitle: 'Add photos, text, audio, filters & stickers · Auto-expires after 12 hours',
    resetBtn: 'Reset',
    closeAria: 'Close Signals Editor',
    dragHint: 'Drag text or stickers directly on the canvas to position them',
    textLayerPrefix: 'Text:',
    stickerPrefix: 'Sticker:',
    deleteLayerAria: 'Delete selected layer',
    tabs: { media: 'Media & Bg', text: 'Text', music: 'Music', effects: 'Effects', stickers: 'Stickers' },
    uploadBgTitle: 'Photo from device',
    changePhoto: 'Change photo',
    uploadPhoto: 'Upload photo',
    removePhoto: 'Remove photo',
    orChooseBackdrop: 'Or choose a minimal backdrop',
    signalSymbolTitle: '12h Signal symbol',
    addTextTitle: 'Add text onto your Signal',
    textPlaceholder: 'e.g., A quiet evening with warm tea...',
    fontStyleLabel: 'Font style',
    styles: { clean: 'Modern', serif: 'Poetic', mono: 'Mono', highlight: 'Highlight' },
    sizeColorLabel: 'Size & Color',
    sizes: { sm: 'Small', md: 'Medium', lg: 'Large' },
    addTextBtn: 'Add text layer',
    addedTextLayers: 'Added text layers',
    musicTitle: 'Calm background music',
    uploadAudio: 'Upload audio',
    stopMusic: 'Stop audio',
    filtersTitle: 'Color filters & mood',
    particlesTitle: 'Atmospheric particles',
    moodStickersTitle: 'Mood icons',
    stampStickersTitle: 'Communication pace stamps',
    captionLabel: 'Caption for 12h Signal',
    captionPlaceholder: 'Share a gentle note along with this Signal (optional)...',
    musicFooterPrefix: 'Audio:',
    textCountUnit: 'text',
    stickerCountUnit: 'stickers',
    cancel: 'Cancel',
    publishing: 'Publishing...',
    publishBtn: 'Publish 12h Signal',
  },
  onboarding: {
    headerPrefix: 'First-time Guide',
    skip: 'Skip',
    helloPrefix: 'Hello',
    stepPrefix: 'Step',
    back: 'Back',
    skipGuide: 'Skip guide',
    startExplore: 'Start exploring',
    next: 'Next',
    steps: [
      {
        step: '01',
        title: 'Welcome to ANDRENNA',
        description:
          'A minimal, private social space with no likes or follower counts. Every connection happens calmly through text at your own rhythm.',
      },
      {
        step: '02',
        title: '12h Signals & Community',
        description:
          'Share short Signals with photos, text, music, or stickers that fade gently after 12 hours, and join safe Community circles.',
      },
      {
        step: '03',
        title: 'Intent & Kindred Matching',
        description:
          'Skip awkward bios. Tell ANDRENNA what you are seeking or feeling—Intent Graph suggests kindred people ready for calm 1-1 chats.',
      },
      {
        step: '04',
        title: 'Role-play & AI Assistant',
        description:
          'Talk anytime with the AI Assistant in your chosen language, or practice everyday chats safely through Role-play scenarios.',
      },
    ],
  },
  reconsent: {
    title: 'Updated Terms & Privacy Confirmation',
    introPrefix: 'Hi',
    introSuffix:
      'to continue using ANDRENNA with full data transparency, please review and accept our current Terms and Privacy Policy.',
    errRequired: 'Please check the box agreeing to the Terms of Use and Privacy Policy to continue.',
    saving: 'Saving confirmation...',
    acceptBtn: 'Agree and continue',
    logoutBtn: 'Log Out',
  },
  legal: {
    allDocsBtn: 'All legal documents',
    backBtn: 'Back',
    tabHub: 'Legal Center',
    tabAbout: 'About',
    tabContact: 'Contact',
    hubBadge: 'ANDRENNA · Legal Center · Version 1.0.0',
    hubTitle: 'Legal Center & Privacy',
    hubDesc:
      'All 10 policies governing how ANDRENNA operates a minimal social platform, protects personal data, and uses AI responsibly.',
    draftTitle: 'Transparency Notice',
    draftBadge: 'Counsel review pending',
    draftDesc:
      'These documents reflect the real technical architecture of ANDRENNA built in Vietnam.',
    docsSidebarTitle: '10 Legal Documents',
    versionPrefix: 'Version',
    updatedPrefix: 'Updated',
    aboutTagline: 'ANDRENNA – Built in Vietnam 🇻🇳',
    aboutTitle: 'A social space for people on the same wavelength.',
    aboutDesc:
      'ANDRENNA is designed and built in Vietnam to offer a calm, minimal online sanctuary for thoughtful people.',
    aboutCards: [
      {
        badge: '01 · Zero Noise',
        title: 'No addictive algorithms',
        desc: 'No like counters, no public leaderboards, and no infinite scroll. You stay in control of your pace.',
      },
      {
        badge: '02 · Inclusive & Safe',
        title: 'Natural text-first connection',
        desc: 'Welcoming introverts, LGBTQ+ members, and Deaf or mute users who connect naturally through text and safe Role-play.',
      },
      {
        badge: '03 · AI Intent Graph',
        title: 'Match by genuine intent',
        desc: 'Our AI Assistant listens to what you seek right now instead of matching by looks or popularity.',
      },
      {
        badge: '04 · Data Transparency',
        title: 'Privacy respected first',
        desc: 'Built around strong personal data protection. You always control your legal consent and deletion rights.',
      },
    ],
    contactTagline: 'Contact ANDRENNA · Built in Vietnam 🇻🇳',
    contactTitle: 'We are here to listen',
    contactDesc:
      'Whether you need account help, want to exercise data deletion rights, report unsafe behavior, or submit a copyright notice, reach us below.',
    generalSupport: 'General & Community Support',
    privacyDmca: 'Privacy, Data Deletion & DMCA',
    sendDirectTitle: 'Send a direct inquiry',
    nameLabel: 'Your name',
    emailLabel: 'Reply email',
    topicLabel: 'Topic',
    messageLabel: 'Details',
    messagePlaceholder: 'Describe how we can help...',
    sendBtn: 'Submit inquiry',
    topics: [
      'Account & technical support',
      'Privacy & Data deletion',
      'Safety / Harassment report',
      'Copyright / DMCA claim',
      'Product feedback for ANDRENNA',
    ],
    errMissing: 'Please enter your name and message details.',
    errEmail: 'Please enter a valid contact email.',
    submittedPrefix: 'Ticket',
    submittedSuffix:
      'has been recorded locally. For urgent legal requests, please also email legal@andrenna.vn.',
  },
  footer: {
    tagline: 'ANDRENNA – Built in Vietnam 🇻🇳',
    subtitle: 'A social space for people on the same wavelength.',
    subnote: 'No noisy algorithms · No like counters · Respecting your pace.',
    about: 'About',
    contact: 'Contact',
    legalHub: 'Legal Center',
    terms: 'Terms of Use',
    privacy: 'Privacy Policy',
    cookies: 'Cookie Policy',
    aiDisclosure: 'AI Disclosure',
  },
};

const ES_PAGES: PageTranslations = {
  ...EN_PAGES,
  app: {
    loadingSpace: 'Abriendo tu espacio...',
    difyFallbackNotice:
      'La conexión con Dify.ai está temporalmente interrumpida; usando respuesta segura de respaldo.',
    savedIntentReplyPrefix: 'He guardado tu intención',
    savedIntentNotesLabel: 'con notas',
    savedIntentGreetingSuffix:
      'y tu saludo inicial:\n\nCuando llegue alguien afín o invites a un amigo, este contexto estará listo para iniciar un chat 1 a 1.',
  },
  labels: {
    comfortTags: {
      'Ưu tiên nhắn tin': 'Solo texto',
      'Thân thiện Khiếm thính': 'Accesible Sordos',
      'LGBTQ+': 'LGBTQ+',
      'Hướng nội / Yên tĩnh': 'Introvertido / Calma',
      'Nhịp độ chậm': 'Ritmo lento',
      'Cú đêm': 'Nocturno',
      'Không gian an toàn': 'Espacio seguro',
    },
    gender: {
      female: 'Femenino',
      male: 'Masculino',
      non_binary: 'No binario / Otro',
      prefer_not_to_say: 'Prefiero no decir',
    },
    presetCovers: {
      'cover-1': 'Niebla suave',
      'cover-2': 'Noche tranquila',
      'cover-3': 'Papel puro',
    },
    hoursSoon: 'por expirar',
    hoursLeftPrefix: 'quedan ',
    hoursLeftSuffix: ' h',
    memberFallback: 'Miembro',
    youBadge: 'Tú',
    paceSlow: 'lento',
    paceGentle: 'suave',
  },
  discover: {
    ...EN_PAGES.discover,
    title: 'Señales',
    subtitle: 'Señales de 12 horas · Comparte momentos con fotos, texto, música, efectos y stickers',
    postSignalBtn: 'Publicar Señal',
    createSignal: 'Crear Señal',
    noSignalsYet: 'Aún no hay señales',
    noMatchSearch: 'No hay señales que coincidan',
    openEditorBtn: 'Abrir Editor de Señales',
    showingCount: 'Señales activas',
    signal12h: 'Señal 12h',
    replyPlaceholder: 'Envía un saludo suave desde esta Señal...',
    openingChat: 'Abriendo...',
    chat1on1: 'Chat 1-1',
    ownSignalHint: 'Esta es tu Señal. Sin conteo de vistas ni likes.',
    deleting: 'Eliminando...',
    deleteSignalBtn: 'Eliminar Señal',
    closeAria: 'Cerrar',
  },
  intents: {
    ...EN_PAGES.intents,
    sectionLabel: 'Conexiones por Intención',
    defaultHeading: 'Personas en tu misma sintonía',
    noIntentDesc: 'Habla con el Asistente IA para que comprenda tu momento y sugiera personas afines.',
    paceLabel: 'Ritmo:',
    seekingLabel: 'Buscando',
    updateIntentBtn: 'Actualizar Intención con IA',
    createIntentBtn: 'Crear Intención con Asistente IA',
    loadingMatches: 'Buscando conexiones afines...',
    emptyTitle: 'Sin conexiones aún',
    emptyDesc: 'Conversa con el Asistente IA para definir tu intención.',
    matchScoreSuffix: '% afinidad',
    openingRoom: 'Abriendo sala...',
    startChatBtn: 'Iniciar chat 1-1',
  },
  community: {
    ...EN_PAGES.community,
    tabCommunity: 'Comunidad',
    tabRoleplay: 'Role-play',
    filteringPrefix: 'Filtrando:',
    viewAll: 'Ver todo',
    circles: [
      {
        title: 'Espacio de Texto',
        tag: 'Ưu tiên nhắn tin',
        note: 'Sin llamadas ni video; solo conversaciones escritas con calma.',
      },
      {
        title: 'Accesible para Sordos',
        tag: 'Thân thiện Khiếm thính',
        note: 'Comunicación 100% por texto, clara y tranquila.',
      },
      {
        title: 'Rincón Seguro LGBTQ+',
        tag: 'LGBTQ+',
        note: 'Sé tú mismo con total libertad y respeto.',
      },
      {
        title: 'Nocturnos en Calma',
        tag: 'Cú đêm',
        note: 'Mensajes tranquilos por la noche mientras lees o trabajas.',
      },
    ],
    sessionsUnit: 'chats',
    opening: 'Abriendo...',
    chat1on1: 'Chat 1-1',
    gentleRoleplayLabel: 'Role-play suave',
    respondingStatus: 'Respondiendo con calma...',
    draftPlaceholder: 'Escribe tu respuesta de práctica...',
    startPracticeBtn: 'Empezar práctica',
    roleplayPromptLang: 'Español',
  },
  messages: {
    ...EN_PAGES.messages,
    emptyTitle: 'Aún no hay chats 1-1',
    emptyDesc: 'Toca una Señal o tarjeta de Intención para conectar con alguien afín.',
    listHeader: 'Conversaciones 1-1',
    closing: 'Cerrando...',
    closeSession: 'Cerrar sesión',
    connectionContextLabel: 'Contexto y notas',
    icebreakerLabel: 'Sugerencia inicial · Ritmo suave',
    useIcebreakerBtn: 'Usar esta frase',
    loadingMessages: 'Cargando mensajes...',
    emptyMessages: 'Envía un saludo cuando te sientas listo.',
    composerPlaceholder: 'Escribe un mensaje tranquilo...',
  },
  profile: {
    ...EN_PAGES.profile,
    title: 'Perfil',
    subtitle: 'Tu espacio personal en ANDRENNA · Minimalista y privado',
    postSignalBtn: 'Publicar Señal',
    openSettingsBtn: 'Abrir Ajustes',
    bioTitle: 'Bio de comunicación',
    edit: 'Editar',
    save: 'Guardar',
    cancel: 'Cancelar',
    comfortTagsTitle: 'Etiquetas de comodidad',
    activeIntentTitle: 'Intención activa',
    mySignalsTitle: 'Tus Señales 12h',
    viewList: 'Ver todo',
    createNewSignalBtn: 'Crear Señal',
    toastSaved: 'Cambios guardados',
  },
  settingsFull: {
    ...EN_PAGES.settingsFull,
    firstName: 'Nombre',
    lastName: 'Apellido',
    displayName: 'Nombre visible en ANDRENNA',
    birthDate: 'Fecha de nacimiento',
    gender: 'Género',
    fontSizeTitle: 'Tamaño de texto',
    fontDefault: 'Estándar',
    fontLarge: 'Grande',
    reduceMotionTitle: 'Reducir movimiento',
    signalSoundTitle: 'Audio suave en Señales',
    privacyTitle: 'Ritmo de comunicación y Privacidad',
    defaultPaceTitle: 'Ritmo de respuesta preferido',
    paceSlowLabel: 'Ritmo lento 12h–24h',
    paceGentleLabel: 'Suave, sin prisa',
    paceOpenLabel: 'Abierto cuando pueda',
    legalSectionTitle: 'Legal, Datos y Sesiones',
    btnLegalHub: 'Centro Legal',
    btnPrivacyPolicy: 'Política de Privacidad',
    btnDeleteAccount: 'Eliminar cuenta y datos',
    btnContactSupport: 'Contactar soporte',
    replayGuideBtn: 'Ver guía nuevamente',
    logoutBtn: 'Cerrar sesión',
  },
  authFull: {
    ...EN_PAGES.authFull,
    welcomeBackTitle: 'Bienvenido de nuevo',
    loginSubtitle: 'Inicia sesión para entrar en tu espacio privado.',
    passwordLabel: 'Contraseña',
    forgotPasswordLink: '¿Olvidaste tu contraseña?',
    signInBtn: 'Iniciar sesión',
    createNewAccountLink: 'Crear cuenta nueva',
    createAccountTitle: 'Crear cuenta',
    continueBtn: 'Continuar',
    backBtn: 'Atrás',
    finishAndEnter: 'Finalizar y entrar',
  },
  drawers: {
    ...EN_PAGES.drawers,
    titles: {
      'short-signal': 'Señal de 12 horas',
      'small-group': 'Salas Pequeñas Afines',
      'slow-letter': 'Cartas Lentas sin Prisa',
      'saved-space': 'Espacio e Ideas Guardadas',
    },
    sendLetterBtn: 'Enviar Carta Lenta',
    saveToSpaceBtn: 'Guardar en espacio',
  },
  storiesEditor: {
    ...EN_PAGES.storiesEditor,
    tabs: { media: 'Fondo', text: 'Texto', music: 'Música', effects: 'Efectos', stickers: 'Stickers' },
    publishBtn: 'Publicar Señal 12h',
    cancel: 'Cancelar',
  },
  onboarding: {
    ...EN_PAGES.onboarding,
    skip: 'Saltar',
    back: 'Atrás',
    next: 'Siguiente',
    startExplore: 'Empezar a explorar',
  },
  reconsent: {
    ...EN_PAGES.reconsent,
    title: 'Confirmación de Términos y Privacidad',
    acceptBtn: 'Aceptar y continuar',
    logoutBtn: 'Cerrar sesión',
  },
  legal: {
    ...EN_PAGES.legal,
    tabHub: 'Centro Legal',
    tabAbout: 'Acerca de',
    tabContact: 'Contacto',
    backBtn: 'Volver',
    sendBtn: 'Enviar consulta',
  },
  footer: {
    tagline: 'ANDRENNA – Creado en Vietnam 🇻🇳',
    subtitle: 'Un espacio social para personas en la misma sintonía.',
    subnote: 'Sin algoritmos ruidosos · Sin conteo de likes.',
    about: 'Acerca de',
    contact: 'Contacto',
    legalHub: 'Centro Legal',
    terms: 'Términos de uso',
    privacy: 'Privacidad',
    cookies: 'Cookies',
    aiDisclosure: 'Uso de IA',
  },
};

const CN_PAGES: PageTranslations = {
  ...EN_PAGES,
  app: {
    loadingSpace: '正在打开你的专属空间...',
    difyFallbackNotice: '与 Dify.ai 的连接暂时中断，系统已切换至本地安全模式以保持对话连续。',
    savedIntentReplyPrefix: '我已记录你的意图',
    savedIntentNotesLabel: '及偏好说明',
    savedIntentGreetingSuffix:
      '与开场问候：\n\n当同频伙伴出现或你邀请朋友加入时，这段问候与背景会随时准备好开启 1 对 1 对话。',
  },
  labels: {
    comfortTags: {
      'Ưu tiên nhắn tin': '文字优先',
      'Thân thiện Khiếm thính': '听障友好',
      'LGBTQ+': 'LGBTQ+',
      'Hướng nội / Yên tĩnh': '内向 / 安静',
      'Nhịp độ chậm': '慢节奏',
      'Cú đêm': '夜猫子',
      'Không gian an toàn': '安全空间',
    },
    gender: {
      female: '女性',
      male: '男性',
      non_binary: '非二元 / 其他',
      prefer_not_to_say: '不愿透露',
    },
    presetCovers: {
      'cover-1': '晨雾',
      'cover-2': '静夜',
      'cover-3': '素纸',
    },
    hoursSoon: '即将过期',
    hoursLeftPrefix: '剩余 ',
    hoursLeftSuffix: ' 小时',
    memberFallback: '成员',
    youBadge: '你',
    paceSlow: '慢节奏',
    paceGentle: '柔和',
  },
  discover: {
    ...EN_PAGES.discover,
    title: '信号 Signals',
    subtitle: '12 小时轻信号 · 分享图片、文字、轻音乐、滤镜与贴纸瞬间',
    postSignalBtn: '发布信号',
    createSignal: '创建信号',
    noSignalsYet: '暂无信号',
    noMatchSearch: '没有匹配的信号',
    emptyDesc: '打开信号编辑器，用文字、照片、音乐和贴纸发布一条 12 小时后自动消失的信号。',
    openEditorBtn: '打开信号编辑器',
    showingCount: '当前展示信号',
    signal12h: '12小时信号',
    replyPlaceholder: '从这条信号发出柔和的问候...',
    openingChat: '打开中...',
    chat1on1: '1对1 私聊',
    ownSignalHint: '这是你的信号。这里不统计浏览数或点赞数。',
    deleting: '删除中...',
    deleteSignalBtn: '删除信号',
    closeAria: '关闭',
  },
  intents: {
    ...EN_PAGES.intents,
    sectionLabel: '意图连接',
    defaultHeading: '此刻与你同频的人',
    noIntentDesc: '与 AI 助手聊聊你当下的想法或心情，系统会为你寻找同频伙伴。',
    paceLabel: '节奏：',
    seekingLabel: '正在寻找',
    updateIntentBtn: '与 AI 更新意图',
    createIntentBtn: '与 AI 助手创建意图',
    loadingMatches: '正在寻找同频连接...',
    emptyTitle: '暂无意图连接',
    emptyDesc: '先与 AI 助手聊几句，设定意图后即可发现同频伙伴。',
    matchScoreSuffix: '% 契合',
    openingRoom: '打开对话中...',
    startChatBtn: '开始 1 对 1 对话',
  },
  community: {
    ...EN_PAGES.community,
    tabCommunity: '社区圈子',
    tabRoleplay: '情景练习',
    filteringPrefix: '筛选：',
    viewAll: '查看全部',
    circles: [
      { title: '纯文字安静角', tag: 'Ưu tiên nhắn tin', note: '无语音或视频打扰，专注文字倾听。' },
      { title: '听障友好社区', tag: 'Thân thiện Khiếm thính', note: '全文字交流，清晰、平等、温和。' },
      { title: 'LGBTQ+ 安全角落', tag: 'LGBTQ+', note: '自在地做自己，无需解释或防备。' },
      { title: '夜猫子陪伴', tag: 'Cú đêm', note: '深夜阅读或工作时的轻声问候。' },
    ],
    emptyMembersTitle: '该圈子暂无其他成员',
    emptyMembersDesc: '请稍等新伙伴加入或邀请朋友一起来。',
    sessionsUnit: '次对话',
    bioFallback: '喜欢安静与文字交流的伙伴。',
    opening: '打开中...',
    chat1on1: '1对1 私聊',
    gentleRoleplayLabel: '柔和情景练习',
    respondingStatus: '正在温柔回应...',
    draftPlaceholder: '写下你的练习回复...',
    roleplayIntro: '在真实开启对话前，于无压力的私密空间练习日常文字交流。',
    startPracticeBtn: '开始练习',
    scenarios: [
      {
        id: 'boundary',
        title: '社交电量不足时温和婉拒',
        subtitle: '练习轻松礼貌地说“不”，而不感到内疚。',
        starter: '我们来练习一下：假如朋友约你去人很多的聚餐，但你很累想在家休息，你会怎么发消息婉拒？',
      },
      {
        id: 'hello',
        title: '自然地开启 1 对 1 问候',
        subtitle: '练习不纠结、不尴尬的柔和开场白。',
        starter: '慢慢来。假设我们因为都喜欢热茶和深夜阅读而匹配，试着发一句你觉得自在的开场白吧。',
      },
      {
        id: 'feelings',
        title: '平静地表达真实感受',
        subtitle: '用简单温和的话说出疲惫或孤单。',
        starter: '这里是安全的练习区。假如信任的朋友问你：“这周过得还好吗？”——随心回答就好。',
      },
    ],
    roleplayPromptLang: '简体中文',
  },
  messages: {
    ...EN_PAGES.messages,
    emptyTitle: '暂无 1 对 1 对话',
    emptyDesc: '点击信号或意图卡片，或让 AI 助手为你连接同频伙伴。',
    listHeader: '1 对 1 对话',
    closing: '关闭中...',
    closeSession: '结束对话',
    connectionContextLabel: '连接背景与备注',
    icebreakerLabel: '柔和破冰 · 慢节奏',
    useIcebreakerBtn: '使用此开场白',
    defaultIcebreaker: '不必着急——今天有什么让你觉得轻松的小瞬间吗？',
    loadingMessages: '加载消息中...',
    emptyMessages: '准备好时随时打声招呼，这里没人催促回复。',
    composerPlaceholder: '写下柔和的消息...',
  },
  profile: {
    ...EN_PAGES.profile,
    title: '个人主页',
    subtitle: '你在 ANDRENNA 的专属极简空间',
    postSignalBtn: '发布信号',
    openSettingsBtn: '打开设置',
    hidePicker: '收起样式',
    chooseTheme: '选择封面与头像',
    uploadCover: '上传封面',
    displayNamePlaceholder: '显示名称',
    saving: '保存中...',
    saveChanges: '保存修改',
    cancel: '取消',
    editNameHandle: '修改昵称 / @handle',
    sessionsLabel: '次对话',
    activeSignalsLabel: '条活跃信号',
    bioTitle: '交流简介',
    edit: '编辑',
    save: '保存',
    comfortTagsTitle: '舒适标签',
    activeIntentTitle: '当前意图',
    mySignalsTitle: '我的 12 小时信号',
    viewList: '查看全部',
    createNewSignalBtn: '创建新信号',
    toastSaved: '已保存修改',
  },
  settingsFull: {
    ...EN_PAGES.settingsFull,
    firstName: '名',
    lastName: '姓',
    displayName: '显示名称',
    handle: '@handle',
    birthDate: '出生日期',
    gender: '性别',
    fontSizeTitle: '字体大小',
    fontDefault: '标准',
    fontLarge: '大号',
    reduceMotionTitle: '减少动画效果',
    signalSoundTitle: '信号轻音乐自动播放',
    privacyTitle: '沟通节奏与隐私',
    defaultPaceTitle: '默认回复节奏偏好',
    paceSlowLabel: '慢节奏 12–24 小时',
    paceGentleLabel: '柔和、不催回复',
    paceOpenLabel: '空闲时自由交流',
    intentMatchTitle: '在意图连接中展示我',
    signalRepliesTitle: '接收来自 12h 信号的私聊问候',
    showBirthDateTitle: '在个人主页显示生日',
    preferredTagsTitle: '偏好舒适标签',
    legalSectionTitle: '法律条款、数据与登录会话',
    btnLegalHub: '法律中心',
    btnPrivacyPolicy: '隐私政策',
    btnDeleteAccount: '账号与数据删除',
    btnContactSupport: '联系支持',
    replayGuideBtn: '重新查看引导',
    logoutBtn: '退出登录',
  },
  authFull: {
    ...EN_PAGES.authFull,
    welcomeBackTitle: '欢迎回来',
    loginSubtitle: '登录进入你的 ANDRENNA 私密空间。',
    passwordLabel: '密码',
    forgotPasswordLink: '忘记密码？',
    signInBtn: '登录',
    createNewAccountLink: '创建新账号',
    createAccountTitle: '创建账号',
    continueBtn: '继续',
    backBtn: '返回',
    finishAndEnter: '完成并进入 ANDRENNA',
    stepLabels: ['创建账号', '基本信息', '主页设置', '验证邮箱'],
  },
  drawers: {
    ...EN_PAGES.drawers,
    titles: {
      'short-signal': '12 小时短信号',
      'small-group': '同频轻小组房间',
      'slow-letter': '不急的慢信箱',
      'saved-space': '收藏空间与灵感',
    },
    sendLetterBtn: '寄出慢信',
    saveToSpaceBtn: '保存到空间',
  },
  storiesEditor: {
    ...EN_PAGES.storiesEditor,
    tabs: { media: '图片与背景', text: '文字', music: '音乐', effects: '滤镜', stickers: '贴纸' },
    publishBtn: '发布 12h 信号',
    cancel: '取消',
  },
  onboarding: {
    ...EN_PAGES.onboarding,
    skip: '跳过',
    back: '上一步',
    next: '下一步',
    startExplore: '开始探索',
  },
  reconsent: {
    ...EN_PAGES.reconsent,
    title: '条款与隐私政策确认',
    acceptBtn: '同意并继续',
    logoutBtn: '退出登录',
  },
  legal: {
    ...EN_PAGES.legal,
    tabHub: '法律中心',
    tabAbout: '关于我们',
    tabContact: '联系我们',
    backBtn: '返回',
    sendBtn: '提交请求',
  },
  footer: {
    tagline: 'ANDRENNA – 源自越南开发 🇻🇳',
    subtitle: '为同频的人而设的安静社交空间。',
    subnote: '无噪音算法 · 无点赞数 · 尊重个人节奏。',
    about: '关于',
    contact: '联系',
    legalHub: '法律中心',
    terms: '使用条款',
    privacy: '隐私政策',
    cookies: 'Cookie 政策',
    aiDisclosure: 'AI 使用说明',
  },
};

const JP_PAGES: PageTranslations = {
  ...EN_PAGES,
  app: {
    loadingSpace: 'あなたの空間を開いています...',
    difyFallbackNotice:
      'Dify.ai への接続が一時中断されたため、会話維持のためローカルセーフモードを使用しています。',
    savedIntentReplyPrefix: '意図を保存しました',
    savedIntentNotesLabel: '（メモ付き）',
    savedIntentGreetingSuffix:
      'と最初の挨拶を保存しました。\n\n同じ波長の人が訪れたとき、すぐに1対1チャットを始められます。',
  },
  labels: {
    comfortTags: {
      'Ưu tiên nhắn tin': 'テキスト優先',
      'Thân thiện Khiếm thính': '聴覚障害フレンドリー',
      'LGBTQ+': 'LGBTQ+',
      'Hướng nội / Yên tĩnh': '内向的 / 静か',
      'Nhịp độ chậm': 'ゆっくりペース',
      'Cú đêm': '夜型',
      'Không gian an toàn': '安心できる空間',
    },
    gender: {
      female: '女性',
      male: '男性',
      non_binary: 'ノンバイナリー / その他',
      prefer_not_to_say: '回答しない',
    },
    presetCovers: {
      'cover-1': '朝霧',
      'cover-2': '静かな夜',
      'cover-3': '素紙',
    },
    hoursSoon: 'まもなく終了',
    hoursLeftPrefix: '残り ',
    hoursLeftSuffix: ' 時間',
    memberFallback: 'メンバー',
    youBadge: 'あなた',
    paceSlow: 'ゆっくり',
    paceGentle: '穏やか',
  },
  discover: {
    ...EN_PAGES.discover,
    title: 'シグナル',
    subtitle: '12時間シグナル · 写真・文字・音楽・エフェクト・ステッカーで瞬間を共有',
    postSignalBtn: 'シグナル投稿',
    createSignal: 'シグナル作成',
    noSignalsYet: 'シグナルはまだありません',
    noMatchSearch: '一致するシグナルが見つかりません',
    openEditorBtn: 'エディターを開く',
    showingCount: '表示中のシグナル',
    signal12h: '12時間シグナル',
    replyPlaceholder: 'このシグナルから優しく挨拶を送る...',
    openingChat: '開いています...',
    chat1on1: '1対1チャット',
    ownSignalHint: 'あなたのシグナルです。閲覧数やいいねは計測されません。',
    deleting: '削除中...',
    deleteSignalBtn: 'シグナル削除',
    closeAria: '閉じる',
  },
  intents: {
    ...EN_PAGES.intents,
    sectionLabel: 'インテント接続',
    defaultHeading: '今あなたと波長が合う人たち',
    noIntentDesc: 'AIアシスタントに今の気分や目的を伝えると、合う人をおすすめします。',
    paceLabel: 'ペース：',
    seekingLabel: '求めているもの',
    updateIntentBtn: 'AIとインテントを更新',
    createIntentBtn: 'AIとインテントを作成',
    loadingMatches: 'つながりを探しています...',
    emptyTitle: 'まだインテント接続がありません',
    emptyDesc: 'AIアシスタントと少し話してインテントを作成しましょう。',
    matchScoreSuffix: '% 相性',
    openingRoom: 'ルーム作成中...',
    startChatBtn: '1対1チャットを始める',
  },
  community: {
    ...EN_PAGES.community,
    tabCommunity: 'コミュニティ',
    tabRoleplay: 'ロールプレイ',
    filteringPrefix: '絞り込み：',
    viewAll: 'すべて表示',
    circles: [
      { title: 'テキスト優先空間', tag: 'Ưu tiên nhắn tin', note: '通話やビデオなし。文字だけで心地よく。' },
      { title: '聴覚障害フレンドリー', tag: 'Thân thiện Khiếm thính', note: '100%テキスト中心で、わかりやすく対等に。' },
      { title: 'LGBTQ+ セーフスペース', tag: 'LGBTQ+', note: '説明不要で自分らしくいられる場所。' },
      { title: '夜更かし仲間', tag: 'Cú đêm', note: '深夜の読書や作業の合間に穏やかなチェックイン。' },
    ],
    sessionsUnit: '件の会話',
    opening: '開いています...',
    chat1on1: '1対1チャット',
    gentleRoleplayLabel: '穏やかなロールプレイ',
    respondingStatus: '優しく返信を作成中...',
    draftPlaceholder: '練習メッセージを入力...',
    startPracticeBtn: '練習を始める',
    roleplayPromptLang: '日本語',
  },
  messages: {
    ...EN_PAGES.messages,
    emptyTitle: '1対1の会話はまだありません',
    emptyDesc: 'シグナルやインテントカードから、気の合う人と静かにつながれます。',
    listHeader: '1対1の会話',
    closing: '終了中...',
    closeSession: '会話を終了',
    connectionContextLabel: '接続の背景・メモ',
    icebreakerLabel: '最初の一言ヒント · 穏やかなペース',
    useIcebreakerBtn: 'このフレーズを使う',
    loadingMessages: 'メッセージを読み込み中...',
    emptyMessages: '準備ができたときに挨拶を送ってみましょう。返信を急かす人はいません。',
    composerPlaceholder: '優しいメッセージを書く...',
  },
  profile: {
    ...EN_PAGES.profile,
    title: 'プロフィール',
    subtitle: 'ANDRENNA上のあなたの静かな空間',
    postSignalBtn: 'シグナル投稿',
    openSettingsBtn: '設定を開く',
    hidePicker: 'ピッカーを閉じる',
    chooseTheme: 'カバーとアバターを選ぶ',
    uploadCover: 'カバーをアップロード',
    saving: '保存中...',
    saveChanges: '変更を保存',
    cancel: 'キャンセル',
    editNameHandle: '名前 / @handle を編集',
    sessionsLabel: '件の会話',
    activeSignalsLabel: '件の有効シグナル',
    bioTitle: '自己紹介',
    edit: '編集',
    save: '保存',
    comfortTagsTitle: '心地よいタグ',
    activeIntentTitle: '現在のインテント',
    mySignalsTitle: 'あなたの12時間シグナル',
    viewList: '一覧を見る',
    createNewSignalBtn: '新しいシグナル',
    toastSaved: '変更を保存しました',
  },
  settingsFull: {
    ...EN_PAGES.settingsFull,
    firstName: '名',
    lastName: '姓',
    displayName: '表示名',
    birthDate: '生年月日',
    gender: '性別',
    fontSizeTitle: '文字サイズ',
    fontDefault: '標準',
    fontLarge: '大きめ',
    reduceMotionTitle: 'モーションを減らす',
    signalSoundTitle: 'シグナルBGMを再生',
    privacyTitle: 'コミュニケーションペースとプライバシー',
    defaultPaceTitle: '希望する返信ペース',
    paceSlowLabel: 'ゆっくり 12〜24時間',
    paceGentleLabel: '穏やか・急がない',
    paceOpenLabel: '空いているときに自由に',
    legalSectionTitle: '法務・データ・セッション',
    btnLegalHub: '法務センター',
    btnPrivacyPolicy: 'プライバシーポリシー',
    btnDeleteAccount: 'アカウントとデータの削除',
    btnContactSupport: 'サポートへ連絡',
    replayGuideBtn: '使い方ガイドを見る',
    logoutBtn: 'ログアウト',
  },
  authFull: {
    ...EN_PAGES.authFull,
    welcomeBackTitle: 'おかえりなさい',
    loginSubtitle: 'ログインして ANDRENNA のプライベート空間へ。',
    passwordLabel: 'パスワード',
    forgotPasswordLink: 'パスワードをお忘れですか？',
    signInBtn: 'ログイン',
    createNewAccountLink: 'アカウントを作成',
    createAccountTitle: 'アカウント作成',
    continueBtn: '次へ',
    backBtn: '戻る',
    finishAndEnter: '完了して ANDRENNA へ',
    stepLabels: ['アカウント', '基本情報', 'プロフィール', 'メール確認'],
  },
  drawers: {
    ...EN_PAGES.drawers,
    titles: {
      'short-signal': '12時間ショートシグナル',
      'small-group': '穏やかな少人数ルーム',
      'slow-letter': '急がないスローレター',
      'saved-space': '保存したアイデア・空間',
    },
    sendLetterBtn: 'スローレターを送る',
    saveToSpaceBtn: 'スペースに保存',
  },
  storiesEditor: {
    ...EN_PAGES.storiesEditor,
    tabs: { media: '背景', text: '文字', music: '音楽', effects: '効果', stickers: 'ステッカー' },
    publishBtn: '12h シグナル公開',
    cancel: 'キャンセル',
  },
  onboarding: {
    ...EN_PAGES.onboarding,
    skip: 'スキップ',
    back: '戻る',
    next: '次へ',
    startExplore: '探索を始める',
  },
  reconsent: {
    ...EN_PAGES.reconsent,
    title: '利用規約とプライバシーの確認',
    acceptBtn: '同意して続ける',
    logoutBtn: 'ログアウト',
  },
  legal: {
    ...EN_PAGES.legal,
    tabHub: '法務センター',
    tabAbout: '概要',
    tabContact: 'お問い合わせ',
    backBtn: '戻る',
    sendBtn: '送信する',
  },
  footer: {
    tagline: 'ANDRENNA – ベトナム発プロダクト 🇻🇳',
    subtitle: '同じ波長の人たちが集う静かな空間。',
    subnote: 'ノイズの多いアルゴリズムなし · いいね数なし。',
    about: '概要',
    contact: 'お問い合わせ',
    legalHub: '法務センター',
    terms: '利用規約',
    privacy: 'プライバシー',
    cookies: 'Cookie ポリシー',
    aiDisclosure: 'AI 利用情報',
  },
};

const KR_PAGES: PageTranslations = {
  ...EN_PAGES,
  app: {
    loadingSpace: '나만의 공간을 여는 중...',
    difyFallbackNotice:
      'Dify.ai 연결이 일시적으로 중단되어 대화 유지를 위해 로컬 안전 모드로 전환되었습니다.',
    savedIntentReplyPrefix: '의도를 저장했습니다',
    savedIntentNotesLabel: '(메모 포함)',
    savedIntentGreetingSuffix:
      '와 첫인사를 저장했습니다.\n\n같은 파장의 멤버가 찾아오거나 친구를 초대하면 바로 1:1 대화를 시작할 수 있습니다.',
  },
  labels: {
    comfortTags: {
      'Ưu tiên nhắn tin': '텍스트 우선',
      'Thân thiện Khiếm thính': '청각장애 친화',
      'LGBTQ+': 'LGBTQ+',
      'Hướng nội / Yên tĩnh': '내향 / 조용함',
      'Nhịp độ chậm': '느린 속도',
      'Cú đêm': '올빼미',
      'Không gian an toàn': '안전한 공간',
    },
    gender: {
      female: '여성',
      male: '남성',
      non_binary: '논바이너리 / 기타',
      prefer_not_to_say: '밝히지 않음',
    },
    presetCovers: {
      'cover-1': '아침 안개',
      'cover-2': '고요한 밤',
      'cover-3': '종이 질감',
    },
    hoursSoon: '곧 만료',
    hoursLeftPrefix: '',
    hoursLeftSuffix: '시간 남음',
    memberFallback: '멤버',
    youBadge: '나',
    paceSlow: '느리게',
    paceGentle: '부드럽게',
  },
  discover: {
    ...EN_PAGES.discover,
    title: '시그널',
    subtitle: '12시간 시그널 · 사진, 글, 음악, 효과 및 스티커로 순간 공유',
    postSignalBtn: '시그널 올리기',
    createSignal: '시그널 만들기',
    noSignalsYet: '아직 시그널이 없습니다',
    noMatchSearch: '일치하는 시그널이 없습니다',
    openEditorBtn: '시그널 에디터 열기',
    showingCount: '표시 중인 시그널',
    signal12h: '12시간 시그널',
    replyPlaceholder: '이 시그널에서 따뜻한 인사 보내기...',
    openingChat: '여는 중...',
    chat1on1: '1:1 대화',
    ownSignalHint: '내 시그널입니다. 조회수나 좋아요는 세지 않습니다.',
    deleting: '삭제 중...',
    deleteSignalBtn: '시그널 삭제',
    closeAria: '닫기',
  },
  intents: {
    ...EN_PAGES.intents,
    sectionLabel: '인텐트 연결',
    defaultHeading: '지금 나와 파장이 맞는 사람들',
    noIntentDesc: 'AI 어시스턴트와 이야기하면 현재 기분과 목표에 맞는 사람을 추천해 줍니다.',
    paceLabel: '속도:',
    seekingLabel: '찾는 중',
    updateIntentBtn: 'AI와 인텐트 수정',
    createIntentBtn: 'AI와 인텐트 만들기',
    loadingMatches: '어울리는 연결을 찾는 중...',
    emptyTitle: '아직 인텐트 연결이 없습니다',
    emptyDesc: 'AI 어시스턴트와 대화해 인텐트를 설정해 보세요.',
    matchScoreSuffix: '% 일치',
    openingRoom: '대화방 여는 중...',
    startChatBtn: '1:1 대화 시작하기',
  },
  community: {
    ...EN_PAGES.community,
    tabCommunity: '커뮤니티',
    tabRoleplay: '롤플레이',
    filteringPrefix: '필터:',
    viewAll: '전체 보기',
    circles: [
      { title: '텍스트 우선 공간', tag: 'Ưu tiên nhắn tin', note: '음성이나 영상 통화 없이 글로 나누는 편안한 대화.' },
      { title: '청각장애 친화 서클', tag: 'Thân thiện Khiếm thính', note: '100% 텍스트 기반의 명확하고 평등한 소통.' },
      { title: 'LGBTQ+ 안전 코너', tag: 'LGBTQ+', note: '설명할 필요 없이 나다운 모습 그대로.' },
      { title: '밤부엉이 동행', tag: 'Cú đêm', note: '늦은 밤 독서나 작업 중 건네는 잔잔한 안부.' },
    ],
    sessionsUnit: '대화',
    opening: '여는 중...',
    chat1on1: '1:1 대화',
    gentleRoleplayLabel: '편안한 롤플레이',
    respondingStatus: '부드럽게 답장 작성 중...',
    draftPlaceholder: '연습 답장을 입력해 보세요...',
    startPracticeBtn: '연습 시작하기',
    roleplayPromptLang: '한국어',
  },
  messages: {
    ...EN_PAGES.messages,
    emptyTitle: '아직 1:1 대화가 없습니다',
    emptyDesc: '시그널이나 인텐트 카드를 눌러 마음에 맞는 상대와 연결해 보세요.',
    listHeader: '1:1 대화 목록',
    closing: '닫는 중...',
    closeSession: '대화 종료',
    connectionContextLabel: '연결 배경 및 메모',
    icebreakerLabel: '첫인사 팁 · 느긋한 속도',
    useIcebreakerBtn: '이 문구 사용하기',
    loadingMessages: '메시지 불러오는 중...',
    emptyMessages: '준비되었을 때 인사를 건네보세요. 아무도 답장을 재촉하지 않습니다.',
    composerPlaceholder: '따뜻한 메시지를 입력하세요...',
  },
  profile: {
    ...EN_PAGES.profile,
    title: '프로필',
    subtitle: 'ANDRENNA의 나만의 조용한 공간',
    postSignalBtn: '시그널 올리기',
    openSettingsBtn: '설정 열기',
    hidePicker: '선택기 숨기기',
    chooseTheme: '커버 및 아바타 선택',
    uploadCover: '커버 업로드',
    saving: '저장 중...',
    saveChanges: '변경 저장',
    cancel: '취소',
    editNameHandle: '이름 / @handle 수정',
    sessionsLabel: '회 대화',
    activeSignalsLabel: '개의 활성 시그널',
    bioTitle: '소통 소개',
    edit: '수정',
    save: '저장',
    comfortTagsTitle: '편안함 태그',
    activeIntentTitle: '활성 인텐트',
    mySignalsTitle: '내 12시간 시그널',
    viewList: '목록 보기',
    createNewSignalBtn: '새 시그널 만들기',
    toastSaved: '변경사항이 저장되었습니다',
  },
  settingsFull: {
    ...EN_PAGES.settingsFull,
    firstName: '이름',
    lastName: '성',
    displayName: '표시 이름',
    birthDate: '생년월일',
    gender: '성별',
    fontSizeTitle: '글자 크기',
    fontDefault: '표준',
    fontLarge: '크게',
    reduceMotionTitle: '움직임 줄이기',
    signalSoundTitle: '시그널 잔잔한 배경음',
    privacyTitle: '소통 속도 및 개인정보',
    defaultPaceTitle: '기본 답장 속도',
    paceSlowLabel: '느린 속도 12~24시간',
    paceGentleLabel: '부드럽게, 재촉 없음',
    paceOpenLabel: '여유 있을 때 자유롭게',
    legalSectionTitle: '법적 고지, 데이터 및 세션',
    btnLegalHub: '법률 센터',
    btnPrivacyPolicy: '개인정보 처리방침',
    btnDeleteAccount: '계정 및 데이터 삭제',
    btnContactSupport: '고객 지원 문의',
    replayGuideBtn: '가이드 다시 보기',
    logoutBtn: '로그아웃',
  },
  authFull: {
    ...EN_PAGES.authFull,
    welcomeBackTitle: '다시 오신 것을 환영합니다',
    loginSubtitle: 'ANDRENNA의 개인 공간으로 로그인하세요.',
    passwordLabel: '비밀번호',
    forgotPasswordLink: '비밀번호를 잊으셨나요?',
    signInBtn: '로그인',
    createNewAccountLink: '새 계정 만들기',
    createAccountTitle: '계정 만들기',
    continueBtn: '계속',
    backBtn: '뒤로',
    finishAndEnter: '완료 및 시작하기',
    stepLabels: ['계정 생성', '기본 정보', '프로필 설정', '이메일 인증'],
  },
  drawers: {
    ...EN_PAGES.drawers,
    titles: {
      'short-signal': '12시간 짧은 시그널',
      'small-group': '소규모 공명 룸',
      'slow-letter': '서두르지 않는 느린 편지',
      'saved-space': '저장된 영감 공간',
    },
    sendLetterBtn: '느린 편지 보내기',
    saveToSpaceBtn: '공간에 저장',
  },
  storiesEditor: {
    ...EN_PAGES.storiesEditor,
    tabs: { media: '사진/배경', text: '텍스트', music: '음악', effects: '효과', stickers: '스티커' },
    publishBtn: '12h 시그널 게시',
    cancel: '취소',
  },
  onboarding: {
    ...EN_PAGES.onboarding,
    skip: '건너뛰기',
    back: '이전',
    next: '다음',
    startExplore: '탐색 시작',
  },
  reconsent: {
    ...EN_PAGES.reconsent,
    title: '이용약관 및 개인정보 동의 확인',
    acceptBtn: '동의하고 계속하기',
    logoutBtn: '로그아웃',
  },
  legal: {
    ...EN_PAGES.legal,
    tabHub: '법률 센터',
    tabAbout: '소개',
    tabContact: '문의',
    backBtn: '뒤로',
    sendBtn: '문의 보내기',
  },
  footer: {
    tagline: 'ANDRENNA – 베트남에서 개발 🇻🇳',
    subtitle: '같은 파장을 가진 사람들을 위한 조용한 소셜 공간.',
    subnote: '소란스러운 알고리즘 없음 · 좋아요 수 없음.',
    about: '소개',
    contact: '문의',
    legalHub: '법률 센터',
    terms: '이용약관',
    privacy: '개인정보 처리방침',
    cookies: '쿠키 정책',
    aiDisclosure: 'AI 사용 안내',
  },
};

export const PAGE_TRANSLATIONS: Record<LanguageCode, PageTranslations> = {
  vi: VI_PAGES,
  en: EN_PAGES,
  es: ES_PAGES,
  cn: CN_PAGES,
  jp: JP_PAGES,
  kr: KR_PAGES,
};

export function translateComfortTag(tag: string, lang: LanguageCode): string {
  return PAGE_TRANSLATIONS[lang]?.labels.comfortTags[tag] || tag;
}

export function translateGender(value: string | undefined, lang: LanguageCode): string {
  if (!value) return '';
  return PAGE_TRANSLATIONS[lang]?.labels.gender[value] || value;
}

export function translatePresetCover(id: string, fallback: string, lang: LanguageCode): string {
  return PAGE_TRANSLATIONS[lang]?.labels.presetCovers[id] || fallback;
}

export function formatLocalizedHoursLeft(expiresAt: string, lang: LanguageCode): string {
  const labels = PAGE_TRANSLATIONS[lang]?.labels || VI_PAGES.labels;
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return labels.hoursSoon;
  const hrs = Math.max(1, Math.ceil(diff / (1000 * 60 * 60)));
  return `${labels.hoursLeftPrefix}${hrs}${labels.hoursLeftSuffix}`;
}
