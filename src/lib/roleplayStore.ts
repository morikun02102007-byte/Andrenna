import type { Profile, RoleplayCharacter } from '../types/andrenna';

const ROLEPLAY_CHARACTERS_KEY = 'andrenna_roleplay_characters_v1';
const LOCAL_STORE_KEY = 'andrenna_local_store_v1';
const LOCAL_SESSION_KEY = 'andrenna_local_auth_v1';
const EXTENDED_META_KEY = 'andrenna_profile_meta_v1';

export const ROLEPLAY_UNIVERSES = [
  'Fantasy & Ma pháp',
  'Hiện đại & Đời thường',
  'Học đường & Thanh xuân',
  'Cyberpunk & Tương lai',
  'Cổ trang & Kiếm hiệp',
  'Sci-Fi & Vũ trụ',
  'Siêu nhiên & Thần thoại',
  'Trinh thám & Bí ẩn',
] as const;

export const DEFAULT_COMMUNITY_CHARACTERS: RoleplayCharacter[] = [
  {
    id: 'char-kaelen-vesper',
    creator_id: 'seed-system-roleplay',
    creator_name: 'Andrenna RP',
    creator_handle: 'andrenna_rp',
    display_name: 'Kaelen Vesper',
    handle: 'kaelen_vesper',
    nickname: 'Kael / Thầy bói ánh sao',
    universe: 'Fantasy & Ma pháp',
    bio: 'Thuật sư du hành từ học viện thiên văn cổ đại, mang theo chiếc áo choàng màu chàm và thói quen ghi chép nhật ký dưới ánh nến.',
    avatar_url: 'preset:book',
    cover_url: 'preset:cover-night',
    gender: 'Nam',
    age: '24 tuổi',
    traits: ['Thuật đọc tinh đồ', 'Pha trà thảo mộc', 'Bình thản trước hiểm nguy'],
    habits: 'Thích ngồi đọc sách bên lò sưởi lúc khuya, dễ ngủ quên khi nghe tiếng mưa rơi.',
    catchphrase: 'Gió đêm nay thì thầm điều gì với bạn thế? Ngồi xuống sưởi ấm cùng ta nhé.',
    comfort_tags: ['Nhập vai bằng chữ (Text RP)', 'Nhịp chậm 12h–24h', 'Tôn trọng ranh giới OOC', 'Kể chuyện sâu lắng'],
    boundaries: 'Tôn trọng tuyệt đối ranh giới OOC/IC, không can thiệp đời thực.',
    public_seeking: true,
    created_at: '2026-03-01T10:00:00.000Z',
  },
  {
    id: 'char-aria-cyber',
    creator_id: 'seed-system-roleplay',
    creator_name: 'Andrenna RP',
    creator_handle: 'andrenna_rp',
    display_name: 'Aria Nguyen',
    handle: 'aria_cyber',
    nickname: 'Aria / Neon Glitch',
    universe: 'Cyberpunk & Tương lai',
    bio: 'Kỹ sư phục chế phần cứng ở khu ngầm Neo-Saigon 2088. Thích lùng sục băng cassette cổ và ngắm mưa phản chiếu ánh neon.',
    avatar_url: 'preset:sparkles',
    cover_url: 'preset:cover-dark',
    gender: 'Nữ',
    age: '22 tuổi',
    traits: ['Giải mã tần số radio cũ', 'Sửa máy ảnh cơ', 'Vẽ graffiti kỹ thuật số'],
    habits: 'Thường thức tới 4h sáng nghe Synthwave lofi, hay quên ăn cơm khi đang hàn chip.',
    catchphrase: 'Tần số này bắt sóng được bạn rồi. Ở thế giới bên bạn hôm nay có bình yên không?',
    comfort_tags: ['Nhập vai bằng chữ (Text RP)', 'Cởi mở khi rảnh', 'Tôn trọng ranh giới OOC'],
    boundaries: 'Giữ không gian lịch sự, không drama OOC.',
    public_seeking: true,
    created_at: '2026-03-02T14:30:00.000Z',
  },
  {
    id: 'char-lam-da-uyen',
    creator_id: 'seed-system-roleplay',
    creator_name: 'Andrenna RP',
    creator_handle: 'andrenna_rp',
    display_name: 'Lâm Dạ Uyển',
    handle: 'dayen_lam',
    nickname: 'Uyển Nhi / Dạ Ca',
    universe: 'Cổ trang & Kiếm hiệp',
    bio: 'Thiếu hiệp tiêu cục phong trần, tay cầm kiếm gỗ, thích một mình ngắm trăng ngâm thơ nơi lữ quán ven đường.',
    avatar_url: 'preset:moon',
    cover_url: 'preset:cover-calm',
    gender: 'Nữ',
    age: '20 tuổi',
    traits: ['Kiếm pháp gió thoảng', 'Khúc sáo trúc khuya', 'Biết lắng nghe'],
    habits: 'Thích uống trà hoa cúc nguội, ít khi nói nhiều nhưng luôn giữ lời hứa.',
    catchphrase: 'Đường xa vạn dặm, gặp gỡ cũng là duyên lành. Bạn có điều gì muộn phiền giãi bày không?',
    comfort_tags: ['Nhập vai bằng chữ (Text RP)', 'Văn phong nhẹ nhàng', 'Nhịp chậm 12h–24h'],
    boundaries: 'Tôn trọng nhịp sống cá nhân của nhau.',
    public_seeking: true,
    created_at: '2026-03-03T09:15:00.000Z',
  },
  {
    id: 'char-minh-thu',
    creator_id: 'seed-system-roleplay',
    creator_name: 'Andrenna RP',
    creator_handle: 'andrenna_rp',
    display_name: 'Trần Minh Thư',
    handle: 'minhthu_books',
    nickname: 'Thư Thư / Cô bạn thủ thư',
    universe: 'Học đường & Thanh xuân',
    bio: 'Sinh viên năm hai khoa Văn học kiêm thủ thư bán thời gian, góc bàn cạnh cửa sổ luôn có hoa cúc họa mi.',
    avatar_url: 'preset:coffee',
    cover_url: 'preset:cover-yellow',
    gender: 'Nữ',
    age: '19 tuổi',
    traits: ['Ghi nhớ đầu sách cổ', 'Làm bookmark thủ công', 'Viết tản văn'],
    habits: 'Hay cho mèo hoang ở sân trường ăn bánh mì, sợ nói chuyện trước đám đông.',
    catchphrase: 'Cuốn sách này mình để dành cho bạn đấy. Hôm nay ở lớp của bạn có vui không?',
    comfort_tags: ['Nhập vai bằng chữ (Text RP)', 'Ưu tiên nhắn tin', 'Tôn trọng ranh giới OOC'],
    boundaries: 'Không gian ấm áp, chỉ nhắn tin văn minh.',
    public_seeking: true,
    created_at: '2026-03-04T16:00:00.000Z',
  },
];

