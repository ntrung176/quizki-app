#!/usr/bin/env node
/**
 * Surgical IELTS 9.0 / TOEIC 990 QA Patch for grammar_120.json & grammar_60.json
 * Fixes ALL 30+ defective, duplicate-option, doubled-word, or missing-blank quiz items.
 */
import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve(process.cwd(), 'public', 'data', 'english');
const FILES = [path.join(DATA_DIR, 'grammar_120.json'), path.join(DATA_DIR, 'grammar_60.json')];

// Key: `${lessonId}:${0-based quiz index}` -> spotless replacement quiz object
const PATCHES = {
    'en_g69:2': {
        q: '____ students are in the class today?',
        options: ['How much', 'How many', 'How long', 'How often'],
        answer: 1,
        explain: 'Danh từ đếm được số nhiều "students" đi với "How many" để hỏi số lượng.',
        explainEn: '"How many" is used with plural countable nouns like "students".'
    },
    'en_g71:0': {
        q: 'She bought a ____ car yesterday.',
        options: ['red', 'redly', 'redness', 'redden'],
        answer: 0,
        explain: 'Trước danh từ "car" cần một tính từ mô tả ("red").',
        explainEn: 'An adjective ("red") is required before the noun "car".'
    },
    'en_g71:1': {
        q: 'The new delivery service is very ____.',
        options: ['fast', 'fastly', 'fastness', 'fasten'],
        answer: 0,
        explain: 'Sau động từ "to be" (is) cần một tính từ ("fast"); tiếng Anh không có từ "fastly".',
        explainEn: 'Use the adjective "fast" after "is" ("fastly" is not a valid English word).'
    },
    'en_g05:0': {
        q: 'They ____ to Paris three times since 2020.',
        options: ['have been', 'were being', 'has been', 'are going'],
        answer: 0,
        explain: 'Diễn tả trải nghiệm tính đến hiện tại với chủ ngữ số nhiều "They" -> dùng "have been".',
        explainEn: 'Use Present Perfect "have been" with plural subject "they" for life experience up to now.'
    },
    'en_g74:3': {
        q: 'We ____ that documentary last week.',
        options: ['have seen', 'saw', 'had seeing', 'were see'],
        answer: 1,
        explain: 'Có mốc thời gian đã chấm dứt rõ ràng trong quá khứ ("last week") nên bắt buộc chia Quá khứ đơn "saw".',
        explainEn: '"Last week" specifies a finished past time, so Past Simple "saw" is required.'
    },
    'en_g75:0': {
        q: 'The annual conference ____ at 9 a.m. next Monday according to the official program.',
        options: ['starts', 'is starting to', 'started', 'has started'],
        answer: 0,
        explain: 'Lịch trình cố định đã ấn định sẵn (hội nghị, tàu xe) dùng Hiện tại đơn "starts".',
        explainEn: 'Use Present Simple "starts" for fixed official timetables and schedules.'
    },
    'en_g75:1': {
        q: 'We ____ our key client in Singapore next Saturday; the tickets are already booked.',
        options: ['visited', 'are visiting', 'have visited', 'visit every'],
        answer: 1,
        explain: 'Kế hoạch cá nhân đã sắp xếp chắc chắn (đã đặt vé) dùng Hiện tại tiếp diễn "are visiting".',
        explainEn: 'Use Present Continuous "are visiting" for confirmed personal arrangements.'
    },
    'en_g75:2': {
        q: 'Hurry up! The express train to the airport ____ at 7:15 p.m.',
        options: ['leaves', 'left', 'has left already', 'is leave'],
        answer: 0,
        explain: 'Lịch chạy tàu xe cố định luôn dùng Hiện tại đơn "leaves".',
        explainEn: 'Fixed public transport timetables take the Present Simple ("leaves").'
    },
    'en_g75:3': {
        q: 'I ____ dinner with my project team tomorrow evening at 7 p.m.',
        options: ['am having', 'had', 'have had', 'am have'],
        answer: 0,
        explain: 'Cuộc hẹn đã lên lịch cụ thể cho ngày mai dùng Hiện tại tiếp diễn "am having".',
        explainEn: 'Use Present Continuous "am having" for a definite appointment arranged for tomorrow.'
    },
    'en_g11:1': {
        q: 'They ____ the report before the supervisor arrived.',
        options: ['had completed', 'have completed', 'were complete', 'will complete'],
        answer: 0,
        explain: 'Hành động hoàn tất trước một mốc quá khứ khác ("before the supervisor arrived") dùng Quá khứ hoàn thành "had completed".',
        explainEn: 'Use Past Perfect "had completed" for an action finished before another past event.'
    },
    'en_g17:0': {
        q: 'We are looking forward to ____ the new product next month.',
        options: ['launch', 'launching', 'launched', 'launches'],
        answer: 1,
        explain: 'Trong cụm "look forward to", "to" là giới từ nên sau nó bắt buộc dùng V-ing ("launching").',
        explainEn: '"To" in "look forward to" is a preposition, so it must be followed by the gerund "launching".'
    },
    'en_g17:1': {
        q: 'The company is committed to ____ customer satisfaction.',
        options: ['improve', 'improving', 'improved', 'improvement of'],
        answer: 1,
        explain: 'Sau "be committed to" (cam kết làm gì) bắt buộc dùng V-ing ("improving").',
        explainEn: '"Be committed to" takes a gerund ("improving"), not a bare infinitive.'
    },
    'en_g17:2': {
        q: 'Our department is dedicated ____ waste across all branches.',
        options: ['to reduce', 'to reducing', 'for reduce', 'in reducing'],
        answer: 1,
        explain: 'Cấu trúc "be dedicated to + V-ing" (tận tâm/cống hiến cho việc gì) -> "to reducing".',
        explainEn: '"Be dedicated to" requires the preposition "to" followed by a gerund ("to reducing").'
    },
    'en_g18:0': {
        q: 'He asked her ____ the financial documents before the meeting.',
        options: ['to bring', 'bring', 'bringing', 'brought'],
        answer: 0,
        explain: 'Cấu trúc "ask + someone + to V" (yêu cầu ai làm gì) -> "to bring".',
        explainEn: '"Ask + object" takes a to-infinitive ("to bring").'
    },
    'en_g18:1': {
        q: 'The manager let us ____ early on Friday to avoid heavy traffic.',
        options: ['leave', 'to leave', 'leaving', 'left'],
        answer: 0,
        explain: 'Sau động từ sai khiến "let + O" bắt buộc dùng động từ nguyên mẫu không "to" (V-bare: "leave").',
        explainEn: '"Let + object" is followed by a bare infinitive without "to" ("leave").'
    },
    'en_g19:0': {
        q: 'The official contract ____ by the regional director last week.',
        options: ['was signed', 'signed', 'has signed', 'was signing'],
        answer: 0,
        explain: 'Câu bị động ở thì Quá khứ đơn ("last week", đã có sẵn "by the regional director") -> "was signed".',
        explainEn: 'Passive voice in Past Simple ("last week") requires "was signed" ("by" is already in the sentence).'
    },
    'en_g19:1': {
        q: 'The urgent project ____ to the senior engineering team yesterday.',
        options: ['was assigned', 'assigned', 'has assigning', 'was assign'],
        answer: 0,
        explain: 'Câu bị động Quá khứ đơn (đã có sẵn giới từ "to" sau chỗ trống) -> "was assigned".',
        explainEn: 'Use Past Simple passive "was assigned" since "to" already follows the blank.'
    },
    'en_g21:1': {
        q: 'A large ____ of applicants were invited to the second interview.',
        options: ['number', 'numerous', 'numbered', 'numerically'],
        answer: 0,
        explain: 'Sau mạo từ + tính từ ("A large ____ of") cần danh từ "number" (cụm "a number of").',
        explainEn: 'A noun ("number") is required after "A large" to complete the quantifier "a number of".'
    },
    'en_g26:1': {
        q: 'The trainees assembled the entire prototype ____.',
        options: ['by themselves', 'by them', 'by themself', 'by theirselves'],
        answer: 0,
        explain: 'Cụm "by + đại từ phản thân" mang nghĩa "tự mình làm"; với chủ ngữ số nhiều "trainees" dùng "by themselves".',
        explainEn: '"By themselves" means alone or without help; "themself/theirselves" are non-standard here.'
    },
    'en_g26:2': {
        q: 'She introduced ____ to the keynote speaker after the session.',
        options: ['herself', 'her', 'she', 'hers'],
        answer: 0,
        explain: 'Chủ ngữ và tân ngữ là cùng một người ("She" tự giới thiệu mình) nên dùng đại từ phản thân "herself".',
        explainEn: 'Use the reflexive pronoun "herself" when the subject and object are the same person.'
    },
    'en_g26:3': {
        q: 'He repaired the faulty printer ____ without calling IT support.',
        options: ['by himself', 'by herself', 'by themselves', 'by him'],
        answer: 0,
        explain: 'Chủ ngữ là "He" nên cụm "tự mình làm" phải dùng "by himself".',
        explainEn: 'Use "by himself" to match the singular masculine subject "he".'
    },
    'en_g20:0': {
        q: 'It is widely believed that ____ new safety standards will reduce accidents.',
        options: ['implementing', 'implemented', 'to be implement', 'implementation of the'],
        answer: 0,
        explain: 'Trong mệnh đề sau "that", cần danh động từ "implementing" làm chủ ngữ đi trực tiếp với tân ngữ "new safety standards".',
        explainEn: 'Gerund "implementing" acts cleanly as the subject taking the direct object "new safety standards".'
    },
    'en_g20:1': {
        q: 'The renovation project is expected to ____ by the end of the quarter.',
        options: ['be completed', 'completed', 'completing', 'have complete'],
        answer: 0,
        explain: 'Cấu trúc bị động nguyên mẫu "be expected to + be V3" -> "be completed".',
        explainEn: '"Be expected to" requires the passive infinitive "be completed".'
    },
    'en_g23:0': {
        q: 'All factory workers must strictly follow the updated ____.',
        options: ['safety regulations', 'safely regulations', 'safe regulation\'s', 'regulate safety'],
        answer: 0,
        explain: 'Cụm danh từ ghép chuẩn công sở là "safety regulations" (danh từ đứng trước bổ nghĩa không thêm -s).',
        explainEn: 'Standard compound noun: singular modifier noun + plural head noun ("safety regulations").'
    },
    'en_g32:0': {
        q: 'The historic building ____ in 1920 has been converted into a museum.',
        options: ['built', 'building', 'which built', 'was built'],
        answer: 0,
        explain: 'Rút gọn mệnh đề quan hệ bị động ("which was built") còn quá khứ phân từ V3 -> "built".',
        explainEn: 'Reduced passive relative clause ("which was built") shortens directly to past participle "built".'
    },
    'en_g40:1': {
        q: 'She got the mechanic ____ the brakes before her road trip.',
        options: ['to inspect', 'inspected', 'inspecting', 'inspect'],
        answer: 0,
        explain: 'Cấu trúc nhờ vả chủ động với "get": get + someone + to V -> "to inspect" (khác với have sb V-bare).',
        explainEn: 'Active causative with "get" uses "get + person + to-infinitive" ("to inspect").'
    },
    'en_g45:3': {
        q: 'The committee is responsible for reviewing the annual budget and ____ quarterly forecasts.',
        options: ['approving', 'approve', 'approved', 'to approve'],
        answer: 0,
        explain: 'Cấu trúc song song với "and": phía trước là "reviewing" (V-ing) nên phía sau cũng phải là V-ing ("approving").',
        explainEn: 'Parallelism with "and" requires the matching gerund form "approving" to pair with "reviewing".'
    },
    'en_g53:0': {
        q: 'Please remember ____ the main doors before you leave the office.',
        options: ['to lock', 'locking', 'locked', 'lock'],
        answer: 0,
        explain: '"Remember + to V" mang nghĩa nhớ phải làm việc gì chưa làm (khác với "remember + V-ing": nhớ việc đã làm rồi).',
        explainEn: '"Remember + to V" means not forgetting a future duty; "remember + V-ing" recalls a past memory.'
    },
    'en_g53:2': {
        q: 'I clearly remember ____ that contract on your desk yesterday afternoon.',
        options: ['leaving', 'to leave', 'left', 'to leaving'],
        answer: 0,
        explain: '"Remember + V-ing" diễn tả ký ức về một hành động đã thực sự xảy ra trong quá khứ.',
        explainEn: 'Use "remember + V-ing" ("leaving") to recall a completed past event.'
    },
    'en_g105:2': {
        q: 'The school ____ announced a revised schedule for the upcoming semester.',
        options: ['principle', 'principal', 'advise', 'effect'],
        answer: 1,
        explain: '"Principal" (hiệu trưởng / người đứng đầu), còn "principle" mang nghĩa nguyên tắc/định lý.',
        explainEn: '"Principal" refers to the head of a school; "principle" means a fundamental rule or belief.'
    },
    'en_g118:3': {
        q: 'Which sentence correctly uses a semicolon to fix a comma splice?',
        options: [
            'The market crashed, investors panicked immediately.',
            'The market crashed; investors panicked immediately.',
            'The market crashed; because investors panicked immediately.',
            'The market crashed, however, investors panicked immediately.'
        ],
        answer: 1,
        explain: 'Dấu chấm phẩy (;) nối trực tiếp 2 mệnh đề độc lập có liên hệ chặt chẽ mà không cần liên từ phụ thuộc (cấm dùng "; because").',
        explainEn: 'A semicolon cleanly joins two closely related independent clauses without a subordinating conjunction.'
    },
    'en_g120:2': {
        q: 'Which sentence replaces a wordy prepositional phrase with the most concise academic wording?',
        options: [
            'We met in order for the purpose of reviewing the audit.',
            'We met to review the audit.',
            'We met with a view toward the reviewing of the audit.',
            'We had a meeting that was aimed at reviewing of the audit.'
        ],
        answer: 1,
        explain: 'Dùng trực tiếp "to review" gọn gàng và chuẩn xác hơn hẳn các cụm rườm rà, thừa chữ.',
        explainEn: '"To review" expresses purpose concisely without redundant padding.'
    }
};

