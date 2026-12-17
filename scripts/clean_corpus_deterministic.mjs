#!/usr/bin/env node
/**
 * Instant Deterministic Cleaner for QuizKi Open English Corpus (6,532 words)
 * - Strips archaic/obscure dictionary tags like "(từ hiếm,nghĩa hiếm)", "(từ cổ)", etc.
 * - Drops obscure leading clauses when cleaner modern meanings exist after ';'
 * - Syncs curated TOEIC/IELTS meanings, Word Families & Examples from themed_decks.json
 */
import fs from 'node:fs';
import path from 'node:path';

const DIR = path.resolve(process.cwd(), 'public', 'data', 'english');

// High-frequency core words whose raw Wiktionary/FreeDict first sense was archaic or math-only
const CORE_MEANING_OVERRIDES = {
  say: 'nói, phát biểu, cho rằng',
  vacation: 'kỳ nghỉ, ngày nghỉ phép',
  dividend: 'cổ tức, tiền lãi cổ phần',
  equity: 'vốn chủ sở hữu; sự công bằng',
  goods: 'hàng hóa, sản phẩm thương mại',
  conference: 'hội nghị, buổi hội thảo',
  client: 'khách hàng, thân chủ',
  capital: 'vốn đầu tư; thủ đô; viết hoa',
  interest: 'lãi suất; mối quan tâm; lợi ích',
  stock: 'cổ phiếu; hàng tồn kho',
  bond: 'trái phiếu; sự gắn kết',
  bill: 'hóa đơn; dự luật; tờ tiền',
  firm: 'công ty, hãng; vững chắc',
  plant: 'nhà máy, phân xưởng; thực vật',
  branch: 'chi nhánh; nhánh cây',
  account: 'tài khoản; bản báo cáo; lý do',
  balance: 'số dư tài khoản; sự cân bằng',
  return: 'lợi nhuận đầu tư; sự trở lại; trả lại',
  margin: 'biên lợi nhuận; lề trang',
  share: 'cổ phần, cổ phiếu; chia sẻ',
  note: 'ghi chú; tiền giấy; lưu ý',
  order: 'đơn đặt hàng; mệnh lệnh; thứ tự',
  draft: 'bản nháp; hối phiếu',
  post: 'chức vụ, vị trí; bài đăng; bưu điện',
  board: 'ban giám đốc; bảng; lên tàu/máy bay',
  charge: 'chi phí, lệ phí; phụ trách; sạc pin',
  fine: 'tiền phạt; tốt đẹp, ổn',
  fair: 'hội chợ thương mại; công bằng',
  book: 'đặt chỗ trước; cuốn sách; sổ sách kế toán',
  file: 'hồ sơ, tệp tin; nộp đơn',
  issue: 'vấn đề; số phát hành; ban hành',
  term: 'điều khoản; kỳ hạn; thuật ngữ',
  cover: 'chi trả, bao gồm; bìa sách; che phủ',
  figure: 'con số, số liệu; nhân vật',
  ground: 'cơ sở, lý do; mặt đất',
  quarter: 'quý (3 tháng); một phần tư',
  run: 'vận hành, điều hành; chạy',
  lead: 'dẫn đầu, lãnh đạo; khách hàng tiềm năng',
  base: 'trụ sở, nền tảng; đặt căn cứ',
  rate: 'tỷ lệ, mức giá, lãi suất; đánh giá',
  shift: 'ca làm việc; sự chuyển dịch',
  chair: 'chủ tọa, chủ tịch; cái ghế',
  suit: 'phù hợp, đáp ứng; bộ com-lê; vụ kiện',
  match: 'tương xứng, khớp; trận đấu',
  check: 'kiểm tra; tấm séc; hóa đơn',
  register: 'đăng ký; sổ ghi danh; máy tính tiền',
  reserve: 'đặt trước; dự trữ',
  pitch: 'bài chào hàng/gọi vốn; cao độ',
  yield: 'lợi suất, sản lượng; mang lại',
  grant: 'khoản tài trợ; cấp phép',
  trust: 'quỹ tín thác; sự tin tưởng',
  venture: 'dự án mạo hiểm, liên doanh',
  launch: 'ra mắt (sản phẩm), khởi động',
  close: 'chốt (hợp đồng), đóng cửa; gần gũi',
  hold: 'tổ chức (cuộc họp); nắm giữ; chờ máy',
  meet: 'đáp ứng (nhu cầu/hạn chót); gặp gỡ',
  address: 'giải quyết (vấn đề); địa chỉ; phát biểu',
  secure: 'đạt được, bảo đảm; an toàn',
  project: 'dự án; dự báo, ước tính',
  contract: 'hợp đồng; thu hẹp lại',
  present: 'trình bày, thuyết trình; hiện tại; món quà',
  object: 'phản đối; vật thể, mục tiêu',
  subject: 'chủ đề, môn học; chịu tác động của',
  mean: 'có nghĩa là; trung bình; có ý định',
  record: 'hồ sơ, kỷ lục; ghi chép, thu âm',
  export: 'xuất khẩu; mặt hàng xuất khẩu',
  import: 'nhập khẩu; hàng nhập khẩu',
  refund: 'hoàn tiền; khoản tiền hoàn lại',
  permit: 'giấy phép; cho phép',
  transfer: 'chuyển khoản, thuyên chuyển công tác',
  discount: 'chiết khấu, giảm giá',
  upgrade: 'nâng cấp, cải thiện',
  schedule: 'lịch trình, kế hoạch; lên lịch',
  budget: 'ngân sách; lập ngân sách',
  audit: 'kiểm toán; rà soát hồ sơ',
  merge: 'sáp nhập (doanh nghiệp), hợp nhất',
  resume: 'tiếp tục lại; sơ yếu lý lịch (CV)',
  apply: 'nộp đơn ứng tuyển; áp dụng',
  promote: 'thăng chức; quảng bá sản phẩm',
  retire: 'nghỉ hưu',
  resign: 'từ chức, xin nghỉ việc',
  hire: 'tuyển dụng, thuê nhân sự',
  staff: 'đội ngũ nhân viên',
  deadline: 'hạn chót hoàn thành',
  invoice: 'hóa đơn thanh toán',
  receipt: 'biên lai, hóa đơn mua hàng',
  warranty: 'chính sách bảo hành',
  agenda: 'chương trình nghị sự cuộc họp',
  venue: 'địa điểm tổ chức sự kiện',
  itinerary: 'lịch trình chuyến đi công tác',
  reimburse: 'hoàn trả chi phí công tác',
  comply: 'tuân thủ (quy định, tiêu chuẩn)',
  eligible: 'đủ điều kiện, thích hợp',
  mandatory: 'bắt buộc theo quy định',
  tentative: 'dự kiến, tạm thời (chưa chốt)',
  complimentary: 'miễn phí (tặng kèm cho khách)',
  adjacent: 'nằm liền kề, sát cạnh',
  repertoire: 'vốn kỹ năng, danh mục tiết mục biểu diễn',
  obtain: 'đạt được, thu được, giành được',
  distribution: 'sự phân phối, sự phân bổ',
  asset: 'tài sản, nguồn lực giá trị',
  liability: 'nợ phải trả; trách nhiệm pháp lý',
  revenue: 'doanh thu',
  overhead: 'chi phí vận hành cố định',
  benchmark: 'tiêu chuẩn đối chiếu, cột mốc chuẩn',
  consensus: 'sự đồng thuận chung',
  allocate: 'phân bổ (ngân sách/nguồn lực)',
  mitigate: 'giảm thiểu (rủi ro/tác động xấu)',
  sustainable: 'bền vững, có thể duy trì lâu dài',
};

