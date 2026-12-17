/**
 * 2-Voice Man–Woman Dialogue Dictation Set (10 Authentic TOEIC Part 3 & IELTS S1/S3 Exchanges)
 * Learner listens to both speakers (mixed US/UK/AU/CA accents) and transcribes the key response.
 */

export const TWO_VOICE_DIALOGUE_DICTATION_SET = {
    id: 'dict_2voice_dialogues',
    badge: 'TOEIC P3 / IELTS • 🎙️ Hội thoại 2 Giọng',
    title: 'Hội Thoại 2 Giọng Nam–Nữ Thực Chiến (US / UK / AU / CA)',
    description: 'Nghe đối thoại 2 người khác giới & giọng, sau đó chép chính xác câu trả lời chứa thông tin khóa của người thứ hai.',
    items: [
        {
            id: 'd2v_01',
            accent: 'en-GB',
            leadSpeaker: 'Woman (US)',
            leadText: 'Did our supplier confirm when the replacement printer cartridges will arrive?',
            dialogueTurns: [
                { speaker: 'Woman (US)', gender: 'female', accent: 'en-US', text: 'Did our supplier confirm when the replacement printer cartridges will arrive?' },
                { speaker: 'Man (UK)', gender: 'male', accent: 'en-GB', text: 'Yes, they promised express delivery before ten o’clock tomorrow morning.' }
            ],
            text: 'Yes, they promised express delivery before ten o’clock tomorrow morning.',
            meaning: 'Vâng, họ đã hứa giao hàng hỏa tốc trước 10 giờ sáng ngày mai.'
        },
        {
            id: 'd2v_02',
            accent: 'en-AU',
            leadSpeaker: 'Man (CA)',
            leadText: 'Where should we set up the registration table for the regional conference?',
            dialogueTurns: [
                { speaker: 'Man (CA)', gender: 'male', accent: 'en-CA', text: 'Where should we set up the registration table for the regional conference?' },
                { speaker: 'Woman (AU)', gender: 'female', accent: 'en-AU', text: 'Let us place it right beside the main elevator so guests spot it immediately.' }
            ],
            text: 'Let us place it right beside the main elevator so guests spot it immediately.',
            meaning: 'Hãy đặt nó ngay cạnh thang máy chính để khách mời nhìn thấy ngay lập tức.'
        },
        {
            id: 'd2v_03',
            accent: 'en-US',
            leadSpeaker: 'Woman (UK)',
            leadText: 'Have you reviewed the updated travel reimbursement policy from Finance?',
            dialogueTurns: [
                { speaker: 'Woman (UK)', gender: 'female', accent: 'en-GB', text: 'Have you reviewed the updated travel reimbursement policy from Finance?' },
                { speaker: 'Man (US)', gender: 'male', accent: 'en-US', text: 'Not yet, I will read through the new meal limits after lunch.' }
            ],
            text: 'Not yet, I will read through the new meal limits after lunch.',
            meaning: 'Vẫn chưa, tôi sẽ đọc kỹ các hạn mức ăn uống mới sau bữa trưa.'
        },
        {
            id: 'd2v_04',
            accent: 'en-CA',
            leadSpeaker: 'Man (AU)',
            leadText: 'Why was the software demonstration moved from Room 302 to the auditorium?',
            dialogueTurns: [
                { speaker: 'Man (AU)', gender: 'male', accent: 'en-AU', text: 'Why was the software demonstration moved from Room 302 to the auditorium?' },
                { speaker: 'Woman (CA)', gender: 'female', accent: 'en-CA', text: 'More than forty extra clients registered online over the weekend.' }
            ],
            text: 'More than forty extra clients registered online over the weekend.',
            meaning: 'Hơn bốn mươi khách hàng nữa đã đăng ký trực tuyến trong dịp cuối tuần.'
        },
        {
            id: 'd2v_05',
            accent: 'en-GB',
            leadSpeaker: 'Woman (AU)',
            leadText: 'Could we extend the library return deadline for these reference journals?',
            dialogueTurns: [
                { speaker: 'Woman (AU)', gender: 'female', accent: 'en-AU', text: 'Could we extend the library return deadline for these reference journals?' },
                { speaker: 'Man (UK)', gender: 'male', accent: 'en-GB', text: 'You can renew them for seven additional days unless another student reserves them.' }
            ],
            text: 'You can renew them for seven additional days unless another student reserves them.',
            meaning: 'Bạn có thể gia hạn thêm bảy ngày trừ khi có sinh viên khác đặt trước.'
        },
        {
            id: 'd2v_06',
            accent: 'en-US',
            leadSpeaker: 'Man (UK)',
            leadText: 'What did our tutor recommend we change in the survey questionnaire?',
            dialogueTurns: [
                { speaker: 'Man (UK)', gender: 'male', accent: 'en-GB', text: 'What did our tutor recommend we change in the survey questionnaire?' },
                { speaker: 'Woman (US)', gender: 'female', accent: 'en-US', text: 'She suggested shortening the opening section so more people finish every question.' }
            ],
            text: 'She suggested shortening the opening section so more people finish every question.',
            meaning: 'Cô ấy đề nghị rút ngắn phần mở đầu để nhiều người trả lời hết tất cả câu hỏi hơn.'
        },
        {
            id: 'd2v_07',
            accent: 'en-AU',
            leadSpeaker: 'Woman (CA)',
            leadText: 'Does the hotel shuttle run directly to the international terminal every hour?',
            dialogueTurns: [
                { speaker: 'Woman (CA)', gender: 'female', accent: 'en-CA', text: 'Does the hotel shuttle run directly to the international terminal every hour?' },
                { speaker: 'Man (AU)', gender: 'male', accent: 'en-AU', text: 'It departs every thirty minutes starting at five in the morning.' }
            ],
            text: 'It departs every thirty minutes starting at five in the morning.',
            meaning: 'Xe trung chuyển khởi hành mỗi 30 phút bắt đầu từ năm giờ sáng.'
        },
        {
            id: 'd2v_08',
            accent: 'en-CA',
            leadSpeaker: 'Man (US)',
            leadText: 'I noticed the invoice total is slightly higher than our original price quote.',
            dialogueTurns: [
                { speaker: 'Man (US)', gender: 'male', accent: 'en-US', text: 'I noticed the invoice total is slightly higher than our original price quote.' },
                { speaker: 'Woman (CA)', gender: 'female', accent: 'en-CA', text: 'Sorry about that, let me check whether the loyalty discount was applied.' }
            ],
            text: 'Sorry about that, let me check whether the loyalty discount was applied.',
            meaning: 'Xin lỗi về điều đó, để tôi kiểm tra xem mức chiết khấu khách hàng thân thiết đã được áp dụng chưa.'
        },
        {
            id: 'd2v_09',
            accent: 'en-GB',
            leadSpeaker: 'Woman (US)',
            leadText: 'Which renewable energy source grew fastest in your research findings?',
            dialogueTurns: [
                { speaker: 'Woman (US)', gender: 'female', accent: 'en-US', text: 'Which renewable energy source grew fastest in your research findings?' },
                { speaker: 'Man (UK)', gender: 'male', accent: 'en-GB', text: 'Offshore wind capacity nearly tripled over the past decade.' }
            ],
            text: 'Offshore wind capacity nearly tripled over the past decade.',
            meaning: 'Công suất điện gió ngoài khơi đã tăng gần gấp ba trong thập kỷ qua.'
        },
        {
            id: 'd2v_10',
            accent: 'en-US',
            leadSpeaker: 'Man (GB)',
            leadText: 'Should we schedule the client follow-up call for Thursday morning or Friday afternoon?',
            dialogueTurns: [
                { speaker: 'Man (GB)', gender: 'male', accent: 'en-GB', text: 'Should we schedule the client follow-up call for Thursday morning or Friday afternoon?' },
                { speaker: 'Woman (US)', gender: 'female', accent: 'en-US', text: 'Thursday morning works best because our legal team is traveling on Friday.' }
            ],
            text: 'Thursday morning works best because our legal team is traveling on Friday.',
            meaning: 'Sáng thứ Năm là phù hợp nhất vì đội pháp chế của chúng ta đi công tác vào thứ Sáu.'
        }
    ]
};
