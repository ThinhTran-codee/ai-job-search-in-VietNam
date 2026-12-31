// Complete VietnamWorks cityId lookup (66 entries extracted from __NEXT_DATA__
// props.pageProps.metaCities.idBased on 2026-12-31).

export interface CityEntry {
  id: number
  vi: string
  en: string
}

export const VIETNAMWORKS_CITIES: readonly CityEntry[] = [
  { id: 2, vi: "An Giang", en: "An Giang" },
  { id: 3, vi: "Bà Rịa - Vũng Tàu", en: "Ba Ria - Vung Tau" },
  { id: 4, vi: "Bắc Kạn", en: "Bac Kan" },
  { id: 5, vi: "Bắc Giang", en: "Bac Giang" },
  { id: 6, vi: "Bạc Liêu", en: "Bac Lieu" },
  { id: 7, vi: "Bắc Ninh", en: "Bac Ninh" },
  { id: 8, vi: "Bến Tre", en: "Ben Tre" },
  { id: 10, vi: "Bình Định", en: "Binh Dinh" },
  { id: 11, vi: "Bình Dương", en: "Binh Duong" },
  { id: 12, vi: "Bình Phước", en: "Binh Phuoc" },
  { id: 13, vi: "Bình Thuận", en: "Binh Thuan" },
  { id: 14, vi: "Cà Mau", en: "Ca Mau" },
  { id: 15, vi: "Cần Thơ", en: "Can Tho" },
  { id: 16, vi: "Cao Bằng", en: "Cao Bang" },
  { id: 17, vi: "Đà Nẵng", en: "Da Nang" },
  { id: 18, vi: "Đắk Lắk", en: "Dak Lak" },
  { id: 19, vi: "Đồng Nai", en: "Dong Nai" },
  { id: 20, vi: "Đồng Tháp", en: "Dong Thap" },
  { id: 21, vi: "Gia Lai", en: "Gia Lai" },
  { id: 22, vi: "Hà Giang", en: "Ha Giang" },
  { id: 23, vi: "Hà Nam", en: "Ha Nam" },
  { id: 24, vi: "Hà Nội", en: "Ha Noi" },
  { id: 26, vi: "Hà Tĩnh", en: "Ha Tinh" },
  { id: 27, vi: "Hải Dương", en: "Hai Duong" },
  { id: 28, vi: "Hải Phòng", en: "Hai Phong" },
  { id: 29, vi: "Hồ Chí Minh", en: "Ho Chi Minh" },
  { id: 30, vi: "Hòa Bình", en: "Hoa Binh" },
  { id: 32, vi: "Hưng Yên", en: "Hung Yen" },
  { id: 33, vi: "Khánh Hòa", en: "Khanh Hoa" },
  { id: 34, vi: "Kon Tum", en: "Kon Tum" },
  { id: 35, vi: "Lai Châu", en: "Lai Chau" },
  { id: 36, vi: "Lâm Đồng", en: "Lam Dong" },
  { id: 37, vi: "Lạng Sơn", en: "Lang Son" },
  { id: 38, vi: "Lào Cai", en: "Lao Cai" },
  { id: 39, vi: "Long An", en: "Long An" },
  { id: 40, vi: "Nam Định", en: "Nam Dinh" },
  { id: 41, vi: "Nghệ An", en: "Nghe An" },
  { id: 42, vi: "Ninh Bình", en: "Ninh Binh" },
  { id: 43, vi: "Ninh Thuận", en: "Ninh Thuan" },
  { id: 44, vi: "Phú Thọ", en: "Phu Tho" },
  { id: 45, vi: "Phú Yên", en: "Phu Yen" },
  { id: 46, vi: "Quảng Bình", en: "Quang Binh" },
  { id: 47, vi: "Quảng Nam", en: "Quang Nam" },
  { id: 48, vi: "Quảng Ngãi", en: "Quang Ngai" },
  { id: 49, vi: "Quảng Ninh", en: "Quang Ninh" },
  { id: 50, vi: "Quảng Trị", en: "Quang Tri" },
  { id: 51, vi: "Sóc Trăng", en: "Soc Trang" },
  { id: 52, vi: "Sơn La", en: "Son La" },
  { id: 53, vi: "Tây Ninh", en: "Tay Ninh" },
  { id: 54, vi: "Thái Bình", en: "Thai Binh" },
  { id: 55, vi: "Thái Nguyên", en: "Thai Nguyen" },
  { id: 56, vi: "Thanh Hóa", en: "Thanh Hoa" },
  { id: 57, vi: "Thừa Thiên Huế", en: "Thua Thien Hue" },
  { id: 58, vi: "Tiền Giang", en: "Tien Giang" },
  { id: 59, vi: "Trà Vinh", en: "Tra Vinh" },
  { id: 60, vi: "Tuyên Quang", en: "Tuyen Quang" },
  { id: 61, vi: "Kiên Giang", en: "Kien Giang" },
  { id: 62, vi: "Vĩnh Long", en: "Vinh Long" },
  { id: 63, vi: "Vĩnh Phúc", en: "Vinh Phuc" },
  { id: 65, vi: "Yên Bái", en: "Yen Bai" },
  { id: 66, vi: "Khác", en: "Other" },
  { id: 69, vi: "Điện Biên", en: "Dien Bien" },
  { id: 70, vi: "Quốc tế", en: "International" },
  { id: 71, vi: "ĐBSCL", en: "Mekong Delta" },
  { id: 72, vi: "Hậu Giang", en: "Hau Giang" },
  { id: 73, vi: "Đắk Nông", en: "Dak Nong" },
]