const ARCHAIC_SEGMENT_RE = /\((?:từ\s*hiếm|nghĩa\s*hiếm|từ\s*cổ|nghĩa\s*cổ|cũ|lóng|tục|thô\s*tục|sử\s*học|quân\s*sự|động\s*vật|thực\s*vật|giải\s*phẫu|hoá\s*học|toán\s*học|thiên\s*văn|địa\s*chất|hàng\s*hải|kiến\s*trúc|tôn\s*giáo|như\s*trên)[^)]*\)/gi;

const cleanMeaningText = (raw, word) => {
  const lower = String(word || '').trim().toLowerCase();
  if (CORE_MEANING_OVERRIDES[lower]) {
    return CORE_MEANING_OVERRIDES[lower];
  }
  let text = String(raw || '').trim();
  if (!text) return '';

  const parts = text
    .split(/[;；]/)
    .map(p => p.trim())
    .filter(Boolean);

  // Drop segments explicitly marked as rare/archaic if non-archaic segments exist
  const modernParts = parts.filter(p => !/\((?:từ\s*hiếm|nghĩa\s*hiếm|từ\s*cổ|nghĩa\s*cổ)/i.test(p));
  const selected = (modernParts.length > 0 ? modernParts : parts)
    .map(p => p
      .replace(ARCHAIC_SEGMENT_RE, '')
      .replace(/\((?:thông\s*tục|từ\s*Mỹ[^)]*|nghĩa\s*Mỹ[^)]*|từ\s*Anh[^)]*|nghĩa\s*bóng|số\s*nhiều|thường\s*dùng[^)]*)\)/gi, '')
      .replace(/\s{2,}/g, ' ')
      .replace(/^[,;:\-\s]+|[,;:\-\s]+$/g, '')
      .trim()
    )
    .filter(p => p.length >= 2);

  // Deduplicate & keep up to 2 crisp meanings max (< 95 chars)
  const unique = [];
  const seen = new Set();
  for (const seg of selected) {
    const k = seg.toLowerCase();
    if (!seen.has(k)) {
      seen.add(k);
      unique.push(seg);
      if (unique.length >= 2) break;
    }
  }
  let out = unique.join('; ');
  if (out.length > 105) {
    out = out.slice(0, 102).replace(/[,;\s]+[^,;\s]*$/, '').trim();
  }
  return out || text.slice(0, 95);
};