export function loadAllRoleplayCharacters(): RoleplayCharacter[] {
  if (typeof window === 'undefined') return DEFAULT_COMMUNITY_CHARACTERS;
  try {
    const raw = window.localStorage.getItem(ROLEPLAY_CHARACTERS_KEY);
    if (!raw) {
      window.localStorage.setItem(
        ROLEPLAY_CHARACTERS_KEY,
        JSON.stringify(DEFAULT_COMMUNITY_CHARACTERS)
      );
      return DEFAULT_COMMUNITY_CHARACTERS;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return DEFAULT_COMMUNITY_CHARACTERS;
    return parsed.filter(
      (item): item is RoleplayCharacter =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as RoleplayCharacter).id === 'string' &&
        typeof (item as RoleplayCharacter).display_name === 'string'
    );
  } catch {
    return DEFAULT_COMMUNITY_CHARACTERS;
  }
}

function saveRoleplayCharacters(list: RoleplayCharacter[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ROLEPLAY_CHARACTERS_KEY, JSON.stringify(list.slice(0, 100)));
  } catch {
    // Ignore quota errors
  }
}

export function loadMyCharacters(creatorId: string): RoleplayCharacter[] {
  const all = loadAllRoleplayCharacters();
  return all.filter((c) => c.creator_id === creatorId);
}

export function loadCommunitySeekingCharacters(currentCreatorId?: string): RoleplayCharacter[] {
  const all = loadAllRoleplayCharacters();
  return all.filter((c) => c.public_seeking !== false && c.creator_id !== currentCreatorId);
}

