/**
 * Timed Diagnostic Mini-Tests for TOEIC (10–990 Estimator) & IELTS (Band 4.0–9.0 Estimator)
 * Combines Multi-Accent Listening Audio, Grammar/Lexis, and Reading Comprehension.
 */

import { EXTRA_ENGLISH_MINI_TESTS } from './englishMiniTestExtra.js';
import { TOEIC_HALF_TEST } from './toeicHalfTestData.js';
import { IELTS_FULL_READING_TEST } from './ieltsFullReadingData.js';
import { IELTS_LISTENING_COMPLETION_TEST } from './ieltsListeningCompletionData.js';

const normalizeFillAnswer = (raw) =>
    String(raw ?? '')
        .toLowerCase()
        .replace(/[£$€,]/g, '')
        .replace(/\s+/g, ' ')
        .trim();

export const isExamQuestionCorrect = (question, userAnswer) => {
    if (!question) return false;
    if (question.questionType === 'fill_blank') {
        const cleaned = normalizeFillAnswer(userAnswer);
        if (!cleaned) return false;
        const accepted = (question.acceptedAnswers || []).map(normalizeFillAnswer);
        return accepted.includes(cleaned);
    }
    return userAnswer === question.correctIndex;
};

export const isExamQuestionAnswered = (question, userAnswer) => {
    if (!question) return false;
    if (question.questionType === 'fill_blank') {
        return typeof userAnswer === 'string' && userAnswer.trim().length > 0;
    }
    return userAnswer !== undefined && userAnswer !== null;
};

export const estimateToeicScore = (lCorrect, lTotal, rCorrect, rTotal) => {
    const lRatio = lTotal > 0 ? lCorrect / lTotal : 0;
    const rRatio = rTotal > 0 ? rCorrect / rTotal : 0;
    const round5 = (n) => Math.max(5, Math.min(495, Math.round(n / 5) * 5));
    const listeningScore = round5(120 + lRatio * 375);
    const readingScore = round5(100 + rRatio * 395);
    const totalScore = Math.min(990, listeningScore + readingScore);
    let cefr = 'A2';
    if (totalScore >= 945) cefr = 'C1';
    else if (totalScore >= 785) cefr = 'B2';
    else if (totalScore >= 550) cefr = 'B1';
    return { listeningScore, readingScore, totalScore, cefr };
};

export const estimateIeltsBand = (correct, total) => {
    const ratio = total > 0 ? correct / total : 0;
    const raw = 4.0 + ratio * 5.0;
    const band = Math.min(9.0, Math.max(4.0, Math.round(raw * 2) / 2));
    let cefr = 'B1';
    if (band >= 8.5) cefr = 'C2';
    else if (band >= 7.0) cefr = 'C1';
    else if (band >= 5.5) cefr = 'B2';
    return { band: band.toFixed(1), cefr };
};