// Load themed_decks.json lookup map so curated commercial definitions flow into open packs too
const themed = JSON.parse(fs.readFileSync(path.join(DIR, 'themed_decks.json'), 'utf8'));
const curatedMap = new Map();
for (const deck of themed.decks || []) {
  for (const w of deck.words || []) {
    if (w?.front) curatedMap.set(w.front.trim().toLowerCase(), w);
  }
}

const summary = {};
for (const pack of ['tsl.json', 'nawl.json', 'bsl.json', 'ngsl.json']) {
  const filePath = path.join(DIR, pack);
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  let cleanedCount = 0;
  let syncedCurated = 0;

  for (const item of data.words || []) {
    const key = String(item.w || '').trim().toLowerCase();
    const cur = curatedMap.get(key);
    if (cur) {
      item.m = cur.back || item.m;
      if (cur.ipa) item.p = cur.ipa;
      if (cur.wordFamily) item.wf = cur.wordFamily;
      if (cur.example) item.ex = cur.example;
      if (cur.exampleMeaning) item.exm = cur.exampleMeaning;
      if (cur.definitionEn) item.en = cur.definitionEn;
      syncedCurated++;
      continue;
    }
    const nextM = cleanMeaningText(item.m, item.w);
    if (nextM && nextM !== item.m) {
      item.m = nextM;
      cleanedCount++;
    }
  }

  data.cleanedAt = new Date().toISOString();
  fs.writeFileSync(filePath, JSON.stringify(data), 'utf8');
  summary[pack] = { total: data.words.length, cleanedCount, syncedCurated };
}

console.log('DETERMINISTIC_CLEAN_DONE:', JSON.stringify(summary));
