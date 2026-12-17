/**
 * Exam-Grade IELTS Listening Form / Note Completion Test (20 Questions • 20 Minutes)
 * Authentic IELTS Listening Sections 1–4 requiring typed short answers
 * ("ONE WORD AND/OR A NUMBER") alongside 2-voice Man–Woman dialogues & academic lectures.
 */

const S1_DIALOGUE = [
    { speaker: 'Receptionist (UK Woman)', gender: 'female', accent: 'en-GB', text: 'Good morning, Riverside Student Residence. How can I help you?' },
    { speaker: 'Student (AU Man)', gender: 'male', accent: 'en-AU', text: 'Hi, I am an incoming postgraduate student and I would like to reserve a room for the autumn term.' },
    { speaker: 'Receptionist (UK Woman)', gender: 'female', accent: 'en-GB', text: 'Certainly. May I take your surname first?' },
    { speaker: 'Student (AU Man)', gender: 'male', accent: 'en-AU', text: 'Yes, it is Kowalski—that is spelled K-O-W-A-L-S-K-I.' },
    { speaker: 'Receptionist (UK Woman)', gender: 'female', accent: 'en-GB', text: 'Got it, Kowalski. And when do you plan to move in? Most students arrive on September 12.' },
    { speaker: 'Student (AU Man)', gender: 'male', accent: 'en-AU', text: 'My flight lands late on the 13th, so I will move in on September 14.' },
    { speaker: 'Receptionist (UK Woman)', gender: 'female', accent: 'en-GB', text: 'Fine, September 14. Would you prefer a shared flat or a private studio?' },
    { speaker: 'Student (AU Man)', gender: 'male', accent: 'en-AU', text: 'A private studio, please. How much is the monthly rent including utilities?' },
    { speaker: 'Receptionist (UK Woman)', gender: 'female', accent: 'en-GB', text: 'Standard rooms are 540 pounds, while a studio is 680 pounds per month. Also, do you have any dietary requirements for our dining hall?' },
    { speaker: 'Student (AU Man)', gender: 'male', accent: 'en-AU', text: 'Yes, please note that I am vegetarian.' }
];

const S2_TALK = 'Welcome everyone to Harbor Maritime Museum. Founded in 1894 inside a restored brick shipyard, our museum showcases five centuries of Atlantic seafaring. Please note that while we welcome visitors from Wednesday through Monday, the building is closed every Tuesday for conservation work. Handheld audio guides are available at the entrance desk for four pounds fifty, or 4.50, and cover six languages. Start your visit in the Main Hall, which features our permanent exhibition on ocean navigation, before heading up to the third floor where our waterfront cafe overlooks the docks.';

const S3_DIALOGUE = [
    { speaker: 'Dr. Evans (CA Woman)', gender: 'female', accent: 'en-CA', text: 'Liam, let us review your dissertation proposal on urban rooftop farming. How many cities are you comparing?' },
    { speaker: 'Liam (US Man)', gender: 'male', accent: 'en-US', text: 'Originally I planned to study five cities, but to keep the fieldwork realistic I narrowed it down to three cities: Toronto, Singapore, and Rotterdam.' },
    { speaker: 'Dr. Evans (CA Woman)', gender: 'female', accent: 'en-CA', text: 'Three is much more manageable. Which crop produced the highest yield in your pilot data?' },
    { speaker: 'Liam (US Man)', gender: 'male', accent: 'en-US', text: 'Definitely lettuce—it grew faster than tomatoes or herbs under shallow soil beds.' },
    { speaker: 'Dr. Evans (CA Woman)', gender: 'female', accent: 'en-CA', text: 'Good observation. What did engineers identify as the biggest structural limitation for older office roofs?' },
    { speaker: 'Liam (US Man)', gender: 'male', accent: 'en-US', text: 'Soil weight during heavy rainstorms—many older roofs cannot support wet soil loads without reinforcement.' },
    { speaker: 'Dr. Evans (CA Woman)', gender: 'female', accent: 'en-CA', text: 'Right. Who will you interview next month for the design chapter?' },
    { speaker: 'Liam (US Man)', gender: 'male', accent: 'en-US', text: 'I have scheduled interviews with twelve local architects who specialize in green retrofits.' },
    { speaker: 'Dr. Evans (CA Woman)', gender: 'female', accent: 'en-CA', text: 'Excellent. Please email me your first methodology draft by Friday so I can comment before Monday’s seminar.' }
];

