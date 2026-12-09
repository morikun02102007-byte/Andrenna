export const CURRENT_TERMS_VERSION = '1.0.0';
export const CURRENT_PRIVACY_VERSION = '1.0.0';
export const LEGAL_LAST_UPDATED = '07/12/2026';

export type LegalDocId =
  | 'terms'
  | 'privacy'
  | 'cookies'
  | 'community-guidelines'
  | 'content-policy'
  | 'intellectual-property'
  | 'copyright-dmca'
  | 'safety-reporting'
  | 'account-deletion'
  | 'ai-disclosure';

export interface LegalSection {
  heading: string;
  body: string[];
  needsLegalReview?: boolean;
}

export interface LegalDocument {
  id: LegalDocId;
  title: string;
  englishTitle: string;
  version: string;
  updatedAt: string;
  summary: string;
  sections: LegalSection[];
}

export const LEGAL_DOCUMENTS: LegalDocument[] = [
  {
    id: 'terms',
    title: 'Điều khoản sử dụng',
    englishTitle: 'Terms & Conditions',
    version: CURRENT_TERMS_VERSION,
    updatedAt: LEGAL_LAST_UPDATED,
    summary:
      'Quy định quyền, trách nhiệm và điều kiện tham gia khi bạn sử dụng mạng xã hội ANDRENNA.',
    sections: [
      {
        heading: '1. Giới thiệu và phạm vi áp dụng',
        body: [
          'ANDRENNA là mạng xã hội tối giản, ưu tiên giao tiếp bằng văn bản được phát triển tại Việt Nam, bao gồm các tính năng: Signals 12 giờ, Cộng đồng, Role-play bằng văn bản, Kết nối Intent, Nhắn tin 1-1 và AI Assistant.',
          'Bằng việc tạo tài khoản hoặc sử dụng ANDRENNA, bạn xác nhận đã đọc, hiểu và đồng ý tuân thủ Điều khoản sử dụng này cùng Chính sách quyền riêng tư của chúng tôi.',
        ],
      },
      {
        heading: '2. Điều kiện độ tuổi và tài khoản',
        body: [
          'Bạn phải từ đủ 13 tuổi trở lên (hoặc độ tuổi tối thiểu hợp pháp theo quy định tại nơi cư trú) để tự đăng ký tài khoản ANDRENNA. Nếu bạn dưới 18 tuổi, bạn cần có sự đồng ý của cha mẹ hoặc người giám hộ hợp pháp khi cung cấp dữ liệu cá nhân theo Nghị định 13/2023/NĐ-CP về Bảo vệ dữ liệu cá nhân tại Việt Nam.',
          'Bạn chịu trách nhiệm bảo mật mật khẩu, tính chính xác của thông tin đăng ký và mọi hoạt động phát sinh từ tài khoản của mình.',
        ],
        needsLegalReview: true,
      },
      {
        heading: '3. Quy tắc sử dụng dịch vụ',
        body: [
          'Bạn cam kết sử dụng ANDRENNA với mục đích giao tiếp văn minh, tôn trọng không gian yên tĩnh và quyền riêng tư của thành viên khác. Mọi hành vi quấy rối, mạo danh, phát tán mã độc, thu thập dữ liệu trái phép hoặc lạm dụng tính năng AI và Role-play để gây hại đều bị nghiêm cấm.',
          'ANDRENNA có quyền tạm khóa hoặc chấm dứt tài khoản nếu phát hiện vi phạm nghiêm trọng Nguyên tắc cộng đồng hoặc pháp luật Việt Nam hiện hành.',
        ],
      },
      {
        heading: '4. Thay đổi điều khoản và luật áp dụng',
        body: [
          'Khi có cập nhật quan trọng đối với Điều khoản sử dụng, ANDRENNA sẽ thông báo rõ phiên bản mới và có thể yêu cầu bạn xác nhận lại trước khi tiếp tục sử dụng.',
          'Điều khoản này được định hướng tuân thủ pháp luật nước Cộng hòa Xã hội Chủ nghĩa Việt Nam.',
        ],
        needsLegalReview: true,
      },
    ],
  },
  {
    id: 'privacy',
    title: 'Chính sách quyền riêng tư',
    englishTitle: 'Privacy Policy',
    version: CURRENT_PRIVACY_VERSION,
    updatedAt: LEGAL_LAST_UPDATED,
    summary:
      'Giải thích minh bạch loại dữ liệu ANDRENNA thu thập, mục đích xử lý và quyền của bạn theo Nghị định 13/2023/NĐ-CP.',
    sections: [
      {
        heading: '1. Dữ liệu cá nhân chúng tôi thu thập',
        body: [
          'Thông tin tài khoản: Họ, Tên, địa chỉ email, mật khẩu (được băm và bảo vệ bởi hệ thống xác thực), ngày sinh và giới tính (bao gồm lựa chọn "Không muốn tiết lộ").',
          'Thông tin hồ sơ & tương tác: Tên hiển thị, @handle, giới thiệu bản thân, ảnh đại diện (Avatar), ảnh bìa, nhãn thoải mái, Signals 12 giờ, nội dung Intent, tin nhắn 1-1 trong các phiên kết nối và lịch sử chấp thuận điều khoản (phiên bản và thời điểm đồng ý).',
          'ANDRENNA không thu thập dữ liệu sinh trắc học, không yêu cầu ghi âm giọng nói hay gọi video.',
        ],
      },
      {
        heading: '2. Mục đích và cơ sở xử lý dữ liệu',
        body: [
          'Chúng tôi xử lý dữ liệu trên cơ sở sự đồng ý tự nguyện của bạn để: (a) xác thực tài khoản và hiển thị hồ sơ; (b) vận hành Signals 12 giờ, Cộng đồng và trò chuyện 1-1 thời gian thực; (c) phân tích Intent khi bạn chủ động nhắn với AI Assistant nhằm gợi ý kết nối cùng tần số; và (d) lưu bằng chứng chấp thuận pháp lý.',
          'ANDRENNA không bán dữ liệu cá nhân của bạn cho bên thứ ba và không sử dụng thuật toán quảng cáo theo dõi chéo.',
        ],
      },
      {
        heading: '3. Hạ tầng lưu trữ và chia sẻ giới hạn',
        body: [
          'Dữ liệu tài khoản và tương tác được lưu trữ thông qua hệ thống cơ sở dữ liệu Supabase (PostgreSQL & Realtime) hoặc bộ nhớ cục bộ trình duyệt khi chạy ở chế độ dùng thử nội bộ. Khi bạn sử dụng AI Assistant hoặc Role-play, nội dung tin nhắn bạn gửi trong khung AI được chuyển qua máy chủ ứng dụng (/api/assistant) tới mô hình AI trên Groq (groq.com) chỉ để tạo phản hồi tức thì.',
        ],
        needsLegalReview: true,
      },
      {
        heading: '4. Quyền của chủ thể dữ liệu theo pháp luật Việt Nam',
        body: [
          'Theo Nghị định 13/2023/NĐ-CP, bạn có quyền được biết, quyền đồng ý hoặc rút lại sự đồng ý, quyền truy cập, chỉnh sửa hồ sơ, yêu cầu hạn chế xử lý và yêu cầu xóa dữ liệu cá nhân của mình bất cứ lúc nào thông qua phần Hồ sơ hoặc kênh Liên hệ của ANDRENNA.',
        ],
        needsLegalReview: true,
      },
    ],
  },
  {
    id: 'cookies',
    title: 'Chính sách Cookie',
    englishTitle: 'Cookie Policy',
    version: '1.0.0',
    updatedAt: LEGAL_LAST_UPDATED,
    summary:
      'Thông tin về việc sử dụng bộ nhớ trình duyệt thiết yếu (phiên đăng nhập / bộ nhớ cục bộ) trên ANDRENNA.',
    sections: [
      {
        heading: '1. Cách ANDRENNA sử dụng lưu trữ trình duyệt',
        body: [
          'ANDRENNA không sử dụng cookie quảng cáo hay cookie theo dõi hành vi từ bên thứ ba.',
          'Chúng tôi chỉ sử dụng bộ nhớ cục bộ (localStorage / token phiên đăng nhập) của hệ thống xác thực và trình duyệt để duy trì trạng thái đăng nhập của bạn, lưu tùy chọn hồ sơ mở rộng (avatar, ảnh bìa, trạng thái hướng dẫn lần đầu) và ghi nhận lịch sử chấp thuận điều khoản.',
        ],
      },
      {
        heading: '2. Quản lý và xóa dữ liệu lưu trữ',
        body: [
          'Bạn có thể đăng xuất hoặc xóa dữ liệu trình duyệt bất cứ lúc nào trong phần cài đặt của trình duyệt. Lưu ý rằng việc tắt hoàn toàn bộ nhớ cục bộ sẽ khiến bạn phải đăng nhập lại ở mỗi phiên truy cập.',
        ],
      },
    ],
  },
  {
    id: 'community-guidelines',
    title: 'Nguyên tắc cộng đồng',
    englishTitle: 'Community Guidelines',
    version: '1.0.0',
    updatedAt: LEGAL_LAST_UPDATED,
    summary:
      'Những chuẩn mực ứng xử giúp ANDRENNA luôn dịu nhẹ, an toàn cho người hướng nội, LGBTQ+, người khiếm thính và mọi thành viên.',
    sections: [
      {
        heading: '1. Tôn trọng nhịp độ và ranh giới cá nhân',
        body: [
          'ANDRENNA được xây dựng theo tinh thần không áp lực. Không giục giã người khác trả lời ngay, không ép buộc chuyển sang gọi thoại, gọi video hoặc gặp mặt ngoài đời thực nếu đối phương chưa sẵn sàng.',
          'Bạn có quyền đóng bất kỳ phiên trò chuyện 1-1 nào bằng nút "Đóng phiên" khi cảm thấy không phù hợp hoặc hết năng lượng giao tiếp.',
        ],
      },
      {
        heading: '2. Không kỳ thị, phán xét hay quấy rối',
        body: [
          'Nghiêm cấm mọi phát ngôn thù ghét, chế giễu hoặc phân biệt đối xử liên quan đến xu hướng tính dục, bản dạng giới (LGBTQ+), khuyết tật (bao gồm cộng đồng người khiếm thính / câm), ngoại hình, tôn giáo, vùng miền hay tình trạng tâm lý.',
          'Không gửi nội dung quấy rối tình dục, đe dọa, spam hoặc lôi kéo thương mại trái phép.',
        ],
      },
      {
        heading: '3. Giữ sự riêng tư cho cuộc trò chuyện',
        body: [
          'Không chụp màn hình, phát tán hoặc công khai nội dung tin nhắn riêng tư 1-1 hay Signals 12 giờ của người khác khi chưa có sự đồng ý rõ ràng của họ.',
        ],
      },
    ],
  },
  {
    id: 'content-policy',
    title: 'Chính sách nội dung',
    englishTitle: 'Content Policy',
    version: '1.0.0',
    updatedAt: LEGAL_LAST_UPDATED,
    summary:
      'Quy định đối với nội dung do người dùng tạo trên Signals 12h, Intent, Role-play, Cộng đồng và tin nhắn.',
    sections: [
      {
        heading: '1. Nội dung được khuyến khích',
        body: [
          'Chia sẻ chân thật về cuộc sống thường nhật, sở thích tĩnh lặng, suy ngẫm, thực hành giao tiếp lành mạnh qua Role-play và kết nối 1-1 tôn trọng lẫn nhau.',
        ],
      },
      {
        heading: '2. Nội dung bị cấm trên nền tảng',
        body: [
          'ANDRENNA nghiêm cấm nội dung vi phạm pháp luật Việt Nam (Luật An ninh mạng và quy định về thông tin điện tử), nội dung bạo lực, kích động tự hại, khiêu dâm, lừa đảo tài chính, thông tin sai sự thật gây hại cho cộng đồng hoặc xâm phạm quyền riêng tư cá nhân.',
        ],
        needsLegalReview: true,
      },
      {
        heading: '3. Nội dung trong Role-play',
        body: [
          'Tính năng Role-play chỉ phục vụ mục đích luyện tập giao tiếp xã giao lành mạnh và an toàn cảm xúc. Nghiêm cấm sử dụng kịch bản Role-play để mô phỏng hành vi bạo lực, bóc lột hoặc trái pháp luật.',
        ],
      },
    ],
  },
  {
    id: 'intellectual-property',
    title: 'Chính sách sở hữu trí tuệ',
    englishTitle: 'Intellectual Property Policy',
    version: '1.0.0',
    updatedAt: LEGAL_LAST_UPDATED,
    summary:
      'Làm rõ quyền sở hữu đối với nội dung bạn tạo và tài sản trí tuệ của thương hiệu ANDRENNA.',
    sections: [
      {
        heading: '1. Quyền của bạn đối với nội dung tự tạo',
        body: [
          'Bạn giữ toàn bộ quyền sở hữu đối với văn bản, Signals, ảnh đại diện và ảnh bìa mà bạn hợp pháp tải lên hoặc tạo ra trên ANDRENNA.',
          'Bạn cấp cho ANDRENNA quyền sử dụng phi độc quyền, có giới hạn chỉ để hiển thị, lưu trữ và truyền tải nội dung đó nhằm vận hành đúng tính năng bạn yêu cầu trong ứng dụng.',
        ],
      },
      {
        heading: '2. Tài sản trí tuệ của ANDRENNA',
        body: [
          'Tên thương hiệu ANDRENNA, hệ thống thiết kế, biểu tượng, mã nguồn và kiến trúc sản phẩm thuộc quyền sở hữu của đội ngũ phát triển ANDRENNA tại Việt Nam và được bảo vệ theo Luật Sở hữu trí tuệ Việt Nam.',
        ],
        needsLegalReview: true,
      },
    ],
  },
  {
    id: 'copyright-dmca',
    title: 'Chính sách bản quyền và xử lý khiếu nại',
    englishTitle: 'Copyright & DMCA Policy',
    version: '1.0.0',
    updatedAt: LEGAL_LAST_UPDATED,
    summary:
      'Quy trình tiếp nhận và xử lý yêu cầu gỡ bỏ nội dung vi phạm bản quyền theo Luật SHTT Việt Nam và thông lệ DMCA.',
    sections: [
      {
        heading: '1. Gửi thông báo vi phạm bản quyền',
        body: [
          'Nếu bạn tin rằng tác phẩm thuộc bản quyền của mình (ảnh bìa, ảnh đại diện hoặc văn bản) bị sử dụng trái phép trên ANDRENNA, vui lòng gửi yêu cầu tới địa chỉ liên hệ pháp lý của chúng tôi kèm thông tin: (a) mô tả tác phẩm gốc; (b) vị trí hoặc tên tài khoản chứa nội dung bị nghi vi phạm; (c) thông tin liên hệ và cam kết trung thực của chủ sở hữu quyền.',
        ],
        needsLegalReview: true,
      },
      {
        heading: '2. Quy trình xem xét và phản hồi',
        body: [
          'Sau khi tiếp nhận thông báo hợp lệ, ANDRENNA sẽ rà soát, tạm gỡ hoặc vô hiệu hóa quyền truy cập đối với nội dung bị khiếu nại trong thời gian hợp lý và thông báo cho các bên liên quan để phản hồi khiếu nại nếu có.',
        ],
        needsLegalReview: true,
      },
    ],
  },
  {
    id: 'safety-reporting',
    title: 'Chính sách an toàn và báo cáo vi phạm',
    englishTitle: 'Safety & Reporting Policy',
    version: '1.0.0',
    updatedAt: LEGAL_LAST_UPDATED,
    summary:
      'Các biện pháp bảo vệ thành viên và hướng dẫn báo cáo hành vi gây hại trên ANDRENNA.',
    sections: [
      {
        heading: '1. Công cụ tự bảo vệ tức thì',
        body: [
          'Trong bất kỳ cuộc trò chuyện 1-1 nào, bạn có thể bấm nút "Đóng phiên" ngay lập tức để kết thúc tương tác mà không cần giải thích.',
          'ANDRENNA không hiển thị công khai số người theo dõi, danh sách bạn bè hay trạng thái đã xem nhằm giảm thiểu áp lực xã hội.',
        ],
      },
      {
        heading: '2. Cách báo cáo vi phạm an toàn',
        body: [
          'Nếu bạn gặp hành vi quấy rối, đe dọa hoặc nội dung nguy hại, vui lòng gửi thông tin qua trang Liên hệ (kèm @handle và mô tả sự việc) để đội ngũ vận hành xem xét xử lý kịp thời.',
        ],
        needsLegalReview: true,
      },
    ],
  },
  {
    id: 'account-deletion',
    title: 'Chính sách tài khoản và xóa dữ liệu',
    englishTitle: 'Account & Data Deletion Policy',
    version: '1.0.0',
    updatedAt: LEGAL_LAST_UPDATED,
    summary:
      'Quyền xóa tài khoản, rút lại sự đồng ý và cách dữ liệu của bạn được xóa khỏi hệ thống.',
    sections: [
      {
        heading: '1. Quyền chủ động xóa dữ liệu',
        body: [
          'Bạn có quyền rút lại sự đồng ý xử lý dữ liệu cá nhân và yêu cầu xóa hoàn toàn tài khoản ANDRENNA bất cứ lúc nào.',
          'Khi tài khoản được xóa khỏi hệ thống cơ sở dữ liệu (profiles), các dữ liệu liên kết theo cấu trúc bảng bao gồm Signals (signals), Intent (intents), kết nối (intent_matches) và tin nhắn phiên (session_messages) sẽ bị xóa theo cơ chế dây chuyền (cascade), đồng thời dữ liệu cục bộ trên trình duyệt có thể được dọn sạch.',
        ],
      },
      {
        heading: '2. Thời hạn xử lý và lưu trữ bắt buộc',
        body: [
          'Yêu cầu xóa dữ liệu qua kênh Liên hệ sẽ được xử lý trong vòng tối đa 72 giờ làm việc (trừ trường hợp pháp luật Việt Nam yêu cầu lưu giữ hồ sơ giao dịch/khiếu nại trong một khoảng thời gian nhất định).',
        ],
        needsLegalReview: true,
      },
    ],
  },
  {
    id: 'ai-disclosure',
    title: 'Thông tin về việc sử dụng AI',
    englishTitle: 'AI Usage Disclosure',
    version: '1.0.0',
    updatedAt: LEGAL_LAST_UPDATED,
    summary:
      'Giải thích rõ ràng cách AI Assistant, Intent Graph và Role-play hoạt động trên ANDRENNA.',
    sections: [
      {
        heading: '1. Cách AI hoạt động trong ANDRENNA',
        body: [
          'ANDRENNA sử dụng mô hình AI trên hạ tầng Groq (groq.com) thông qua cổng máy chủ riêng (/api/assistant và /api/community/ai-create) cho bốn mục đích: (a) trò chuyện đồng hành nhẹ nhàng trong AI Assistant; (b) tóm tắt nhu cầu kết nối (Intent) để ghép cặp những thành viên cùng tần số; (c) hỗ trợ tạo cộng đồng theo danh mục; và (d) đóng vai bạn tập giao tiếp trong mục Role-play.',
          'Các tin nhắn trò chuyện riêng tư 1-1 giữa hai người dùng thực trong mục Tin nhắn không được gửi tới AI.',
        ],
      },
      {
        heading: '2. Giới hạn trách nhiệm của AI',
        body: [
          'AI Assistant không phải là bác sĩ, chuyên gia tâm lý lâm sàng hay dịch vụ cấp cứu y tế. Nếu bạn đang trong tình trạng khủng hoảng tâm lý nghiêm trọng hoặc nguy hiểm tính mạng, vui lòng liên hệ ngay cơ sở y tế gần nhất hoặc người thân tin cậy.',
          'Phản hồi của AI được tạo tự động và đôi khi có thể chưa hoàn hảo; bạn luôn có toàn quyền quyết định có bắt đầu cuộc trò chuyện 1-1 với người được gợi ý hay không.',
        ],
        needsLegalReview: true,
      },
    ],
  },
];

export function getLegalDocumentById(id: LegalDocId): LegalDocument {
  return LEGAL_DOCUMENTS.find((doc) => doc.id === id) || LEGAL_DOCUMENTS[0];
}