const BASE_ENGLISH_MINI_TESTS = [
    {
        id: 'mini_toeic_diagnostic',
        examType: 'toeic',
        badge: 'TOEIC Diagnostic • 10 Phút',
        title: 'Đề Thi Thử TOEIC Nhanh (Listening + Reading)',
        subtitle: '12 câu chuẩn format ETS: Nghe đa giọng US/UK/AU/CA (4 câu), Part 5 Ngữ pháp & Từ loại (4 câu), Part 7 Đọc hiểu Email (4 câu).',
        durationMinutes: 10,
        questions: [
            // Listening (4 questions)
            {
                id: 'mt_l1',
                skill: 'Listening',
                skillTab: 'dictation',
                section: 'Listening • Part 2',
                accent: 'en-GB',
                audioScript: 'Who is responsible for coordinating the client orientation on Monday?',
                prompt: 'Nghe câu hỏi (giọng Anh - UK) và chọn phản hồi phù hợp nhất:',
                options: [
                    'In the third-floor auditorium.',
                    'Ms. Takahashi from Human Resources.',
                    'Yes, it lasted about forty minutes.',
                    'The brochure has already been printed.'
                ],
                correctIndex: 1,
                explanation: 'Câu hỏi bắt đầu bằng "Who is responsible for..." → đáp án chỉ người: Ms. Takahashi from Human Resources.'
            },
            {
                id: 'mt_l2',
                skill: 'Listening',
                skillTab: 'dictation',
                section: 'Listening • Part 2',
                accent: 'en-AU',
                audioScript: 'Has the shipping invoice been approved by the accounting department yet?',
                prompt: 'Nghe câu hỏi (giọng Úc - AU) và chọn phản hồi tự nhiên nhất:',
                options: [
                    'No, they are still verifying the customs fee.',
                    'By express air freight.',
                    'Next Tuesday at eleven o’clock.',
                    'I bought two boxes of envelopes.'
                ],
                correctIndex: 0,
                explanation: 'Câu hỏi Yes/No thì hiện tại hoàn thành ("Has the shipping invoice been approved yet?") → "No, they are still verifying..." khớp hoàn toàn.'
            },
            {
                id: 'mt_l3',
                skill: 'Listening',
                skillTab: 'dictation',
                section: 'Listening • Part 3 (2 Giọng)',
                accent: 'en-US / en-GB',
                dialogueTurns: [
                    { speaker: 'Woman', gender: 'female', accent: 'en-US', text: 'Excuse me, did they move the 8:15 express train to Greenfield? The monitor near Platform 2 is blank.' },
                    { speaker: 'Man', gender: 'male', accent: 'en-GB', text: 'Yes, due to scheduled track maintenance, it will depart from Platform 6 instead of Platform 2 today.' },
                    { speaker: 'Woman', gender: 'female', accent: 'en-US', text: 'Thanks for letting me know—I will head over to Platform 6 right away.' }
                ],
                audioScript: 'Woman: Excuse me, did they move the 8:15 express train to Greenfield? Man: Yes, due to scheduled track maintenance, it will depart from Platform 6 instead of Platform 2 today.',
                prompt: 'Nghe hội thoại nhà ga 2 giọng (Mỹ–Anh): Chuyến tàu 8:15 sẽ khởi hành từ sân ga nào?',
                options: ['Platform 2', 'Platform 4', 'Platform 6', 'Platform 8'],
                correctIndex: 2,
                explanation: 'Người đàn ông nói rõ: "it will depart from Platform 6 instead of Platform 2 today" (bẫy số cũ Platform 2).'
            },
            {
                id: 'mt_l4',
                skill: 'Listening',
                skillTab: 'dictation',
                section: 'Listening • Part 4',
                accent: 'en-CA',
                audioScript: 'Thank you for calling Crestline Electronics. Our warranty service line is experiencing high call volume. For faster assistance, submit your serial number online to receive a replacement voucher within twenty-four hours.',
                prompt: 'Nghe tin nhắn thoại (giọng Canada - CA): Khách hàng được khuyên làm gì để được hỗ trợ nhanh hơn?',
                options: [
                    'Visit the nearest retail showroom',
                    'Submit their serial number on the website',
                    'Call back after 5:00 P.M.',
                    'Mail the damaged product immediately'
                ],
                correctIndex: 1,
                explanation: 'Audio nói: "For faster assistance, submit your serial number online..." → nộp số seri trực tuyến.'
            },

            // Reading Part 5 (4 questions)
            {
                id: 'mt_r1',
                skill: 'Grammar & Part 5',
                skillTab: 'part5',
                section: 'Reading • Part 5',
                prompt: 'All quarterly expenditure reports must be submitted ____ by the branch director.',
                options: ['direct', 'directly', 'direction', 'directive'],
                correctIndex: 1,
                explanation: 'Cần trạng từ bổ nghĩa cho phân từ "submitted" → directly (trực tiếp).'
            },
            {
                id: 'mt_r2',
                skill: 'Grammar & Part 5',
                skillTab: 'part5',
                section: 'Reading • Part 5',
                prompt: '____ the unexpected supply shortage, the assembly line achieved 98% of its monthly quota.',
                options: ['Although', 'Despite', 'Unless', 'Because'],
                correctIndex: 1,
                explanation: 'Phía sau là cụm danh từ "the unexpected supply shortage" mang nghĩa nhượng bộ → Despite.'
            },
            {
                id: 'mt_r3',
                skill: 'Grammar & Part 5',
                skillTab: 'part5',
                section: 'Reading • Part 5',
                prompt: 'The board strongly recommends that every supervisor ____ the cybersecurity briefing.',
                options: ['attends', 'attended', 'attend', 'attending'],
                correctIndex: 2,
                explanation: 'Thức giả định sau "recommends that + S + V-bare" → attend.'
            },
            {
                id: 'mt_r4',
                skill: 'Grammar & Part 5',
                skillTab: 'part5',
                section: 'Reading • Part 5',
                prompt: 'Subscribers who renew their annual membership early are ____ for a 20% discount.',
                options: ['eligible', 'mandatory', 'tentative', 'adjacent'],
                correctIndex: 0,
                explanation: 'Collocation TOEIC kinh điển: be eligible for + N (đủ điều kiện nhận ưu đãi).'
            },

            // Reading Part 7 Mini Passage (4 questions)
            {
                id: 'mt_p7_1',
                skill: 'Reading Comprehension',
                skillTab: 'reading',
                section: 'Reading • Part 7',
                passage: 'NOTICE: Starting July 1, Oakridge Coworking Space will extend weekday operating hours until 10:00 P.M. Weekend hours remain 9:00 A.M. to 6:00 P.M. Members on the Flex Plan ($140/month) receive 10 hours of complimentary meeting room credits each month, while Dedicated Desk members ($260/month) receive unlimited meeting room access with prior online booking. Please note that the rooftop terrace will be closed on July 4 for solar panel installation.',
                prompt: 'What change takes effect on July 1 at Oakridge Coworking Space?',
                options: [
                    'Monthly membership fees will increase by 20%.',
                    'The facility will stay open later on weekdays.',
                    'Weekend hours will be extended until 10:00 P.M.',
                    'Meeting rooms will no longer require booking.'
                ],
                correctIndex: 1,
                explanation: 'Thông báo ghi: "Starting July 1... will extend weekday operating hours until 10:00 P.M." (mở cửa muộn hơn vào các ngày trong tuần).'
            },
            {
                id: 'mt_p7_2',
                skill: 'Reading Comprehension',
                skillTab: 'reading',
                section: 'Reading • Part 7',
                passage: 'NOTICE: Starting July 1, Oakridge Coworking Space will extend weekday operating hours until 10:00 P.M. Weekend hours remain 9:00 A.M. to 6:00 P.M. Members on the Flex Plan ($140/month) receive 10 hours of complimentary meeting room credits each month, while Dedicated Desk members ($260/month) receive unlimited meeting room access with prior online booking. Please note that the rooftop terrace will be closed on July 4 for solar panel installation.',
                prompt: 'What benefit is exclusive to Dedicated Desk members?',
                options: [
                    'Free parking in the underground garage',
                    'Unlimited access to meeting rooms when booked online',
                    'Access to the rooftop terrace on July 4',
                    'A $140 monthly subscription rate'
                ],
                correctIndex: 1,
                explanation: 'Dedicated Desk members ($260/month) được "unlimited meeting room access with prior online booking".'
            },
            {
                id: 'mt_p7_3',
                skill: 'Reading Comprehension',
                skillTab: 'reading',
                section: 'Reading • Part 7',
                passage: 'NOTICE: Starting July 1, Oakridge Coworking Space will extend weekday operating hours until 10:00 P.M. Weekend hours remain 9:00 A.M. to 6:00 P.M. Members on the Flex Plan ($140/month) receive 10 hours of complimentary meeting room credits each month, while Dedicated Desk members ($260/month) receive unlimited meeting room access with prior online booking. Please note that the rooftop terrace will be closed on July 4 for solar panel installation.',
                prompt: 'Why will the rooftop terrace be inaccessible on July 4?',
                options: [
                    'A private corporate banquet is scheduled there.',
                    'Heavy storms are forecasted.',
                    'Solar panels are being installed.',
                    'The elevator is undergoing inspection.'
                ],
                correctIndex: 2,
                explanation: 'Câu cuối ghi rõ: "closed on July 4 for solar panel installation".'
            },
            {
                id: 'mt_p7_4',
                skill: 'Reading Comprehension',
                skillTab: 'reading',
                section: 'Reading • Part 7',
                passage: 'NOTICE: Starting July 1, Oakridge Coworking Space will extend weekday operating hours until 10:00 P.M. Weekend hours remain 9:00 A.M. to 6:00 P.M. Members on the Flex Plan ($140/month) receive 10 hours of complimentary meeting room credits each month, while Dedicated Desk members ($260/month) receive unlimited meeting room access with prior online booking. Please note that the rooftop terrace will be closed on July 4 for solar panel installation.',
                prompt: 'How many free meeting room hours do Flex Plan members receive monthly?',
                options: ['4 hours', '6 hours', '10 hours', 'Unlimited hours'],
                correctIndex: 2,
                explanation: 'Flex Plan nhận "10 hours of complimentary meeting room credits each month".'
            }
        ]
    },
    {
        id: 'mini_ielts_diagnostic',
        examType: 'ielts',
        badge: 'IELTS Diagnostic • 12 Phút',
        title: 'Đề Kiểm Tra Đầu Vào IELTS (Ước Lượng Band 4.0–9.0)',
        subtitle: '12 câu chuẩn học thuật: IELTS Listening đa giọng (4 câu), Reading True/False/Not Given (4 câu), Academic Lexis & Grammar Range (4 câu).',
        durationMinutes: 12,
        questions: [
            // Listening (4)
            {
                id: 'mi_l1',
                skill: 'Listening',
                skillTab: 'dictation',
                section: 'IELTS Listening • Section 1',
                accent: 'en-GB',
                audioScript: 'The orientation tour was originally booked for Tuesday the fourteenth, but we have moved it to Thursday the sixteenth at half past nine.',
                prompt: 'Nghe (giọng Anh - UK): Buổi tham quan định hướng hiện diễn ra khi nào?',
                options: [
                    'Tuesday 14th at 9:30',
                    'Thursday 16th at 9:30',
                    'Thursday 16th at 9:15',
                    'Tuesday 16th at 10:30'
                ],
                correctIndex: 1,
                explanation: 'Bẫy tự sửa thông tin IELTS Section 1: đổi sang "Thursday the sixteenth at half past nine" (9:30).'
            },
            {
                id: 'mi_l2',
                skill: 'Listening',
                skillTab: 'dictation',
                section: 'IELTS Listening • Section 2',
                accent: 'en-AU',
                audioScript: 'Visitors can borrow audio guides free of charge from the foyer, though a refundable deposit of fifteen dollars is required for the headphones.',
                prompt: 'Nghe (giọng Úc - AU): Điều gì đúng về thiết bị hướng dẫn âm thanh?',
                options: [
                    'There is a non-refundable $15 rental fee.',
                    'The audio guide is free, with a $15 refundable deposit.',
                    'Headphones are only available to university students.',
                    'Audio guides must be booked two days ahead.'
                ],
                correctIndex: 1,
                explanation: '"free of charge... though a refundable deposit of fifteen dollars is required" (miễn phí, đặt cọc 15$ hoàn lại).'
            },
            {
                id: 'mi_l3',
                skill: 'Listening',
                skillTab: 'dictation',
                section: 'IELTS Listening • Section 3 (2 Giọng)',
                accent: 'en-GB / en-AU',
                dialogueTurns: [
                    { speaker: 'Tutor (Man)', gender: 'male', accent: 'en-GB', text: 'Maya, your literature review covers recent articles thoroughly, which is impressive.' },
                    { speaker: 'Maya (Woman)', gender: 'female', accent: 'en-AU', text: 'Thank you! Should I start drafting the final discussion chapter this week?' },
                    { speaker: 'Tutor (Man)', gender: 'male', accent: 'en-GB', text: 'Hold on—your sample size of twelve respondents is still too narrow to generalize nationwide. Try recruiting at least forty more.' }
                ],
                audioScript: 'Tutor: Your literature review covers recent articles thoroughly, Maya, yet your sample size of twelve respondents is too narrow to generalize nationwide.',
                prompt: 'Nghe hội thoại học thuật 2 giọng (Anh–Úc): Giảng viên góp ý điểm yếu nào trong nghiên cứu của Maya?',
                options: [
                    'Her literature review is outdated.',
                    'Her survey sample size is too small.',
                    'She missed the submission deadline.',
                    'Her statistical software crashed.'
                ],
                correctIndex: 1,
                explanation: 'Giảng viên khen literature review nhưng chỉ rõ "sample size of twelve respondents is still too narrow" (cỡ mẫu quá nhỏ).'
            },
            {
                id: 'mi_l4',
                skill: 'Listening',
                skillTab: 'dictation',
                section: 'IELTS Listening • Section 4',
                accent: 'en-CA',
                audioScript: 'Unlike chemical pesticides, introducing natural predators such as ladybugs suppresses aphid populations without degrading soil biodiversity.',
                prompt: 'Nghe bài giảng (giọng Canada - CA): Lợi thế chính của việc dùng thiên địch như bọ rùa là gì?',
                options: [
                    'It is cheaper than harvesting crops manually.',
                    'It controls pests while preserving soil biodiversity.',
                    'It eliminates the need for irrigation.',
                    'It doubles the speed of crop pollination.'
                ],
                correctIndex: 1,
                explanation: 'Audio nêu rõ: "suppresses aphid populations without degrading soil biodiversity" (diệt sâu hại mà không làm suy thoái đa dạng sinh học đất).'
            },

            // IELTS Academic Reading (4)
            {
                id: 'mi_r1',
                skill: 'Reading & Paraphrase',
                skillTab: 'reading',
                section: 'IELTS Reading • TFNG',
                passage: 'Vertical farming grows leafy greens in stacked indoor layers using hydroponic mist and LED lighting. Because water is continuously recirculated in closed loops, vertical farms consume up to 95 percent less water than open-field agriculture and can operate inside unused city warehouses year-round. However, high electricity bills for artificial lighting currently make staple grain crops like wheat and rice economically unviable indoors.',
                prompt: 'TRUE / FALSE / NOT GIVEN: Vertical farms use substantially less water than conventional outdoor farms.',
                options: ['TRUE', 'FALSE', 'NOT GIVEN'],
                correctIndex: 0,
                explanation: 'TRUE — "consume up to 95 percent less water than open-field agriculture" khớp hoàn toàn với "substantially less water".'
            },
            {
                id: 'mi_r2',
                skill: 'Reading & Paraphrase',
                skillTab: 'reading',
                section: 'IELTS Reading • TFNG',
                passage: 'Vertical farming grows leafy greens in stacked indoor layers using hydroponic mist and LED lighting. Because water is continuously recirculated in closed loops, vertical farms consume up to 95 percent less water than open-field agriculture and can operate inside unused city warehouses year-round. However, high electricity bills for artificial lighting currently make staple grain crops like wheat and rice economically unviable indoors.',
                prompt: 'TRUE / FALSE / NOT GIVEN: Vertical farming is currently a profitable method for producing staple crops such as rice and wheat.',
                options: ['TRUE', 'FALSE', 'NOT GIVEN'],
                correctIndex: 1,
                explanation: 'FALSE — Câu cuối khẳng định chi phí điện khiến lúa mì và gạo "economically unviable indoors" (không khả thi về kinh tế).'
            },
            {
                id: 'mi_r3',
                skill: 'Reading & Paraphrase',
                skillTab: 'reading',
                section: 'IELTS Reading • TFNG',
                passage: 'Vertical farming grows leafy greens in stacked indoor layers using hydroponic mist and LED lighting. Because water is continuously recirculated in closed loops, vertical farms consume up to 95 percent less water than open-field agriculture and can operate inside unused city warehouses year-round. However, high electricity bills for artificial lighting currently make staple grain crops like wheat and rice economically unviable indoors.',
                prompt: 'TRUE / FALSE / NOT GIVEN: Japan currently hosts more commercial vertical farms than Singapore.',
                options: ['TRUE', 'FALSE', 'NOT GIVEN'],
                correctIndex: 2,
                explanation: 'NOT GIVEN — Đoạn văn hoàn toàn không đề cập hay so sánh giữa Nhật Bản và Singapore.'
            },
            {
                id: 'mi_r4',
                skill: 'Reading & Paraphrase',
                skillTab: 'reading',
                section: 'IELTS Reading • Vocabulary',
                passage: 'Vertical farming grows leafy greens in stacked indoor layers using hydroponic mist and LED lighting. Because water is continuously recirculated in closed loops, vertical farms consume up to 95 percent less water than open-field agriculture and can operate inside unused city warehouses year-round. However, high electricity bills for artificial lighting currently make staple grain crops like wheat and rice economically unviable indoors.',
                prompt: 'In the passage, the word "unviable" is closest in meaning to:',
                options: ['impractical to sustain', 'extremely nutritious', 'environmentally toxic', 'legally prohibited'],
                correctIndex: 0,
                explanation: '"economically unviable" = không thể duy trì / không khả thi về mặt kinh tế → impractical to sustain.'
            },

            // Academic Lexis & Grammar Range (4)
            {
                id: 'mi_g1',
                skill: 'Academic Grammar',
                skillTab: 'grammar',
                section: 'IELTS Grammar Range',
                prompt: 'Not only ____ greenhouse gas emissions, but public rail expansion also eases urban congestion.',
                options: ['it reduces', 'does it reduce', 'reduces it', 'is it reduce'],
                correctIndex: 1,
                explanation: 'Đảo ngữ Band 8.0 với "Not only" đầu câu → does it reduce.'
            },
            {
                id: 'mi_g2',
                skill: 'Academic Grammar',
                skillTab: 'grammar',
                section: 'IELTS Academic Lexis',
                prompt: 'Governments must implement decisive policies to ____ the adverse effects of rapid coastal erosion.',
                options: ['mitigate', 'exacerbate', 'speculate', 'fluctuate'],
                correctIndex: 0,
                explanation: 'Collocation IELTS Band 8.0: mitigate the adverse effects (giảm thiểu tác động tiêu cực).'
            },
            {
                id: 'mi_g3',
                skill: 'Academic Grammar',
                skillTab: 'grammar',
                section: 'IELTS Task 1 Comparison',
                prompt: 'Electricity generated from wind turbines in 2024 was nearly twice ____ that produced in 2016.',
                options: ['higher', 'as high as', 'more than', 'so high as'],
                correctIndex: 1,
                explanation: 'Cấu trúc so sánh gấp bội chuẩn Task 1: twice as high as.'
            },
            {
                id: 'mi_g4',
                skill: 'Academic Grammar',
                skillTab: 'grammar',
                section: 'IELTS Coherence',
                prompt: 'Urban cycling lanes improve commuter safety; ____, they encourage healthier daily routines.',
                options: ['nevertheless', 'whereas', 'furthermore', 'despite'],
                correctIndex: 2,
                explanation: 'Hai vế bổ sung ý tích cực cùng chiều và ngăn cách bằng dấu chấm phẩy + dấu phẩy → trạng từ liên kết Furthermore.'
            }
        ]
    }
];

export const ENGLISH_MINI_TESTS = [
    TOEIC_HALF_TEST,
    IELTS_LISTENING_COMPLETION_TEST,
    IELTS_FULL_READING_TEST,
    ...BASE_ENGLISH_MINI_TESTS,
    ...EXTRA_ENGLISH_MINI_TESTS
];