const S4_LECTURE = 'Today’s marine biology lecture examines how microplastics enter deep-ocean food webs. Recent ocean-floor core samples reveal that synthetic clothing fibers—especially polyester shed during domestic laundry—account for over half of deep-sea plastic debris. Autonomous submersibles have recovered dense concentrations of these microscopic fibers at depths reaching 4000 meters below the surface. Once settled, microplastics are mistakenly ingested by small crustaceans known as krill, which form the base of polar marine ecosystems. Laboratory analyses show that ingested plastics do not merely block digestion; they also release chemical toxins into fish tissue. Fortunately, engineering studies confirm that fitting washing machines with inexpensive microfiber filters could cut domestic fiber discharge by nearly eighty percent.';

export const IELTS_LISTENING_COMPLETION_TEST = {
    id: 'full_ielts_listening_fill_20',
    examType: 'ielts',
    isFullLength: true,
    badge: 'IELTS Listening • Điền Từ Form/Note',
    title: 'Đề IELTS Listening Điền Từ Chuẩn (Sections 1–4 • 20 Câu)',
    subtitle: 'Dạng Form/Note/Summary Completion thật 100% (gõ đáp án ngắn giới hạn số chữ) kèm hội thoại 2 giọng Nam–Nữ UK/AU/CA/US.',
    durationMinutes: 20,
    questions: [
        // SECTION 1 (5 Qs — Form Completion)
        {
            id: 'ilf_01', skill: 'Listening', skillTab: 'dictation', section: 'Section 1 • Form Completion (1/5)',
            questionType: 'fill_blank', wordLimit: 'ONE WORD ONLY', accent: 'en-GB / en-AU',
            dialogueTurns: S1_DIALOGUE,
            passageTitle: 'RIVERSIDE STUDENT RESIDENCE — BOOKING FORM',
            passage: '• Applicant Surname: [1] _________\n• Move-in Date: [2] _________\n• Room Type: Private [3] _________\n• Monthly Rent: £[4] _________\n• Dining Hall Dietary Note: [5] _________',
            prompt: 'Điền ô trống [1] — Applicant Surname (nghe đánh vần):',
            acceptedAnswers: ['kowalski'],
            displayAnswer: 'Kowalski',
            explanation: 'Sinh viên đánh vần rõ từng chữ cái: K-O-W-A-L-S-K-I.'
        },
        {
            id: 'ilf_02', skill: 'Listening', skillTab: 'dictation', section: 'Section 1 • Form Completion (2/5)',
            questionType: 'fill_blank', wordLimit: 'A NUMBER AND A WORD', accent: 'en-GB / en-AU',
            dialogueTurns: S1_DIALOGUE,
            passageTitle: 'RIVERSIDE STUDENT RESIDENCE — BOOKING FORM',
            passage: '• Applicant Surname: Kowalski\n• Move-in Date: [2] _________\n• Room Type: Private [3] _________\n• Monthly Rent: £[4] _________\n• Dining Hall Dietary Note: [5] _________',
            prompt: 'Điền ô trống [2] — Move-in Date (tránh bẫy ngày 12 & 13):',
            acceptedAnswers: ['september 14', '14 september', '14th september', 'september 14th', '14 sept', 'sept 14'],
            displayAnswer: 'September 14 (hoặc 14 September)',
            explanation: 'Chuyến bay đáp tối 13 nên ngày dọn vào chính thức là September 14 (bẫy ngày 12 số đông & ngày 13 đáp máy bay).'
        },
        {
            id: 'ilf_03', skill: 'Listening', skillTab: 'dictation', section: 'Section 1 • Form Completion (3/5)',
            questionType: 'fill_blank', wordLimit: 'ONE WORD ONLY', accent: 'en-GB / en-AU',
            dialogueTurns: S1_DIALOGUE,
            passageTitle: 'RIVERSIDE STUDENT RESIDENCE — BOOKING FORM',
            passage: '• Room Type: Private [3] _________',
            prompt: 'Điền ô trống [3] — Loại phòng riêng sinh viên chọn:',
            acceptedAnswers: ['studio'],
            displayAnswer: 'studio',
            explanation: 'Sinh viên chọn: "A private studio, please."'
        },
        {
            id: 'ilf_04', skill: 'Listening', skillTab: 'dictation', section: 'Section 1 • Form Completion (4/5)',
            questionType: 'fill_blank', wordLimit: 'A NUMBER ONLY', accent: 'en-GB / en-AU',
            dialogueTurns: S1_DIALOGUE,
            passageTitle: 'RIVERSIDE STUDENT RESIDENCE — BOOKING FORM',
            passage: '• Monthly Rent (studio, utilities included): £[4] _________',
            prompt: 'Điền ô trống [4] — Tiền thuê mỗi tháng của phòng studio (chỉ ghi số):',
            acceptedAnswers: ['680', '£680', '680 pounds'],
            displayAnswer: '680',
            explanation: 'Phòng thường là £540 (bẫy), còn phòng studio là £680/tháng.'
        },
        {
            id: 'ilf_05', skill: 'Listening', skillTab: 'dictation', section: 'Section 1 • Form Completion (5/5)',
            questionType: 'fill_blank', wordLimit: 'ONE WORD ONLY', accent: 'en-GB / en-AU',
            dialogueTurns: S1_DIALOGUE,
            passageTitle: 'RIVERSIDE STUDENT RESIDENCE — BOOKING FORM',
            passage: '• Dining Hall Dietary Requirement: [5] _________',
            prompt: 'Điền ô trống [5] — Chế độ ăn của sinh viên:',
            acceptedAnswers: ['vegetarian'],
            displayAnswer: 'vegetarian',
            explanation: 'Câu cuối: "please note that I am vegetarian."'
        },

        // SECTION 2 (5 Qs — Museum Notes)
        {
            id: 'ilf_06', skill: 'Listening', skillTab: 'dictation', section: 'Section 2 • Museum Notes (1/5)',
            questionType: 'fill_blank', wordLimit: 'A NUMBER ONLY', accent: 'en-GB',
            audioScript: S2_TALK,
            passageTitle: 'HARBOR MARITIME MUSEUM — VISITOR GUIDE',
            passage: '• Founded in: [6] _________\n• Closed weekly on: [7] _________\n• Audio guide fee: £[8] _________\n• Main Hall permanent exhibition: ocean [9] _________\n• Waterfront cafe location: [10] _________ floor',
            prompt: 'Điền ô trống [6] — Năm thành lập bảo tàng:',
            acceptedAnswers: ['1894'],
            displayAnswer: '1894',
            explanation: 'Audio nêu rõ: "Founded in 1894 inside a restored brick shipyard."'
        },
        {
            id: 'ilf_07', skill: 'Listening', skillTab: 'dictation', section: 'Section 2 • Museum Notes (2/5)',
            questionType: 'fill_blank', wordLimit: 'ONE WORD ONLY', accent: 'en-GB',
            audioScript: S2_TALK,
            passageTitle: 'HARBOR MARITIME MUSEUM — VISITOR GUIDE',
            passage: '• Closed weekly for conservation work on: [7] _________',
            prompt: 'Điền ô trống [7] — Ngày đóng cửa hằng tuần:',
            acceptedAnswers: ['tuesday', 'tuesdays'],
            displayAnswer: 'Tuesday',
            explanation: '"the building is closed every Tuesday for conservation work."'
        },
        {
            id: 'ilf_08', skill: 'Listening', skillTab: 'dictation', section: 'Section 2 • Museum Notes (3/5)',
            questionType: 'fill_blank', wordLimit: 'A NUMBER ONLY', accent: 'en-GB',
            audioScript: S2_TALK,
            passageTitle: 'HARBOR MARITIME MUSEUM — VISITOR GUIDE',
            passage: '• Handheld audio guide fee: £[8] _________',
            prompt: 'Điền ô trống [8] — Phí thuê máy hướng dẫn audio (£):',
            acceptedAnswers: ['4.50', '4.5', '£4.50', '£4.5'],
            displayAnswer: '4.50',
            explanation: '"available at the entrance desk for four pounds fifty, or 4.50".'
        },
        {
            id: 'ilf_09', skill: 'Listening', skillTab: 'dictation', section: 'Section 2 • Museum Notes (4/5)',
            questionType: 'fill_blank', wordLimit: 'ONE WORD ONLY', accent: 'en-GB',
            audioScript: S2_TALK,
            passageTitle: 'HARBOR MARITIME MUSEUM — VISITOR GUIDE',
            passage: '• Main Hall exhibition topic: ocean [9] _________',
            prompt: 'Điền ô trống [9] — Chủ đề triển lãm cố định tại Sảnh chính:',
            acceptedAnswers: ['navigation'],
            displayAnswer: 'navigation',
            explanation: '"features our permanent exhibition on ocean navigation".'
        },
        {
            id: 'ilf_10', skill: 'Listening', skillTab: 'dictation', section: 'Section 2 • Museum Notes (5/5)',
            questionType: 'fill_blank', wordLimit: 'ONE WORD OR NUMBER', accent: 'en-GB',
            audioScript: S2_TALK,
            passageTitle: 'HARBOR MARITIME MUSEUM — VISITOR GUIDE',
            passage: '• Waterfront cafe location: [10] _________ floor',
            prompt: 'Điền ô trống [10] — Vị trí tầng của quán cà phê nhìn ra cảng:',
            acceptedAnswers: ['third', '3rd', '3'],
            displayAnswer: 'third (hoặc 3rd)',
            explanation: '"heading up to the third floor where our waterfront cafe overlooks the docks."'
        },

        // SECTION 3 (5 Qs — 2-Voice Academic Tutorial)
        {
            id: 'ilf_11', skill: 'Listening', skillTab: 'dictation', section: 'Section 3 • Research Plan (1/5)',
            questionType: 'fill_blank', wordLimit: 'ONE NUMBER/WORD', accent: 'en-CA / en-US',
            dialogueTurns: S3_DIALOGUE,
            passageTitle: 'DISSERTATION PLAN — URBAN ROOFTOP FARMING',
            passage: '• Number of cities studied: [11] _________\n• Highest-yield pilot crop: [12] _________\n• Main structural limitation: wet soil [13] _________\n• Interview group next month: 12 local [14] _________\n• First methodology draft deadline: [15] _________',
            prompt: 'Điền ô trống [11] — Số thành phố cuối cùng được nghiên cứu (tránh bẫy số 5 ban đầu):',
            acceptedAnswers: ['3', 'three'],
            displayAnswer: '3 (hoặc three)',
            explanation: 'Ban đầu định làm 5 thành phố (bẫy tự sửa), nhưng rút gọn xuống còn 3 thành phố.'
        },
        {
            id: 'ilf_12', skill: 'Listening', skillTab: 'dictation', section: 'Section 3 • Research Plan (2/5)',
            questionType: 'fill_blank', wordLimit: 'ONE WORD ONLY', accent: 'en-CA / en-US',
            dialogueTurns: S3_DIALOGUE,
            passageTitle: 'DISSERTATION PLAN — URBAN ROOFTOP FARMING',
            passage: '• Highest-yield crop in pilot data: [12] _________',
            prompt: 'Điền ô trống [12] — Loại cây cho năng suất cao nhất:',
            acceptedAnswers: ['lettuce'],
            displayAnswer: 'lettuce',
            explanation: 'Liam trả lời: "Definitely lettuce—it grew faster than tomatoes or herbs."'
        },
        {
            id: 'ilf_13', skill: 'Listening', skillTab: 'dictation', section: 'Section 3 • Research Plan (3/5)',
            questionType: 'fill_blank', wordLimit: 'ONE WORD ONLY', accent: 'en-CA / en-US',
            dialogueTurns: S3_DIALOGUE,
            passageTitle: 'DISSERTATION PLAN — URBAN ROOFTOP FARMING',
            passage: '• Biggest structural limitation on older roofs: soil [13] _________',
            prompt: 'Điền ô trống [13] — Hạn chế kết cấu lớn nhất của mái nhà cũ:',
            acceptedAnswers: ['weight'],
            displayAnswer: 'weight',
            explanation: '"Soil weight during heavy rainstorms—many older roofs cannot support wet soil loads."'
        },
        {
            id: 'ilf_14', skill: 'Listening', skillTab: 'dictation', section: 'Section 3 • Research Plan (4/5)',
            questionType: 'fill_blank', wordLimit: 'ONE WORD ONLY', accent: 'en-CA / en-US',
            dialogueTurns: S3_DIALOGUE,
            passageTitle: 'DISSERTATION PLAN — URBAN ROOFTOP FARMING',
            passage: '• Scheduled interviews next month: 12 local [14] _________',
            prompt: 'Điền ô trống [14] — Nhóm chuyên gia Liam sẽ phỏng vấn (chú ý số nhiều):',
            acceptedAnswers: ['architects', 'architect'],
            displayAnswer: 'architects',
            explanation: '"scheduled interviews with twelve local architects who specialize in green retrofits."'
        },
        {
            id: 'ilf_15', skill: 'Listening', skillTab: 'dictation', section: 'Section 3 • Research Plan (5/5)',
            questionType: 'fill_blank', wordLimit: 'ONE WORD ONLY', accent: 'en-CA / en-US',
            dialogueTurns: S3_DIALOGUE,
            passageTitle: 'DISSERTATION PLAN — URBAN ROOFTOP FARMING',
            passage: '• Deadline to email first methodology draft: [15] _________',
            prompt: 'Điền ô trống [15] — Hạn chót gửi bản nháp phương pháp nghiên cứu:',
            acceptedAnswers: ['friday'],
            displayAnswer: 'Friday',
            explanation: 'Giảng viên yêu cầu gửi trước thứ Sáu ("by Friday") để kịp góp ý trước buổi hội thảo thứ Hai.'
        },

        // SECTION 4 (5 Qs — Academic Lecture Note Completion)
        {
            id: 'ilf_16', skill: 'Listening', skillTab: 'dictation', section: 'Section 4 • Lecture Notes (1/5)',
            questionType: 'fill_blank', wordLimit: 'ONE WORD ONLY', accent: 'en-AU',
            audioScript: S4_LECTURE,
            passageTitle: 'MARINE BIOLOGY LECTURE — DEEP-SEA MICROPLASTICS',
            passage: '• Main synthetic fiber from laundry: [16] _________\n• Recovery depth by submersibles: [17] _________ meters\n• Base food-web crustacean ingesting fibers: [18] _________\n• Chemical hazard released into fish tissue: [19] _________\n• Practical household mitigation device: microfiber [20] _________',
            prompt: 'Điền ô trống [16] — Loại sợi tổng hợp chính từ giặt giũ:',
            acceptedAnswers: ['polyester'],
            displayAnswer: 'polyester',
            explanation: '"synthetic clothing fibers—especially polyester shed during domestic laundry".'
        },
        {
            id: 'ilf_17', skill: 'Listening', skillTab: 'dictation', section: 'Section 4 • Lecture Notes (2/5)',
            questionType: 'fill_blank', wordLimit: 'A NUMBER ONLY', accent: 'en-AU',
            audioScript: S4_LECTURE,
            passageTitle: 'MARINE BIOLOGY LECTURE — DEEP-SEA MICROPLASTICS',
            passage: '• Depth where fibers were recovered: [17] _________ meters',
            prompt: 'Điền ô trống [17] — Độ sâu thu thập mẫu (mét):',
            acceptedAnswers: ['4000', '4,000'],
            displayAnswer: '4000 (hoặc 4,000)',
            explanation: '"recovered dense concentrations of these microscopic fibers at depths reaching 4000 meters".'
        },
        {
            id: 'ilf_18', skill: 'Listening', skillTab: 'dictation', section: 'Section 4 • Lecture Notes (3/5)',
            questionType: 'fill_blank', wordLimit: 'ONE WORD ONLY', accent: 'en-AU',
            audioScript: S4_LECTURE,
            passageTitle: 'MARINE BIOLOGY LECTURE — DEEP-SEA MICROPLASTICS',
            passage: '• Small crustaceans ingesting microplastics: [18] _________',
            prompt: 'Điền ô trống [18] — Loài giáp xác nhỏ ăn nhầm vi nhựa:',
            acceptedAnswers: ['krill'],
            displayAnswer: 'krill',
            explanation: '"mistakenly ingested by small crustaceans known as krill".'
        },
        {
            id: 'ilf_19', skill: 'Listening', skillTab: 'dictation', section: 'Section 4 • Lecture Notes (4/5)',
            questionType: 'fill_blank', wordLimit: 'ONE WORD ONLY', accent: 'en-AU',
            audioScript: S4_LECTURE,
            passageTitle: 'MARINE BIOLOGY LECTURE — DEEP-SEA MICROPLASTICS',
            passage: '• Released into fish tissue by plastics: chemical [19] _________',
            prompt: 'Điền ô trống [19] — Chất hóa học thải vào mô cá:',
            acceptedAnswers: ['toxins', 'toxin'],
            displayAnswer: 'toxins',
            explanation: '"they also release chemical toxins into fish tissue."'
        },
        {
            id: 'ilf_20', skill: 'Listening', skillTab: 'dictation', section: 'Section 4 • Lecture Notes (5/5)',
            questionType: 'fill_blank', wordLimit: 'ONE WORD ONLY', accent: 'en-AU',
            audioScript: S4_LECTURE,
            passageTitle: 'MARINE BIOLOGY LECTURE — DEEP-SEA MICROPLASTICS',
            passage: '• Washing-machine device cutting discharge by ~80%: microfiber [20] _________',
            prompt: 'Điền ô trống [20] — Thiết bị lắp vào máy giặt giúp giảm ~80% sợi nhựa:',
            acceptedAnswers: ['filters', 'filter'],
            displayAnswer: 'filters',
            explanation: '"fitting washing machines with inexpensive microfiber filters could cut domestic fiber discharge by nearly eighty percent."'
        }
    ]
};