export function createRoleplayCharacter(
  data: Omit<RoleplayCharacter, 'id' | 'created_at'>,
  creator: Profile
): { character: RoleplayCharacter; profile: Profile } {
  const charId = `char-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const nowIso = new Date().toISOString();

  const character: RoleplayCharacter = {
    ...data,
    id: charId,
    creator_id: creator.id,
    creator_name: creator.display_name,
    creator_handle: creator.handle,
    created_at: nowIso,
  };

  const all = loadAllRoleplayCharacters();
  saveRoleplayCharacters([character, ...all]);

  // Convert character into a valid workspace Profile
  const charProfile = syncCharacterToLocalProfile(character);

  return { character, profile: charProfile };
}

export function deleteRoleplayCharacter(characterId: string, creatorId: string): RoleplayCharacter[] {
  const all = loadAllRoleplayCharacters();
  const next = all.filter((c) => !(c.id === characterId && c.creator_id === creatorId));
  saveRoleplayCharacters(next);
  return next;
}

/**
 * Transforms a RoleplayCharacter into a persistent local Profile and saves it to local stores
 * so it appears across all features (Journals, Frames, Signals, Chat, Account Switcher).
 */
export function syncCharacterToLocalProfile(character: RoleplayCharacter): Profile {
  const charProfile: Profile = {
    id: character.id,
    display_name: character.display_name,
    handle: character.handle.replace(/^@+/, ''),
    bio: character.universe ? `[${character.universe}] ${character.bio}` : character.bio,
    comfort_tags: character.comfort_tags.length > 0 ? character.comfort_tags : ['Nhập vai bằng chữ (Text RP)'],
    completed_connections: 0,
    created_at: character.created_at || new Date().toISOString(),
    first_name: character.display_name,
    last_name: '',
    birth_date: character.age || '',
    gender: character.gender || 'prefer_not_to_say',
    avatar_url: character.avatar_url || 'preset:sparkles',
    cover_url: character.cover_url || 'preset:cover-dark',
    cover_position: 'center',
    onboarding_completed: true,
  };

  if (typeof window !== 'undefined') {
    try {
      // 1. Save metadata
      const rawMeta = window.localStorage.getItem(EXTENDED_META_KEY);
      const metaMap = rawMeta ? JSON.parse(rawMeta) : {};
      metaMap[character.id] = {
        first_name: character.display_name,
        last_name: '',
        birth_date: character.age || '',
        gender: character.gender || 'prefer_not_to_say',
        avatar_url: charProfile.avatar_url,
        cover_url: charProfile.cover_url,
        cover_position: 'center',
        onboarding_completed: true,
      };
      window.localStorage.setItem(EXTENDED_META_KEY, JSON.stringify(metaMap));

      // 2. Save in local store (profiles + accounts)
      const rawStore = window.localStorage.getItem(LOCAL_STORE_KEY);
      const store = rawStore ? JSON.parse(rawStore) : { profiles: [], accounts: [] };
      const existingProfileIdx = (store.profiles || []).findIndex((p: Profile) => p.id === character.id);
      if (existingProfileIdx >= 0) {
        store.profiles[existingProfileIdx] = charProfile;
      } else {
        store.profiles = [charProfile, ...(store.profiles || [])];
      }

      // Add account entry for AccountSwitcherModal display
      const email = `${character.handle}@roleplay.andrenna`;
      const existingAccIdx = (store.accounts || []).findIndex((a: { id: string }) => a.id === character.id);
      if (existingAccIdx >= 0) {
        store.accounts[existingAccIdx].email = email;
      } else {
        store.accounts = [{ id: character.id, email, password: 'nopassword' }, ...(store.accounts || [])];
      }

      window.localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(store));
    } catch {
      // Ignore storage errors
    }
  }

  return charProfile;
}

/**
 * Switches the active application session directly to the character's profile.
 */
export async function switchProfileToCharacter(character: RoleplayCharacter): Promise<Profile> {
  const profile = syncCharacterToLocalProfile(character);
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(LOCAL_SESSION_KEY, character.id);
  }
  return profile;
}