function normalizeCityKey(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/^(tp\.?|thanh pho|tinh)\s+/g, "")
    .replace(/\b(city|province|vietnam|viet nam)\b/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
}

const CITY_LOOKUP = new Map<string, number>()
for (const entry of VIETNAMWORKS_CITIES) {
  CITY_LOOKUP.set(normalizeCityKey(entry.vi), entry.id)
  CITY_LOOKUP.set(normalizeCityKey(entry.en), entry.id)
  CITY_LOOKUP.set(String(entry.id), entry.id)
}

const EXTRA_ALIASES: Record<string, number> = {
  "hanoi": 24,
  "hn": 24,
  "ha noi": 24,
  "hcm": 29,
  "hcmc": 29,
  "tphcm": 29,
  "tp hcm": 29,
  "ho chi minh": 29,
  "saigon": 29,
  "sai gon": 29,
  "dn": 17,
  "danang": 17,
  "da nang": 17,
  "hp": 28,
  "haiphong": 28,
  "hai phong": 28,
  "ct": 15,
  "cantho": 15,
  "can tho": 15,
  "hue": 57,
  "vung tau": 3,
  "nha trang": 33,
  "da lat": 36,
  "dalat": 36,
  "bien hoa": 19,
  "thu duc": 29,
  "dbscl": 71,
}

for (const [alias, id] of Object.entries(EXTRA_ALIASES)) {
  CITY_LOOKUP.set(alias, id)
}

/**
 * Resolve a single city or comma-separated list of cities into deduplicated
 * VietnamWorks city IDs. Returns `{ ids, unknown }`.
 */
export function resolveLocationIds(locationInput: string): { ids: number[]; unknown: string[] } {
  const parts = locationInput
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean)

  const ids: number[] = []
  const seen = new Set<number>()
  const unknown: string[] = []

  for (const part of parts) {
    const key = normalizeCityKey(part)
    if (!key) continue // country-only token like "Vietnam" / "Việt Nam"
    const id = CITY_LOOKUP.get(key)
    if (id === undefined) {
      unknown.push(part)
    } else if (!seen.has(id)) {
      seen.add(id)
      ids.push(id)
    }
  }
  return { ids, unknown }
}