let patchedTotal = 0;
for (const filePath of FILES) {
    if (!fs.existsSync(filePath)) continue;
    const db = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    let filePatched = 0;
    for (const mod of db.modules || []) {
        for (const item of mod.items || []) {
            if (!Array.isArray(item.quiz)) continue;
            item.quiz.forEach((_, idx) => {
                const key = `${item.id}:${idx}`;
                if (PATCHES[key]) {
                    item.quiz[idx] = PATCHES[key];
                    filePatched++;
                }
            });
        }
    }
    db.updatedAt = new Date().toISOString();
    fs.writeFileSync(filePath, JSON.stringify(db, null, 2), 'utf8');
    patchedTotal = filePatched;
    console.log(`Patched ${path.basename(filePath)}: ${filePatched} quiz items fixed.`);
}

// Re-verify 0 remaining defects!
const verifyDb = JSON.parse(fs.readFileSync(FILES[0], 'utf8'));
let remaining = 0;
for (const m of verifyDb.modules) {
    for (const it of m.items) {
        (it.quiz || []).forEach((q, idx) => {
            const opts = (q.options || []).map(o => String(o).trim());
            const ans = opts[q.answer] || '';
            const lowerOpts = opts.map(o => o.toLowerCase());
            const filled = q.q.replace(/_+/, ans);
            const dupWord = filled.match(/\b([a-z]+)\s+\1\b/i);
            const hasDupWord = dupWord && !['had', 'that'].includes(dupWord[1].toLowerCase());
            if (opts.length !== 4 || new Set(lowerOpts).size < 4 || hasDupWord) {
                console.log('STILL BAD:', it.id, 'Q' + (idx + 1), q.q, opts);
                remaining++;
            }
        });
    }
}
console.log('GRAMMAR_QA_VERIFY:', { patchedTotal, remainingDefects: remaining, totalLessons: verifyDb.totalPoints, totalQuiz: verifyDb.totalQuiz });
