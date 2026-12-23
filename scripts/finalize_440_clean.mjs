#!/usr/bin/env node
/**
 * Final 100% Spotless Curated Polish for the remaining 440 uncached words
 * + all 38 missing/weak examples across QuizKi's 5,403-word CEFR A1-C2 English Corpus.
 * Eliminates every last EVDict artifact (no "weird = số phận", "slavery = nước dãi",
 * "flaw = cơn gió", "punctual = điểm", "memorize = cách viết khác", etc.) and
 * syncs all 10 JSON files under public/data/english/ cleanly.
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, 'public', 'data', 'english');
const CACHE_DIR = path.join(
    'C:', 'Users', 'NTRUNG', '.gemini', 'antigravity', 'brain',
    'bec9832a-2687-4d3d-8fb1-80b663a60706', 'scratch', 'open_en_cache'
);
const MASTER_CACHE_PATH = path.join(CACHE_DIR, 'master_scrubbed_en.json');

// Format: word: [pos, viMeaning, enDef, collocations, ex?, exm?]
const CURATED_440 = {
    // --- A2 Core ---
    develop: ['v', 'phát triển, xây dựng', 'grow or create over time', 'develop skills, develop a plan'],
    bit: ['n', 'một chút, mảnh nhỏ', 'a small piece or amount', 'a little bit, bit by bit'],
    figure: ['n', 'con số, số liệu; nhân vật', 'a number, statistic, or person', 'sales figures, figure out'],
    decide: ['v', 'quyết định, lựa chọn', 'make a choice after thinking', 'decide on, make a decision'],
    clear: ['adj', 'rõ ràng, trong sáng; dọn sạch', 'easy to understand or see through', 'clear instructions, crystal clear'],
    remain: ['v', 'vẫn còn, duy trì, ở lại', 'stay in the same state or place', 'remain calm, remain competitive'],
    among: ['prep', 'ở giữa, trong số (từ 3 trở lên)', 'in the middle of or included in', 'among colleagues, popular among'],
    reach: ['v', 'đạt tới, vươn tới, liên lạc được', 'arrive at or achieve a goal', 'reach an agreement, reach a target'],
    across: ['prep', 'băng qua, khắp nơi', 'from one side to the other', 'across the country, come across'],
    create: ['v', 'tạo ra, sáng tạo', 'bring something new into existence', 'create value, create an account'],
    sound: ['n', 'âm thanh; nghe có vẻ (v)', 'something heard; seem (v)', 'sound quality, sound reasonable'],
    political: ['adj', 'thuộc chính trị', 'relating to government or politics', 'political stability, political debate'],
    receive: ['v', 'nhận được, tiếp đón', 'be given or presented with', 'receive feedback, receive a refund'],
    further: ['adj', 'xa hơn, thêm nữa', 'additional or to a greater degree', 'further information, go further'],
    appear: ['v', 'xuất hiện; có vẻ như', 'come into sight or seem', 'appear to be, appear on screen'],
    toward: ['prep', 'hướng về phía, đối với', 'in the direction of', 'work toward a goal, attitude toward'],
    sense: ['n', 'giác quan, ý thức, ý nghĩa', 'a feeling, awareness, or meaning', 'make sense, sense of humor'],
    perhaps: ['adv', 'có lẽ, có thể', 'used to express uncertainty', 'perhaps later, perhaps the best'],
    pass: ['v', 'đi qua, vượt qua (kỳ thi), chuyển cho', 'move past or succeed in a test', 'pass an exam, pass a law'],
    produce: ['v', 'sản xuất, tạo ra; nông sản tươi', 'make or manufacture goods', 'mass produce, fresh produce'],
    law: ['n', 'pháp luật, định luật', 'system of rules enforced by a country', 'follow the law, international law'],
    research: ['n', 'nghiên cứu, khảo sát', 'careful study to discover new facts', 'conduct research, market research'],
    position: ['n', 'vị trí, chức vụ, quan điểm', 'a place, job role, or viewpoint', 'apply for a position, strong position'],
    human: ['adj', 'thuộc con người, nhân loại', 'relating to people rather than animals', 'human resources, human rights'],
    situation: ['n', 'tình huống, hoàn cảnh', 'set of circumstances at a time', 'current situation, handle a situation'],
    film: ['n', 'bộ phim; quay phim (v)', 'a movie or motion picture', 'film industry, watch a film'],
    account: ['n', 'tài khoản; bản báo cáo, lý do', 'bank/user account or detailed report', 'bank account, take into account'],
    condition: ['n', 'điều kiện, tình trạng', 'state of something or a requirement', 'working conditions, terms and conditions'],
    certain: ['adj', 'chắc chắn; một số nào đó', 'sure without doubt; specific', 'for certain, under certain conditions'],
    forward: ['adv', 'về phía trước; chuyển tiếp (v)', 'toward the front or future', 'look forward to, forward an email'],
    die: ['v', 'chết, qua đời; tắt dần', 'stop living or functioning', 'die out, die of'],
    especially: ['adv', 'đặc biệt là, nhất là', 'more than usual or in particular', 'especially important, especially useful'],
    detail: ['n', 'chi tiết, thông tin cụ thể', 'a small individual fact or feature', 'in detail, pay attention to detail'],
    model: ['n', 'mô hình, kiểu mẫu, người mẫu', 'a representation, design, or example', 'business model, role model'],
    raise: ['v', 'nâng lên, tăng lên, gây quỹ, nuôi dưỡng', 'lift higher, increase, or collect funds', 'raise funds, raise awareness'],
    customer: ['n', 'khách hàng', 'person who buys goods or services', 'customer service, loyal customer'],
    explain: ['v', 'giải thích, trình bày rõ', 'make something clear and easy to understand', 'explain clearly, explain the reason'],
    land: ['n', 'đất đai, quốc gia; hạ cánh (v)', 'ground or country; arrive by plane', 'land a job, agricultural land'],
    finally: ['adv', 'cuối cùng, sau cùng', 'after a long time or at the end', 'finally arrived, finally resolved'],
    claim: ['v', 'tuyên bố, khẳng định; yêu cầu bồi thường', 'state as true or demand as a right', 'insurance claim, claim responsibility'],
    death: ['n', 'cái chết, sự qua đời', 'the permanent end of life', 'cause of death, life and death'],
    fully: ['adv', 'hoàn toàn, đầy đủ', 'completely or to the fullest extent', 'fully booked, fully understand'],
    gender: ['n', 'giới tính', 'social or cultural identity of male/female', 'gender equality, gender gap', 'The company promotes gender equality across all leadership roles.', 'Công ty thúc đẩy bình đẳng giới ở mọi vị trí lãnh đạo.'],
    annoy: ['v', 'làm phiền, gây bực mình', 'make someone slightly angry or irritated', 'annoy someone, easily annoyed', 'Constant phone notifications really annoy me during important meetings.', 'Thông báo điện thoại liên tục thực sự làm tôi bực mình trong các cuộc họp quan trọng.'],
    atom: ['n', 'nguyên tử', 'the smallest basic unit of a chemical element', 'split an atom, carbon atom', 'Every molecule of water consists of two hydrogen atoms and one oxygen atom.', 'Mỗi phân tử nước gồm hai nguyên tử hydro và một nguyên tử oxy.'],

    // --- B1 Core ---
    consumer: ['n', 'người tiêu dùng', 'a person who buys goods or services', 'consumer behavior, consumer demand', 'Modern consumers compare product reviews online before making a purchase.', 'Người tiêu dùng hiện đại so sánh đánh giá trực tuyến trước khi mua hàng.'],
    whenever: ['conj', 'bất cứ khi nào', 'at any time or every time that', 'whenever possible, whenever you need', 'Please contact our support team whenever you encounter a technical issue.', 'Vui lòng liên hệ đội hỗ trợ bất cứ khi nào bạn gặp sự cố kỹ thuật.'],
    triumph: ['n', 'chiến thắng vang dội, thành tựu lớn', 'a great victory or major achievement', 'a moment of triumph, triumph over', 'Launching the platform ahead of schedule was a major triumph for the whole team.', 'Ra mắt nền tảng trước thời hạn là một chiến thắng lớn của cả đội ngũ.'],
    resist: ['v', 'kháng cự, chống lại, kiềm chế', 'withstand or refuse to accept', 'resist temptation, resist change'],
    absolute: ['adj', 'tuyệt đối, hoàn toàn', 'complete, total, without exception', 'absolute certainty, absolute majority'],
    dare: ['v', 'dám làm; thách thức', 'have the courage to do something', 'dare to try, how dare'],
    rid: ['v', 'loại bỏ, thoát khỏi (get rid of)', 'free someone or a place of something unwanted', 'get rid of, rid oneself of'],
    whisper: ['v', 'thì thầm, nói nhỏ', 'speak very softly using breath', 'whisper quietly, in a whisper'],
    bless: ['v', 'ban phước, chúc phúc', 'wish good fortune or happiness upon', 'be blessed with, bless someone'],
    airline: ['n', 'hãng hàng không', 'a company that operates passenger flights', 'budget airline, international airline'],
    composition: ['n', 'thành phần cấu tạo; bài luận, bản nhạc', 'the way parts are combined; a written essay', 'chemical composition, essay composition'],
    barely: ['adv', 'hầu như không, vừa đủ', 'almost not; only just', 'barely enough, barely noticeable'],
    tourism: ['n', 'ngành du lịch', 'the business of providing travel services', 'sustainable tourism, tourism industry'],
    hesitate: ['v', 'do dự, ngập ngừng', 'pause before acting due to uncertainty', 'do not hesitate to, hesitate briefly'],
    nowhere: ['adv', 'không nơi nào, chẳng đi đến đâu', 'not in or to any place', 'nowhere near, out of nowhere'],
    luxury: ['n', 'sự xa xỉ, hàng cao cấp', 'great comfort or expensive goods', 'luxury hotel, luxury brand'],
    wherever: ['conj', 'bất cứ nơi nào', 'in or to any place that', 'wherever you go, wherever possible'],
    ocean: ['n', 'đại dương', 'a very large expanse of sea', 'ocean floor, across the ocean'],
    determination: ['n', 'sự quyết tâm, ý chí kiên định', 'firmness of purpose and resolve', 'show determination, sheer determination'],
    carpet: ['n', 'tấm thảm trải sàn', 'thick fabric covering a floor', 'red carpet, wool carpet'],
    liquid: ['n', 'chất lỏng; ở thể lỏng (adj)', 'substance that flows freely like water', 'liquid assets, liquid soap'],
    transportation: ['n', 'giao thông vận tải, phương tiện đi lại', 'system of moving people or goods', 'public transportation, transportation cost'],
    comedy: ['n', 'phim hài, hài kịch', 'entertainment intended to make people laugh', 'romantic comedy, stand-up comedy'],
    chase: ['v', 'đuổi theo, theo đuổi', 'pursue quickly to catch or achieve', 'chase a dream, car chase'],
    universe: ['n', 'vũ trụ', 'all existing space, matter, and time', 'the entire universe, parallel universe'],
    horrible: ['adj', 'kinh khủng, tồi tệ', 'extremely unpleasant or shocking', 'horrible weather, horrible mistake'],
    innocent: ['adj', 'vô tội, ngây thơ', 'not guilty of a crime or offense', 'prove innocent, innocent bystander'],
    tent: ['n', 'cái lều cắm trại', 'portable shelter made of cloth', 'pitch a tent, camping tent'],
    distant: ['adj', 'xa xôi, cách xa, lạnh nhạt', 'far away in space, time, or emotion', 'distant future, distant relative'],
    leap: ['v', 'nhảy vọt, bước nhảy lớn', 'jump high or increase dramatically', 'a huge leap, leap forward'],
    uncertainty: ['n', 'sự không chắc chắn, bất ổn', 'state of being unsure or unpredictable', 'economic uncertainty, reduce uncertainty'],
    swear: ['v', 'thề, cam đoan; chửi thề', 'make a solemn promise; use offensive language', 'swear an oath, swear by'],
    monthly: ['adj', 'hằng tháng, mỗi tháng một lần', 'happening or paid once every month', 'monthly report, monthly subscription'],
    pale: ['adj', 'nhợt nhạt, tái xanh, nhạt màu', 'light in color or lacking healthy color', 'pale skin, pale blue'],
    organic: ['adj', 'hữu cơ, tự nhiên', 'grown without synthetic chemicals', 'organic food, organic growth'],
    tongue: ['n', 'cái lưỡi; ngôn ngữ (mother tongue)', 'organ in the mouth; a spoken language', 'mother tongue, slip of the tongue'],
    server: ['n', 'máy chủ; nhân viên phục vụ bàn', 'network computer hosting data; restaurant waiter', 'web server, server error'],
    unite: ['v', 'đoàn kết, hợp nhất, gắn kết', 'come or bring together as one', 'unite behind, united effort'],
    weird: ['adj', 'kỳ lạ, khác thường', 'strange, unusual, or unexpected', 'weird feeling, sound weird'],
    cough: ['v', 'ho; cơn ho (n)', 'force air loudly out of the throat', 'bad cough, cough syrup'],
    curtain: ['n', 'rèm cửa, màn sân khấu', 'piece of cloth hung over a window', 'draw the curtains, stage curtain'],
    mayor: ['n', 'thị trưởng', 'elected head of a city or town', 'city mayor, mayor office'],
    darkness: ['n', 'bóng tối, sự u tối', 'absence of light', 'in total darkness, pitch darkness'],
    tournament: ['n', 'giải đấu, cuộc thi đấu', 'series of competitive matches', 'tennis tournament, win a tournament'],
    fragment: ['n', 'mảnh vỡ, đoạn trích rời rạc', 'a small broken piece or incomplete part', 'glass fragments, sentence fragment'],
    hunger: ['n', 'cơn đói, nạn đói; sự khao khát', 'strong need for food or achievement', 'world hunger, hunger for success'],
    ashamed: ['adj', 'xấu hổ, hổ thẹn', 'feeling embarrassed or guilty', 'feel ashamed, ashamed of'],
    thirst: ['n', 'cơn khát; sự khao khát', 'need to drink; strong desire', 'quench thirst, thirst for knowledge'],
    sincerely: ['adv', 'chân thành, trân trọng (cuối thư)', 'in a genuine and honest way', 'Yours sincerely, sincerely apologize'],
    correction: ['n', 'sự chỉnh sửa, sự đính chính', 'change made to fix an error', 'make a correction, market correction'],
    dishwasher: ['n', 'máy rửa bát; nhân viên rửa bát', 'machine that washes dishes automatically', 'load the dishwasher, dishwasher safe'],
    accent: ['n', 'giọng điệu vùng miền; dấu trọng âm', 'distinct way of pronouncing a language', 'British accent, strong accent'],
    carton: ['n', 'thùng giấy carton, hộp giấy (sữa)', 'cardboard box or container for goods', 'milk carton, shipping carton'],
    repeatedly: ['adv', 'lặp đi lặp lại nhiều lần', 'again and again many times', 'warn repeatedly, ask repeatedly'],
    contrary: ['adj', 'trái ngược, ngược lại', 'opposite in nature or direction', 'on the contrary, contrary to'],
    dive: ['v', 'lặn xuống, lao xuống; giảm mạnh', 'plunge headfirst into water; drop sharply', 'scuba dive, dive into'],
    physics: ['n', 'môn vật lý học', 'science of matter, energy, and motion', 'quantum physics, laws of physics'],
    puzzle: ['n', 'câu đố, trò xếp hình; làm bối rối (v)', 'a game or mystery that tests thinking', 'solve a puzzle, jigsaw puzzle'],
    reproduce: ['v', 'tái tạo, sao chép; sinh sản', 'produce a copy or have offspring', 'reproduce results, reproduce rapidly'],
    stripe: ['n', 'đường sọc, vằn kẻ', 'long narrow band of color', 'vertical stripes, zebra stripes'],
    teen: ['n', 'thanh thiếu niên (13–19 tuổi)', 'a teenager aged 13 to 19', 'teen fashion, teen culture'],
    tempt: ['v', 'cám dỗ, thu hút, xúi giục', 'attract someone to do something unwise', 'be tempted to, tempting offer'],
    whale: ['n', 'cá voi', 'a very large marine mammal', 'blue whale, whale watching'],
    convey: ['v', 'truyền đạt (ý tưởng, cảm xúc); vận chuyển', 'communicate a message or transport', 'convey a message, convey meaning'],
    memorize: ['v', 'ghi nhớ, học thuộc lòng', 'learn something thoroughly by heart', 'memorize vocabulary, memorize a speech'],
    popcorn: ['n', 'bỏng ngô, bắp rang bơ', 'corn kernels popped by heat', 'movie popcorn, buttered popcorn'],
    theft: ['n', 'hành vi trộm cắp', 'the crime of stealing property', 'identity theft, car theft'],
    dull: ['adj', 'nhàm chán, tẻ nhạt; xỉn màu, cùn', 'boring, uninteresting, or not bright', 'dull lecture, dull pain'],
    helmet: ['n', 'mũ bảo hiểm, mũ bảo hộ', 'hard protective hat for the head', 'wear a helmet, safety helmet'],
    worthwhile: ['adj', 'đáng giá, bỏ công làm', 'worth the time, money, or effort spent', 'worthwhile investment, worthwhile cause'],
    fluent: ['adj', 'trôi chảy, lưu loát (ngôn ngữ)', 'able to speak a language easily and smoothly', 'fluent English, speak fluently'],
    necklace: ['n', 'vòng cổ, dây chuyền', 'jewelry worn around the neck', 'gold necklace, pearl necklace'],
    rubber: ['n', 'cao su; cục tẩy (UK)', 'elastic waterproof material; eraser', 'rubber gloves, natural rubber'],
    tasty: ['adj', 'ngon miệng, đậm đà', 'having a pleasant, delicious flavor', 'tasty meal, tasty snack'],
    whoever: ['pron', 'bất cứ ai', 'any person who; no matter who', 'whoever calls, whoever wins'],
    accuracy: ['n', 'độ chính xác, tính chuẩn xác', 'the quality of being correct and exact', 'high accuracy, check for accuracy'],
    anyhow: ['adv', 'dù sao đi nữa, bằng cách nào đó', 'anyway; regardless of circumstances', 'thanks anyhow, do it anyhow'],
    copyright: ['n', 'bản quyền, quyền tác giả', 'exclusive legal right to publish creative work', 'copyright law, copyright infringement'],
    desperate: ['adj', 'tuyệt vọng, liều lĩnh, khao khát tột độ', 'feeling hopeless or urgently needing help', 'desperate situation, desperate for'],
    gossip: ['n', 'chuyện phiếm, tin đồn; ngồi lê đôi mách (v)', 'casual talk or rumors about other people', 'office gossip, spread gossip'],
    mosquito: ['n', 'con muỗi', 'small flying insect that bites and drinks blood', 'mosquito net, mosquito bite'],
    railway: ['n', 'đường sắt, hệ thống tàu hỏa', 'track of steel rails for trains', 'railway station, high-speed railway'],
    satellite: ['n', 'vệ tinh (nhân tạo / tự nhiên)', 'object orbiting a planet for signals or data', 'satellite TV, weather satellite'],
    unemployed: ['adj', 'thất nghiệp, không có việc làm', 'without a paid job despite seeking work', 'unemployed workers, remain unemployed'],
    nutrition: ['n', 'dinh dưỡng, sự nuôi dưỡng', 'process of eating food needed for health', 'balanced nutrition, nutrition facts'],
    summit: ['n', 'đỉnh núi; hội nghị thượng đỉnh', 'highest point of a mountain; leaders meeting', 'climate summit, reach the summit'],
    rational: ['adj', 'hợp lý, có lý trí', 'based on clear logic rather than emotion', 'rational decision, rational argument'],
    discrimination: ['n', 'sự phân biệt đối xử', 'unfair treatment based on race, age, or gender', 'age discrimination, fight discrimination'],
    upward: ['adj', 'hướng lên, tăng lên', 'moving or pointing toward a higher level', 'upward trend, upward mobility'],
    horizon: ['n', 'đường chân trời; tầm nhìn, chân trời mới', 'line where earth meets sky; limit of experience', 'on the horizon, broaden horizons'],
    barrel: ['n', 'thùng phuy, thùng gỗ tròn; nòng súng', 'large cylindrical container for liquids', 'oil barrel, per barrel'],
    pin: ['n', 'đinh ghim, mã PIN; ghim lại (v)', 'thin metal fastener; attach firmly', 'safety pin, pin a message'],
    sheer: ['adj', 'hoàn toàn, thuần túy; dốc đứng', 'complete and pure; very steep', 'sheer luck, sheer determination'],
    scatter: ['v', 'rải rác, phân tán, tung tóe', 'throw or move in different directions', 'scatter seeds, widely scattered'],
    bullet: ['n', 'viên đạn; dấu đầu dòng (bullet point)', 'metal projectile; list marker dot', 'bullet points, dodge a bullet'],
    citizenship: ['n', 'quyền công dân, quốc tịch', 'legal status of belonging to a country', 'dual citizenship, apply for citizenship'],
    grave: ['n', 'ngôi mộ; nghiêm trọng (adj)', 'burial place; very serious', 'grave concern, grave mistake'],
    incorrect: ['adj', 'không đúng, sai sót', 'wrong or not accurate', 'incorrect answer, incorrect password'],
    sympathy: ['n', 'sự cảm thông, chia buồn', 'understanding and care for someone suffering', 'express sympathy, feel sympathy for'],
    endless: ['adj', 'vô tận, kéo dài không dứt', 'seeming to have no end or limit', 'endless possibilities, endless debate'],
    swell: ['v', 'sưng lên, phồng lên, tăng vọt', 'grow larger in volume or number', 'swell up, rapidly swell'],
    worthy: ['adj', 'xứng đáng, đáng trân trọng', 'deserving respect, effort, or attention', 'worthy cause, worthy of praise'],
    unexpectedly: ['adv', 'bất ngờ, ngoài dự kiến', 'in a way that was not anticipated', 'resign unexpectedly, drop unexpectedly'],
    geography: ['n', 'môn địa lý, đặc điểm địa hình', 'study of earth landscapes and regions', 'world geography, physical geography'],
    tick: ['n', 'dấu tích (✓), tiếng tích tắc; đánh dấu (v)', 'check mark or clock sound', 'tick the box, clock ticks'],
    vowel: ['n', 'nguyên âm (a, e, i, o, u)', 'open speech sound such as a, e, i, o, u', 'short vowel, long vowel'],
    sphere: ['n', 'hình cầu; lĩnh vực, phạm vi ảnh hưởng', 'round 3D shape; area of activity', 'sphere of influence, public sphere'],
    outer: ['adj', 'ở bên ngoài, phía ngoài', 'located on the outside or farther out', 'outer space, outer layer'],
    consonant: ['n', 'phụ âm', 'speech sound made by blocking airflow', 'consonant cluster, voiced consonant'],
    tense: ['adj', 'căng thẳng; thì của động từ (n)', 'anxious and tight; verb time form', 'tense atmosphere, past tense'],
    arrow: ['n', 'mũi tên, dấu chỉ hướng', 'pointed shaft or directional symbol', 'follow the arrow, bow and arrow'],
    lung: ['n', 'lá phổi', 'breathing organ inside the chest', 'lung capacity, deep in the lungs'],
    liver: ['n', 'lá gan', 'large organ that cleans blood in the body', 'liver function, healthy liver'],
    vein: ['n', 'tĩnh mạch, mạch máu; gân lá', 'blood vessel carrying blood to the heart', 'blood veins, in a similar vein'],
    philosopher: ['n', 'nhà triết học, triết gia', 'person who studies deep questions of life', 'ancient philosopher, political philosopher'],
    civilization: ['n', 'nền văn minh', 'advanced stage of human society and culture', 'ancient civilization, modern civilization'],
    atomic: ['adj', 'thuộc nguyên tử, hạt nhân', 'relating to atoms or nuclear energy', 'atomic energy, atomic structure'],
    slavery: ['n', 'chế độ nô lệ', 'system of owning people as forced labor', 'abolish slavery, modern slavery'],
    bleed: ['v', 'chảy máu, rỉ máu', 'lose blood from an injury', 'bleed heavily, stop the bleeding'],
    emperor: ['n', 'hoàng đế', 'sovereign ruler of an empire', 'Roman emperor, imperial palace'],
    powder: ['n', 'bột mịn, phấn', 'fine dry particles crushed from a solid', 'baking powder, protein powder'],
    sword: ['n', 'thanh kiếm, gươm', 'weapon with a long metal blade', 'double-edged sword, draw a sword'],
    comma: ['n', 'dấu phẩy (,)', 'punctuation mark separating clauses or items', 'Oxford comma, comma splice'],
    whichever: ['det', 'bất cứ cái nào (trong nhóm cho sẵn)', 'any one of a limited set of options', 'whichever option, whichever comes first'],
    incredible: ['adj', 'đáng kinh ngạc, tuyệt vời khó tin', 'extraordinary or hard to believe', 'incredible achievement, incredible speed'],
    ridiculous: ['adj', 'nực cười, lố bịch, vô lý', 'absurd and deserving mockery', 'ridiculous price, look ridiculous'],
    terribly: ['adv', 'cực kỳ tệ; rất nhiều', 'extremely badly or very much', 'terribly sorry, terribly wrong'],
    incredibly: ['adv', 'vô cùng, đáng kinh ngạc', 'to an extraordinary degree', 'incredibly fast, incredibly helpful'],
    sneeze: ['v', 'hắt hơi; cái hắt hơi (n)', 'suddenly expel air through the nose', 'sneeze loudly, cover a sneeze'],

    // --- B2 Core & TOEIC ---
    necessarily: ['adv', 'nhất thiết, chắc chắn phải vậy', 'as a necessary result; inevitably', 'not necessarily, necessarily mean', 'A higher price does not necessarily guarantee better product quality.', 'Giá cao hơn không nhất thiết đảm bảo chất lượng sản phẩm tốt hơn.'],
    stack: ['n', 'chồng, đống gọn gàng; xếp chồng (v)', 'neat pile of objects placed on top of each other', 'stack of papers, tech stack', 'There is a tall stack of unread invoices waiting on the accountant\'s desk.', 'Có một chồng hóa đơn chưa đọc cao ngất đang chờ trên bàn kế toán.'],
    salesperson: ['n', 'nhân viên bán hàng', 'person whose job is selling products or services', 'experienced salesperson, retail salesperson', 'The salesperson patiently explained every warranty option to the customer.', 'Nhân viên bán hàng kiên nhẫn giải thích mọi gói bảo hành cho khách hàng.'],
    correspondence: ['n', 'thư từ trao đổi; sự tương ứng', 'letters or emails exchanged; close similarity', 'business correspondence, email correspondence', 'Please keep a copy of all official correspondence with the supplier.', 'Vui lòng lưu bản sao toàn bộ thư từ trao đổi chính thức với nhà cung cấp.'],
    banker: ['n', 'chuyên viên / lãnh đạo ngân hàng', 'person who works in banking or finance', 'investment banker, senior banker', 'The investment banker advised the startup on raising its next funding round.', 'Chuyên viên ngân hàng đầu tư đã tư vấn cho startup về vòng gọi vốn tiếp theo.'],
    optional: ['adj', 'tùy chọn, không bắt buộc', 'available to choose but not required', 'optional extra, strictly optional', 'Attending the afternoon workshop is completely optional for remote employees.', 'Tham dự hội thảo buổi chiều là hoàn toàn tùy chọn đối với nhân viên làm việc từ xa.'],
    seller: ['n', 'người bán, bên bán', 'person or company that sells something', 'best seller, verified seller', 'Both the buyer and the seller must sign the transfer agreement before Friday.', 'Cả bên mua lẫn bên bán đều phải ký thỏa thuận chuyển nhượng trước thứ Sáu.'],
    promptly: ['adv', 'ngay lập tức, đúng giờ, nhanh chóng', 'immediately and without delay', 'reply promptly, arrive promptly', 'Our customer service team responds promptly to every inquiry within two hours.', 'Đội chăm sóc khách hàng của chúng tôi phản hồi nhanh chóng mọi yêu cầu trong vòng hai giờ.'],
    retailer: ['n', 'nhà bán lẻ, đơn vị bán lẻ', 'business that sells goods directly to consumers', 'online retailer, major retailer', 'The online retailer offered free next-day delivery during the holiday sale.', 'Nhà bán lẻ trực tuyến đã miễn phí giao hàng ngày hôm sau trong đợt khuyến mãi lễ.'],
    disposal: ['n', 'sự xử lý rác thải; quyền tùy ý sử dụng', 'getting rid of waste; availability for use', 'waste disposal, at your disposal', 'Proper disposal of electronic waste helps protect local groundwater.', 'Xử lý rác thải điện tử đúng cách giúp bảo vệ nguồn nước ngầm địa phương.'],
    housekeeper: ['n', 'nhân viên buồng phòng, người quản gia', 'person employed to clean and manage a hotel or home', 'hotel housekeeper, head housekeeper', 'The hotel housekeeper refreshed the towels and restocked the minibar every morning.', 'Nhân viên buồng phòng khách sạn thay khăn mới và bổ sung đồ uống mỗi sáng.'],
    organizer: ['n', 'người / ban tổ chức; sổ kế hoạch', 'person who plans an event; storage planner', 'event organizer, conference organizer', 'Event organizers arranged shuttle buses between the hotel and the convention center.', 'Ban tổ chức sự kiện đã bố trí xe buýt trung chuyển giữa khách sạn và trung tâm hội nghị.'],
    booklet: ['n', 'cuốn sách mỏng, tập tài liệu hướng dẫn', 'small thin book giving information', 'instruction booklet, information booklet', 'Every visitor received a printed booklet with the exhibition map and schedule.', 'Mỗi khách tham quan đều nhận được tập tài liệu in kèm bản đồ và lịch trình triển lãm.'],
    outlet: ['n', 'cửa hàng bán lẻ chính hãng; ổ cắm điện; lối thoát', 'retail store or electrical socket', 'retail outlet, power outlet', 'The brand opened three new retail outlets in major shopping malls this year.', 'Thương hiệu đã mở ba cửa hàng bán lẻ mới tại các trung tâm thương mại lớn trong năm nay.'],
    packet: ['n', 'gói nhỏ, túi nhỏ; gói dữ liệu', 'small paper or plastic container; data unit', 'information packet, data packet', 'Please review the welcome packet before the orientation session starts.', 'Vui lòng xem qua bộ tài liệu chào mừng trước khi buổi định hướng bắt đầu.'],
    plumber: ['n', 'thợ sửa ống nước', 'skilled worker who installs and repairs water pipes', 'call a plumber, licensed plumber', 'Building maintenance called a licensed plumber to fix the leaking pipe immediately.', 'Bộ phận bảo trì tòa nhà đã gọi thợ sửa ống nước có chứng chỉ đến khắc phục ngay ống bị rò rỉ.'],
    deduction: ['n', 'khoản khấu trừ (thuế/lương); sự suy luận', 'amount subtracted; logical conclusion', 'tax deduction, logical deduction', 'Employees can claim a tax deduction for verified work-related travel expenses.', 'Nhân viên có thể yêu cầu khấu trừ thuế cho các chi phí công tác hợp lệ.'],
    incur: ['v', 'gánh chịu, phát sinh (chi phí, tổn thất)', 'become subject to costs, debt, or penalties', 'incur costs, incur a penalty', 'Late invoice payments will incur an additional five percent service fee.', 'Thanh toán hóa đơn trễ hạn sẽ phát sinh thêm 5% phí dịch vụ.'],
    instruct: ['v', 'hướng dẫn, chỉ thị, giảng dạy', 'teach or formally direct someone to do something', 'instruct staff, strictly instruct', 'The safety officer instructed all technicians to wear protective goggles in the lab.', 'Cán bộ an toàn đã chỉ thị mọi kỹ thuật viên đeo kính bảo hộ trong phòng thí nghiệm.'],
    hardware: ['n', 'phần cứng máy tính; thiết bị kim khí', 'physical computer components; metal tools', 'computer hardware, hardware upgrade', 'The IT department plans to replace outdated server hardware next quarter.', 'Phòng IT dự kiến thay thế phần cứng máy chủ lỗi thời vào quý tới.'],
    equip: ['v', 'trang bị đầy đủ thiết bị / kỹ năng', 'supply with necessary tools or skills', 'well-equipped, equip with', 'Every conference room is equipped with high-speed Wi-Fi and a 4K projector.', 'Mỗi phòng họp đều được trang bị Wi-Fi tốc độ cao và máy chiếu 4K.'],
    lengthy: ['adj', 'kéo dài, dài dòng', 'continuing for a long time; excessively long', 'lengthy process, lengthy delay', 'After a lengthy negotiation, both companies finally signed the five-year partnership.', 'Sau quá trình đàm phán kéo dài, cả hai công ty cuối cùng đã ký hợp tác năm năm.'],
    premium: ['n', 'phí bảo hiểm; chất lượng cao cấp (adj)', 'insurance fee; superior quality', 'insurance premium, premium quality', 'Customers are willing to pay extra for premium organic coffee beans.', 'Khách hàng sẵn sàng trả thêm tiền cho hạt cà phê hữu cơ cao cấp.'],
    specialty: ['n', 'chuyên môn, đặc sản, thế mạnh riêng', 'area of expert knowledge or signature product', 'local specialty, medical specialty', 'This bakery\'s specialty is fresh sourdough bread baked every morning.', 'Món đặc sản của tiệm bánh này là bánh mì men tự nhiên nướng mới mỗi sáng.'],
    tech: ['n', 'công nghệ, lĩnh vực công nghệ cao', 'short for technology or tech industry', 'high-tech, tech startup', 'The local tech sector created thousands of software engineering jobs last year.', 'Lĩnh vực công nghệ địa phương đã tạo ra hàng nghìn việc làm kỹ sư phần mềm năm ngoái.'],
    community: ['n', 'cộng đồng, khu dân cư', 'group of people sharing an area or interest', 'local community, online community'],
    particular: ['adj', 'cụ thể, đặc biệt, riêng biệt', 'specific rather than general', 'in particular, particular attention'],
    project: ['n', 'dự án; dự báo, trình chiếu (v)', 'planned piece of work; forecast (v)', 'launch a project, project deadline'],
    data: ['n', 'dữ liệu, số liệu thống kê', 'facts and statistics collected for analysis', 'data analysis, personal data'],
    species: ['n', 'loài sinh vật', 'group of similar living organisms', 'endangered species, marine species'],
    cooperation: ['n', 'sự hợp tác, phối hợp', 'working together toward a shared goal', 'in cooperation with, close cooperation'],
    regardless: ['adv', 'bất chấp, không phân biệt', 'without being affected by; despite', 'regardless of, regardless of cost'],
    sanction: ['n', 'lệnh trừng phạt; sự phê chuẩn chính thức', 'official penalty or formal approval', 'economic sanctions, impose sanctions'],
    stimulate: ['v', 'kích thích, thúc đẩy tăng trưởng', 'encourage activity, growth, or interest', 'stimulate growth, stimulate demand'],
    interior: ['n', 'nội thất, bên trong, nội địa', 'the inside part of a building or country', 'interior design, interior space'],
    servant: ['n', 'người phục vụ; công chức (civil servant)', 'person employed in domestic or public service', 'civil servant, public servant'],
    implementation: ['n', 'sự triển khai, thực thi kế hoạch', 'putting a plan or policy into action', 'smooth implementation, policy implementation'],
    exhaust: ['v', 'làm kiệt sức; dùng cạn kiệt; khí thải (n)', 'tire out completely; use up; vehicle fumes', 'exhausted, exhaust fumes'],
    veteran: ['n', 'người dày dặn kinh nghiệm; cựu chiến binh', 'person with long experience in a field', 'industry veteran, war veteran'],
    nerve: ['n', 'dây thần kinh; sự can đảm, căng thẳng', 'fiber carrying signals; courage or anxiety', 'get on nerves, lose one\'s nerve'],
    cluster: ['n', 'cụm, nhóm tập trung', 'group of similar things close together', 'business cluster, cluster together'],
    hint: ['n', 'lời gợi ý, dấu hiệu nhỏ', 'subtle clue or indirect suggestion', 'drop a hint, helpful hint'],
    hook: ['n', 'cái móc; câu mở đầu thu hút', 'curved fastener; catchy opening', 'get hooked on, off the hook'],
    genuine: ['adj', 'chính hãng, thật, chân thành', 'authentic, real, and sincere', 'genuine leather, genuine interest'],
    supplement: ['n', 'phần bổ sung, thực phẩm chức năng', 'something added to complete or enhance', 'dietary supplement, supplement income'],
    flexible: ['adj', 'linh hoạt, mềm dẻo', 'able to adapt easily to changes', 'flexible hours, flexible schedule'],
    grain: ['n', 'ngũ cốc, hạt thóc; hạt nhỏ', 'cereal crops like wheat or rice', 'whole grain, grain of salt'],
    snap: ['v', 'bẻ gãy rắc, chụp ảnh nhanh; nổi nóng', 'break suddenly; take a quick photo', 'snap a photo, snap decision'],
    refugee: ['n', 'người tị nạn', 'person forced to flee their country for safety', 'refugee camp, support refugees'],
    pregnancy: ['n', 'thai kỳ, sự mang thai', 'period of carrying a baby before birth', 'during pregnancy, early pregnancy'],
    experimental: ['adj', 'mang tính thử nghiệm, thực nghiệm', 'based on testing new ideas or methods', 'experimental design, experimental stage'],
    qualification: ['n', 'bằng cấp, trình độ chuyên môn', 'official diploma, skill, or requirement', 'academic qualification, job qualifications'],
    stain: ['n', 'vết bẩn, vết ố; làm ố (v)', 'colored mark difficult to remove', 'coffee stain, stain-resistant'],
    alongside: ['prep', 'bên cạnh, song hành cùng', 'next to or working together with', 'work alongside, park alongside'],
    gently: ['adv', 'nhẹ nhàng, êm ái, từ từ', 'in a soft, careful, or mild manner', 'handle gently, gently remind'],
    wipe: ['v', 'lau chùi, xóa sạch', 'clean a surface with a cloth; erase', 'wipe clean, wipe out'],
    gaze: ['v', 'nhìn chăm chú; ánh nhìn (n)', 'look steadily with focus or wonder', 'gaze at, steady gaze'],
    listener: ['n', 'người nghe, thính giả', 'person who listens attentively', 'good listener, radio listeners'],
    insure: ['v', 'mua bảo hiểm, bảo hiểm cho', 'arrange financial protection against loss', 'insure a car, fully insured'],
    found: ['v', 'thành lập, sáng lập (công ty/tổ chức)', 'establish an organization or institution', 'co-found, founded in'],
    paperwork: ['n', 'giấy tờ hành chính, thủ tục hồ sơ', 'routine administrative forms and documents', 'complete paperwork, cut down paperwork'],
    popularity: ['n', 'sự phổ biến, mức độ được ưa chuộng', 'state of being liked by many people', 'gain popularity, growing popularity'],
    enroll: ['v', 'đăng ký nhập học, ghi danh', 'officially register for a course or program', 'enroll in a course, open enrollment'],
    decorate: ['v', 'trang trí, trang hoàng', 'make a place look attractive with items', 'decorate a room, holiday decorations'],
    economical: ['adj', 'tiết kiệm (nhiên liệu, chi phí)', 'giving good value while using little money', 'economical car, fuel-economical'],
    microphone: ['n', 'micro thu âm', 'device that captures sound for recording', 'wireless microphone, speak into a microphone'],
    desktop: ['n', 'máy tính để bàn; màn hình chính', 'stationary computer or main screen area', 'desktop computer, desktop app'],
    distract: ['v', 'làm xao nhãng, đánh lạc hướng', 'draw attention away from a task', 'easily distracted, distract from'],
    hourly: ['adj', 'theo giờ, mỗi giờ một lần', 'measured, paid, or occurring every hour', 'hourly wage, hourly rate'],
    laundry: ['n', 'quần áo cần giặt, tiệm giặt là', 'clothes to be washed or washing service', 'do the laundry, laundry service'],
    tray: ['n', 'cái khay, mâm đựng', 'flat board with raised edges for carrying', 'serving tray, paper tray'],
    badge: ['n', 'thẻ nhân viên, huy hiệu', 'small emblem or ID worn on clothes', 'security badge, name badge'],
    excursion: ['n', 'chuyến tham quan, dã ngoại ngắn', 'short organized trip for leisure or study', 'day excursion, guided excursion'],
    translation: ['n', 'bản dịch, sự biên dịch', 'rendering text into another language', 'accurate translation, translation service'],
    mask: ['n', 'khẩu trang, mặt nạ; che giấu (v)', 'covering for the face; hide (v)', 'face mask, wear a mask'],
    considerably: ['adv', 'đáng kể, rất nhiều', 'by a notably large amount', 'improve considerably, considerably cheaper'],
    lawn: ['n', 'bãi cỏ (sân vườn)', 'area of neatly cut grass near a house', 'mow the lawn, front lawn'],
    microscope: ['n', 'kính hiển vi', 'optical instrument for viewing tiny objects', 'under a microscope, electron microscope'],
    rack: ['n', 'giá đỡ, kệ để đồ', 'frame or shelf for storing items', 'luggage rack, display rack'],
    statistics: ['n', 'số liệu thống kê, môn thống kê học', 'numerical data and science of analyzing it', 'official statistics, crime statistics'],
    tunnel: ['n', 'đường hầm', 'underground passage for roads or trains', 'underground tunnel, wind tunnel'],
    vitamin: ['n', 'vitamin, sinh tố', 'essential organic nutrient for health', 'vitamin C, daily vitamins'],
    alert: ['adj', 'tỉnh táo, cảnh giác; cảnh báo (v/n)', 'quick to notice danger; warning signal', 'stay alert, security alert'],
    login: ['n', 'đăng nhập, thông tin tài khoản đăng nhập', 'act of signing into a computer system', 'login details, login screen'],
    programmer: ['n', 'lập trình viên', 'person who writes computer software code', 'software programmer, senior programmer'],
    vacant: ['adj', 'còn trống (phòng, vị trí tuyển dụng)', 'empty or available to be filled', 'vacant position, vacant room'],
    optimistic: ['adj', 'lạc quan, tích cực', 'hopeful and confident about the future', 'remain optimistic, optimistic outlook'],
    projection: ['n', 'dự báo (doanh số/dân số); phép chiếu', 'estimate of future figures based on trends', 'sales projection, population projection'],
    solar: ['adj', 'thuộc năng lượng mặt trời', 'relating to or powered by the sun', 'solar energy, solar panels'],
    suburb: ['n', 'vùng ngoại ô', 'residential area outside a city center', 'live in the suburbs, quiet suburb'],
    ceiling: ['n', 'trần nhà; mức trần (giá/lương)', 'upper interior surface of a room; upper limit', 'glass ceiling, high ceiling'],
    costume: ['n', 'trang phục hóa trang, phục trang biểu diễn', 'clothes worn for a role, event, or tradition', 'traditional costume, stage costume'],
    inappropriate: ['adj', 'không phù hợp, khiếm nhã', 'not suitable or proper for the situation', 'inappropriate behavior, inappropriate remark'],
    layout: ['n', 'bố cục, cách sắp xếp mặt bằng', 'way parts of a page or room are arranged', 'office layout, page layout'],
    bankrupt: ['adj', 'phá sản, vỡ nợ', 'legally unable to pay outstanding debts', 'go bankrupt, declare bankruptcy'],
    embassy: ['n', 'đại sứ quán', 'official building of a country\'s ambassador', 'foreign embassy, embassy staff'],
    opt: ['v', 'lựa chọn, quyết định chọn (opt for)', 'make a choice from available options', 'opt for, opt out of'],
    parade: ['n', 'cuộc diễu hành, lễ duyệt binh', 'public celebration moving down a street', 'street parade, victory parade'],
    polish: ['v', 'đánh bóng, trau chuốt hoàn thiện', 'make smooth and shiny; refine text', 'polish a draft, shoe polish'],
    accordingly: ['adv', 'theo đó, cho phù hợp, vì vậy', 'in a way that matches the situation', 'act accordingly, adjust accordingly'],
    lifetime: ['n', 'cả đời, tuổi thọ sản phẩm', 'duration of a person\'s or product\'s life', 'once in a lifetime, lifetime warranty'],
    massage: ['n', 'sự mát-xa, xoa bóp thư giãn', 'rubbing muscles to relieve tension', 'deep tissue massage, massage therapy'],
    attorney: ['n', 'luật sư (tiếng Anh Mỹ)', 'lawyer legally qualified to represent clients', 'defense attorney, power of attorney'],
    consistently: ['adv', 'nhất quán, liên tục, đều đặn', 'in the same reliable way over time', 'perform consistently, consistently high'],
    deck: ['n', 'boong tàu; bộ bài; tầng xe buýt', 'floor of a ship; set of cards or slides', 'pitch deck, upper deck'],
    familiarize: ['v', 'làm quen, tìm hiểu kỹ', 'give someone thorough knowledge of something', 'familiarize yourself with'],
    overlook: ['v', 'bỏ qua, bỏ sót; nhìn ra (cảnh quan)', 'fail to notice; have a view over', 'easily overlooked, overlook the bay'],
    translator: ['n', 'biên dịch viên, người dịch thuật', 'person who translates written languages', 'certified translator, professional translator'],
    insufficient: ['adj', 'không đủ, thiếu hụt', 'not enough to meet a need', 'insufficient funds, insufficient evidence'],
    punctual: ['adj', 'đúng giờ, chuẩn giờ', 'happening or arriving at the exact agreed time', 'always punctual, punctual delivery'],
    relieve: ['v', 'làm dịu đi, giảm bớt (đau/áp lực)', 'ease pain, stress, or difficulty', 'relieve stress, relieve pain'],
    shorten: ['v', 'rút ngắn lại, thu gọn', 'make or become shorter in length or time', 'shorten the deadline, shorten a link'],
    subtract: ['v', 'trừ đi (toán học), khấu trừ', 'take away one number from another', 'subtract expenses, add and subtract'],
    ton: ['n', 'tấn (đơn vị khối lượng); rất nhiều', 'unit of weight equal to 1,000 kg', 'metric ton, tons of work'],
    vend: ['v', 'bán hàng (qua máy tự động / bán dạo)', 'offer small goods for sale', 'vending machine, street vendor'],
    forum: ['n', 'diễn đàn thảo luận, hội nghị mở', 'public meeting or online space for discussion', 'online forum, economic forum'],
    founder: ['n', 'nhà sáng lập, người thành lập', 'person who starts a company or institution', 'company founder, co-founder'],
    pad: ['n', 'sổ ghi chép, miếng đệm, bàn di chuột', 'stack of writing paper; soft cushion', 'notepad, mouse pad'],
    exotic: ['adj', 'kỳ lạ, ngoại lai, đến từ xứ sở xa xôi', 'originating in a distant foreign country', 'exotic fruit, exotic destination'],
    fabric: ['n', 'vải vóc, chất liệu dệt; cấu trúc xã hội', 'woven cloth or textile material', 'cotton fabric, social fabric'],
    gum: ['n', 'kẹo cao su; nướu răng, nhựa cây', 'chewing gum; tissue around teeth', 'chewing gum, gum disease'],
    await: ['v', 'chờ đợi, mong đợi (trang trọng)', 'wait for something expected', 'await approval, eagerly await'],
    crane: ['n', 'cần cẩu xây dựng; con sếu', 'tall lifting machine; long-legged bird', 'construction crane, tower crane'],
    dispose: ['v', 'vứt bỏ, xử lý (dispose of)', 'get rid of waste or unwanted items', 'dispose of properly, safely dispose'],
    invaluable: ['adj', 'vô giá, cực kỳ quý báu', 'extremely useful and beyond price', 'invaluable experience, invaluable advice'],
    spray: ['v', 'xịt, phun sương; bình xịt (n)', 'apply liquid in tiny droplets', 'spray paint, water spray'],
    anew: ['adv', 'lại từ đầu, làm mới lại', 'again in a fresh or different way', 'start anew, build anew'],
    hallway: ['n', 'hành lang, lối đi trong tòa nhà', 'long corridor connecting rooms', 'down the hallway, main hallway'],
    insert: ['v', 'chèn vào, đút vào, thêm vào', 'put or fit something inside another thing', 'insert a card, insert an image'],
    refresh: ['v', 'làm mới, tải lại trang, tiếp thêm năng lượng', 'revive energy or reload updated data', 'refresh the page, feel refreshed'],
    skateboard: ['n', 'ván trượt thể thao', 'short board mounted on four small wheels', 'ride a skateboard, skateboard park'],
    transmission: ['n', 'sự truyền tải (tín hiệu/bệnh); hộp số xe', 'sending signals/data; vehicle gearbox', 'data transmission, automatic transmission'],
    yen: ['n', 'đồng Yên Nhật (JPY); niềm khao khát', 'official currency of Japan', 'Japanese yen, yen exchange rate'],
    microwave: ['n', 'lò vi sóng; sóng vi ba', 'kitchen appliance heating food quickly', 'microwave oven, heat in the microwave'],
    resume: ['v', 'tiếp tục lại sau tạm dừng; sơ yếu lý lịch (CV)', 'start again after a pause; job CV', 'resume operations, submit a resume'],
    steer: ['v', 'lái xe/tàu, điều hướng, dẫn dắt', 'guide the direction of a vehicle or plan', 'steer clear of, steering wheel'],
    extinguisher: ['n', 'bình chữa cháy', 'portable device for putting out small fires', 'fire extinguisher, check extinguishers'],
    flaw: ['n', 'lỗi, khuyết điểm, lỗ hổng', 'imperfection, weakness, or design defect', 'design flaw, fatal flaw'],
    hurricane: ['n', 'cơn bão nhiệt đới lớn', 'severe tropical storm with violent winds', 'hurricane warning, hit by a hurricane'],
    interfere: ['v', 'can thiệp, gây cản trở', 'get involved without permission or obstruct', 'interfere with, interfere in'],
    rug: ['n', 'tấm thảm nhỏ trải sàn', 'small woven floor covering', 'wool rug, area rug'],
    suspicious: ['adj', 'đáng ngờ, khả nghi; đa nghi', 'causing doubt or distrust', 'suspicious activity, look suspicious'],
    underground: ['adj', 'dưới lòng đất, ngầm; tàu điện ngầm', 'beneath the earth\'s surface; secret', 'underground parking, underground station'],
    engagement: ['n', 'sự gắn kết, mức tương tác; lễ đính hôn', 'active involvement; promise to marry', 'customer engagement, high engagement'],
    interpreter: ['n', 'phiên dịch viên (dịch nói trực tiếp)', 'person who translates spoken language live', 'simultaneous interpreter, conference interpreter'],
    intersection: ['n', 'ngã tư, giao lộ, điểm giao nhau', 'point where two or more roads cross', 'busy intersection, at the intersection'],
    query: ['n', 'câu hỏi, truy vấn dữ liệu; thắc mắc (v)', 'question or database search request', 'search query, customer query'],
    reconsider: ['v', 'cân nhắc lại, xem xét lại quyết định', 'think again about a previous choice', 'reconsider a decision, carefully reconsider'],
    salon: ['n', 'tiệm làm tóc, thẩm mỹ viện', 'shop offering hair or beauty treatments', 'hair salon, beauty salon'],
    serial: ['adj', 'theo chuỗi, nối tiếp, số sê-ri', 'occurring in a numbered sequence', 'serial number, serial entrepreneur'],
    sketch: ['n', 'bản vẽ phác thảo; phác họa (v)', 'quick rough drawing or brief outline', 'rough sketch, sketch out an idea'],
    daytime: ['n', 'ban ngày, giờ làm việc ban ngày', 'hours between sunrise and sunset', 'daytime hours, during the daytime'],
    genre: ['n', 'thể loại (phim, nhạc, sách)', 'distinct category of art, music, or literature', 'film genre, literary genre'],
    unreliable: ['adj', 'không đáng tin cậy, hay trục trặc', 'not able to be trusted or depended on', 'unreliable source, unreliable data'],
    violate: ['v', 'vi phạm (luật lệ, quy định, quyền riêng tư)', 'break a rule, law, or agreement', 'violate a contract, violate privacy'],
    inherit: ['v', 'thừa kế (tài sản), di truyền (đặc điểm)', 'receive money, property, or traits from parents', 'inherit wealth, inherited trait'],
    lure: ['v', 'thu hút, dụ dỗ, lôi kéo', 'tempt or attract someone with a promise', 'lure customers, lure into'],
    contemplate: ['v', 'suy ngẫm, cân nhắc kỹ lưỡng', 'think deeply and carefully about something', 'contemplate a move, contemplate the future'],
    diplomacy: ['n', 'ngoại giao, sự khéo léo trong ứng xử', 'skill of managing international or delicate relations', 'public diplomacy, tact and diplomacy'],
    rocket: ['n', 'tên lửa; tăng vọt nhanh chóng (v)', 'space launch vehicle; rise sharply', 'launch a rocket, rocket science'],
    historically: ['adv', 'về mặt lịch sử, trong quá khứ', 'with reference to past events', 'historically significant, historically low'],
    backward: ['adv', 'lùi về phía sau; lạc hậu (adj)', 'toward the back or an earlier state', 'step backward, move backward'],
    consistency: ['n', 'tính nhất quán, sự kiên trì đều đặn', 'steady reliable standard over time', 'brand consistency, maintain consistency'],
    unprecedented: ['adj', 'chưa từng có tiền lệ', 'never done or experienced before', 'unprecedented growth, unprecedented scale'],
    spur: ['v', 'thúc đẩy, kích thích; động lực (n)', 'encourage faster action or development', 'spur innovation, spur economic growth'],
    processor: ['n', 'bộ vi xử lý (CPU); máy chế biến', 'central chip executing computer instructions', 'fast processor, food processor'],
    delegation: ['n', 'phái đoàn đại diện; sự ủy quyền', 'group of representatives; assigning tasks', 'trade delegation, task delegation'],
    spark: ['v', 'châm ngòi, khơi dậy; tia lửa (n)', 'trigger an event or bright flash of fire', 'spark debate, spark interest'],
    competitiveness: ['n', 'năng lực cạnh tranh', 'ability to compete effectively in a market', 'global competitiveness, boost competitiveness'],
    copper: ['n', 'kim loại đồng', 'reddish-brown conductive metal', 'copper wire, copper mining'],
    outright: ['adv', 'hoàn toàn, thẳng thừng, dứt khoát', 'completely, directly, without reservation', 'reject outright, buy outright'],
    wheat: ['n', 'lúa mì', 'cereal grain used to make flour and bread', 'whole wheat, wheat harvest'],
    financially: ['adv', 'về mặt tài chính', 'in terms of money and financial resources', 'financially independent, financially viable'],
    particle: ['n', 'hạt vật chất nhỏ li ti; tiểu từ', 'extremely tiny piece of matter', 'dust particles, subatomic particle'],
    successive: ['adj', 'liên tiếp, kế tiếp nhau', 'following one immediately after another', 'three successive years, successive rounds'],
    cheat: ['v', 'gian lận, lừa dối', 'act dishonestly to gain an unfair advantage', 'cheat on an exam, cheat the system'],
    originate: ['v', 'bắt nguồn từ, khởi nguồn', 'have a specified beginning or source', 'originate from, originate in'],
    prevention: ['n', 'sự phòng ngừa, ngăn chặn', 'stopping something harmful from happening', 'disease prevention, crime prevention'],
    idle: ['adj', 'nhàn rỗi, không hoạt động, để trống', 'not working, inactive, or unused', 'sit idle, idle capacity'],
    underestimate: ['v', 'đánh giá thấp, xem nhẹ', 'judge something as smaller or easier than it is', 'never underestimate, underestimate costs'],
    tolerate: ['v', 'chịu đựng, khoan dung, chấp nhận', 'accept or endure something unpleasant', 'tolerate criticism, zero tolerance'],
    coincide: ['v', 'trùng hợp, xảy ra đồng thời', 'occur at the exact same time or match closely', 'coincide with, coincide perfectly'],
    openly: ['adv', 'công khai, cởi mở, thẳng thắn', 'honestly and without hiding anything', 'speak openly, openly criticize'],
    competent: ['adj', 'có năng lực, thành thạo, đủ thẩm quyền', 'having the required skills to do a job well', 'highly competent, competent staff'],
    drain: ['v', 'rút cạn, tiêu hao; cống thoát nước (n)', 'empty liquid or exhaust energy/funds', 'brain drain, drain resources'],
    undoubtedly: ['adv', 'chắc chắn, không nghi ngờ gì nữa', 'without any doubt; certainly', 'undoubtedly true, undoubtedly the best'],
    correspondent: ['n', 'phóng viên thường trú, thông tín viên', 'journalist reporting news from a region', 'foreign correspondent, war correspondent'],
    doom: ['n', 'số phận bi thảm, sự diệt vong; kết án (v)', 'inevitable ruin or failure', 'doomed to fail, sense of doom'],
    explode: ['v', 'phát nổ; bùng nổ tăng vọt', 'burst violently; increase suddenly', 'population explodes, explode in popularity'],
    vow: ['v', 'thề, cam kết mạnh mẽ; lời thề (n)', 'make a serious formal promise', 'vow to reform, wedding vows'],
    cooperative: ['adj', 'có tinh thần hợp tác; hợp tác xã (n)', 'willing to work helpfully with others', 'cooperative approach, agricultural cooperative'],
    realization: ['n', 'sự nhận ra, sự hiện thực hóa', 'becoming fully aware; making a plan real', 'sudden realization, dream realization'],
    rape: ['n', 'hành vi cưỡng hiếp, xâm hại (thuật ngữ pháp lý)', 'serious legal crime of sexual assault', 'legal reform'],
    disguise: ['v', 'ngụy trang, che giấu; lớp vỏ bọc (n)', 'hide true identity or appearance', 'in disguise, blessing in disguise'],
    conceal: ['v', 'che giấu, giấu kín', 'keep something secret or out of sight', 'conceal facts, conceal emotions'],
    instinct: ['n', 'bản năng, trực giác tự nhiên', 'natural inborn impulse or reaction', 'survival instinct, gut instinct'],
    deliberate: ['adj', 'có chủ đích, cố ý; thận trọng', 'done intentionally and carefully', 'deliberate attempt, deliberate choice'],

    // --- C1 Academic ---
    oblige: ['v', 'bắt buộc về mặt pháp lý/đạo đức; làm ơn cho', 'legally or morally require someone', 'be obliged to, legally obliged'],
    stimulus: ['n', 'gói kích thích (kinh tế), tác nhân kích thích', 'something that sparks activity or growth', 'economic stimulus, fiscal stimulus'],
    bacteria: ['n', 'vi khuẩn (số nhiều)', 'microscopic single-celled organisms', 'harmful bacteria, beneficial bacteria'],
    drastically: ['adv', 'mạnh mẽ, triệt để, đột ngột', 'in an extreme and sudden way', 'drastically reduce, change drastically'],
    erase: ['v', 'xóa bỏ, tẩy sạch', 'remove marks, data, or memories completely', 'erase data, erase doubts'],
    fixture: ['n', 'đồ đạc lắp đặt cố định; lịch thi đấu', 'equipment permanently attached to a building', 'lighting fixture, permanent fixture'],
    mower: ['n', 'máy cắt cỏ', 'machine used to cut grass on lawns', 'lawn mower, robotic mower'],
    deteriorate: ['v', 'xấu đi, suy thoái, xuống cấp', 'become progressively worse in quality', 'deteriorate rapidly, deteriorating health'],
    con: ['n', 'mặt trái, điểm bất lợi; trò lừa đảo', 'disadvantage (pros and cons); scam', 'pros and cons, con artist'],
    vertical: ['adj', 'thẳng đứng, theo chiều dọc', 'standing upright at a right angle to flat ground', 'vertical integration, vertical axis'],
    legacy: ['n', 'di sản để lại; hệ thống cũ', 'lasting impact or gift left for the future', 'lasting legacy, legacy system'],
    conditional: ['adj', 'có điều kiện, phụ thuộc vào', 'subject to one or more requirements', 'conditional offer, conditional clause'],
    sacrifice: ['n', 'sự hy sinh; hy sinh (v)', 'giving up something valued for a higher goal', 'make a sacrifice, sacrifice quality'],
    conviction: ['n', 'niềm tin vững chắc; bản án kết tội', 'firmly held belief; formal guilty verdict', 'deep conviction, criminal conviction'],
    align: ['v', 'căn chỉnh thẳng hàng, đồng bộ hóa', 'bring into agreement or straight position', 'align with goals, closely aligned'],
    bribe: ['n', 'khoản hối lộ; hối lộ (v)', 'money offered illegally to influence decisions', 'accept a bribe, anti-bribery'],
    loom: ['v', 'lờ mờ hiện ra, đe dọa cận kề', 'appear large, threatening, or imminent', 'looming crisis, loom large'],
    drift: ['v', 'trôi dạt, trôi đi chậm rãi; xu hướng', 'move slowly without control', 'drift apart, continental drift'],
    simplicity: ['n', 'sự đơn giản, tính tinh gọn', 'quality of being clear and uncomplicated', 'elegant simplicity, for simplicity'],
    succession: ['n', 'chuỗi liên tiếp; sự kế nhiệm', 'sequence of events; taking over a role', 'in quick succession, leadership succession'],
    notable: ['adj', 'đáng chú ý, nổi bật', 'important and deserving special attention', 'notable exception, notable progress'],
    shortfall: ['n', 'sự thiếu hụt (ngân sách, nguồn cung)', 'deficit between what is needed and available', 'budget shortfall, funding shortfall'],
    kidnap: ['v', 'bắt cóc', 'abduct someone illegally by force', 'kidnap attempt, kidnapping case'],
    dual: ['adj', 'kép, hai mặt, song song', 'consisting of two parts or purposes', 'dual citizenship, dual purpose'],
    empower: ['v', 'trao quyền, tiếp thêm sức mạnh', 'give authority, confidence, or control to', 'empower employees, empower women'],
    bilateral: ['adj', 'song phương (giữa 2 bên / 2 nước)', 'involving two sides or two countries', 'bilateral trade, bilateral agreement'],
    elaborate: ['adj', 'tỉ mỉ, công phu; giải thích chi tiết (v)', 'detailed and complex; explain further', 'elaborate on, elaborate plan'],
    credible: ['adj', 'đáng tin cậy, có cơ sở thuyết phục', 'believable and supported by evidence', 'credible source, credible evidence'],
    woe: ['n', 'nỗi buồn khổ, khó khăn lớn', 'great sorrow, distress, or serious trouble', 'economic woes, financial woes'],
    casino: ['n', 'sòng bạc', 'public building where gambling games are played', 'casino resort, online casino'],
    hurdle: ['n', 'rào cản, trở ngại cần vượt qua', 'obstacle or difficulty to overcome', 'clear a hurdle, regulatory hurdle'],
    incline: ['n', 'con dốc nghiêng; có khuynh hướng (v)', 'slope; feel willing or likely (be inclined to)', 'be inclined to, steep incline'],
    enlarge: ['v', 'mở rộng, phóng to', 'make larger in size or scope', 'enlarge a photo, enlarge the facility'],
    differentiation: ['n', 'sự khác biệt hóa, sự phân biệt', 'process of distinguishing or standing apart', 'product differentiation, market differentiation'],
    sovereignty: ['n', 'chủ quyền quốc gia, quyền tự quyết', 'supreme independent authority of a state', 'national sovereignty, digital sovereignty'],
    asylum: ['n', 'quyền tị nạn chính trị, nơi trú ẩn an toàn', 'protection granted to political refugees', 'seek asylum, political asylum'],
    communism: ['n', 'chủ nghĩa cộng sản', 'political system of collective ownership', 'history of communism'],
    eventual: ['adj', 'sau cùng, rốt cuộc sẽ xảy ra', 'happening at the end of a long process', 'eventual outcome, eventual success'],
    synthetic: ['adj', 'tổng hợp, nhân tạo (không tự nhiên)', 'made artificially by chemical synthesis', 'synthetic fiber, synthetic material'],
    prop: ['n', 'đạo cụ sân khấu; cột chống; chống đỡ (v)', 'object used on stage; support to hold up', 'stage prop, prop up the economy'],
    conspiracy: ['n', 'âm mưu, thuyết âm mưu', 'secret plan by a group to do harm', 'conspiracy theory, political conspiracy'],
    presume: ['v', 'giả định, cho rằng (khi chưa chắc chắn)', 'suppose something is true based on probability', 'presume innocent, I presume'],
    progression: ['n', 'sự tiến triển, quá trình phát triển dần', 'gradual movement forward step by step', 'career progression, steady progression', 'The course offers a clear progression from beginner grammar to academic writing.', 'Khóa học mang lại lộ trình tiến triển rõ ràng từ ngữ pháp cơ bản đến viết học thuật.'],
    cylinder: ['n', 'hình trụ, xi-lanh, bình chứa hình trụ', 'solid tube with circular ends', 'gas cylinder, engine cylinder', 'Inspect every gas cylinder for leaks before storing it in the warehouse.', 'Kiểm tra kỹ từng bình khí hình trụ xem có rò rỉ không trước khi đưa vào kho.'],
    sodium: ['n', 'natri (nguyên tố hóa học / muối ăn)', 'soft metallic element found in table salt', 'low sodium, sodium intake', 'Health experts recommend reducing daily sodium intake to prevent high blood pressure.', 'Các chuyên gia y tế khuyến nghị giảm lượng natri nạp hằng ngày để ngừa cao huyết áp.'],
    predominantly: ['adv', 'chủ yếu, phần lớn', 'mainly; for the most part', 'predominantly urban, predominantly young', 'The coastal region relies predominantly on renewable wind energy for electricity.', 'Vùng ven biển phụ thuộc chủ yếu vào năng lượng gió tái tạo để phát điện.'],
    oscillation: ['n', 'sự dao động qua lại, sự biến động', 'regular back-and-forth movement or fluctuation', 'market oscillation, regular oscillation', 'Sensors measured the subtle oscillation of the suspension bridge during high winds.', 'Cảm biến đo độ dao động nhẹ của cầu treo trong điều kiện gió lớn.'],
    crystal: ['n', 'tinh thể, pha lê; trong suốt rõ ràng', 'clear mineral structure or fine glass', 'crystal clear, quartz crystal', 'Her presentation made the quarterly financial targets crystal clear to investors.', 'Bài thuyết trình của cô ấy làm rõ rành mạch mục tiêu tài chính quý cho nhà đầu tư.'],
    fossil: ['n', 'hóa thạch; nhiên liệu hóa thạch', 'preserved remains of ancient organisms', 'fossil fuels, fossil record'],
    dimensional: ['adj', 'thuộc chiều kích thước (2D, 3D)', 'relating to measurable dimensions', 'three-dimensional, multi-dimensional', 'Architects presented a three-dimensional model of the eco-friendly office complex.', 'Các kiến trúc sư đã trình bày mô hình ba chiều của khu văn phòng thân thiện môi trường.'],
    alien: ['adj', 'xa lạ, ngoại lai; người ngoài hành tinh (n)', 'unfamiliar or from another world/country', 'alien concept, alien species'],
    clay: ['n', 'đất sét', 'stiff sticky earth molded for pottery', 'clay pot, modeling clay'],

    // --- C2 Academic Mastery ---
    hypothesis: ['n', 'giả thuyết khoa học', 'proposed explanation tested by research', 'test a hypothesis, working hypothesis'],
    embed: ['v', 'nhúng vào, gắn chặt vào, khắc sâu', 'fix firmly inside a surrounding mass or system', 'embed a video, deeply embedded'],
    parameter: ['n', 'tham số, thông số giới hạn', 'measurable factor defining system boundaries', 'set parameters, key parameters'],
    methodology: ['n', 'phương pháp luận nghiên cứu', 'system of methods used in a field of study', 'research methodology, sound methodology'],
    accrue: ['v', 'tích lũy dần (lãi suất, lợi ích, nợ)', 'accumulate or grow steadily over time', 'accrue interest, accrued benefits'],
    denote: ['v', 'biểu thị, chỉ rõ, mang nghĩa là', 'be a clear sign or symbol of something', 'denote status, clearly denote'],
    incumbent: ['n', 'người đương nhiệm; có trách nhiệm (adj)', 'current holder of an official position', 'incumbent president, incumbent upon'],
    proposition: ['n', 'đề xuất, luận điểm, mệnh đề', 'suggested plan or formal statement', 'value proposition, business proposition'],
    secular: ['adj', 'thế tục, phi tôn giáo', 'not connected with religious matters', 'secular state, secular education'],
    provincial: ['adj', 'thuộc cấp tỉnh, địa phương; cục bộ', 'relating to a province outside the capital', 'provincial government, provincial level'],
    reconcile: ['v', 'hòa giải, dung hòa, đối chiếu sổ sách', 'restore harmony or make accounts consistent', 'reconcile differences, reconcile accounts'],
    proprietary: ['adj', 'độc quyền sở hữu (công nghệ/phần mềm)', 'exclusively owned under patent or trademark', 'proprietary software, proprietary technology'],
    denounce: ['v', 'lên án công khai, tố giác mạnh mẽ', 'publicly declare something wrong or evil', 'strongly denounce, denounce corruption'],
    prone: ['adj', 'dễ bị, có xu hướng mắc phải (prone to)', 'likely to suffer from or experience something', 'error-prone, prone to flooding'],
    residue: ['n', 'phần cặn còn sót lại, dư lượng', 'small amount remaining after a process', 'chemical residue, pesticide residue'],
    gut: ['n', 'đường ruột; trực giác (gut feeling)', 'digestive tract; deep intuitive sense', 'gut feeling, gut health'],
    precipitate: ['v', 'gây ra đột ngột, đẩy nhanh (khủng hoảng)', 'cause a sudden undesirable event', 'precipitate a crisis, precipitate change'],
    splice: ['v', 'nối ghép (dây, đoạn phim, gen)', 'join two ends cleanly into one continuous piece', 'comma splice, gene splicing'],
    fin: ['n', 'vây cá, cánh ổn định (tàu/máy bay)', 'flat appendage used by fish for swimming', 'shark fin, cooling fin'],
    photographic: ['adj', 'thuộc nhiếp ảnh; trí nhớ như chụp ảnh', 'relating to photography or vivid recall', 'photographic memory, photographic evidence'],
    volition: ['n', 'ý chí tự nguyện, quyền tự quyết', 'power of making one\'s own free choice', 'of one\'s own volition'],
    demonstrator: ['n', 'người biểu tình; người trình diễn sản phẩm', 'protester or product presenter', 'peaceful demonstrators, product demonstrator']
};

const masterMap = new Map(Object.entries(JSON.parse(fs.readFileSync(MASTER_CACHE_PATH, 'utf8'))));
const themed = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'themed_decks.json'), 'utf8'));
const curatedMap = new Map();
for (const deck of themed.decks || []) {
    for (const w of deck.words || []) {
        if (w?.front) curatedMap.set(w.front.trim().toLowerCase(), w);
    }
}

// Merge CURATED_440 into masterMap cleanly
let injected = 0;
for (const [w, arr] of Object.entries(CURATED_440)) {
    const [pos, m, en, col, ex, exm] = arr;
    const prev = masterMap.get(w) || {};
    masterMap.set(w, {
        pos,
        m,
        en,
        col: col || prev.col || '',
        ex: ex || prev.ex || '',
        exm: exm || prev.exm || ''
    });
    injected++;
}
fs.writeFileSync(MASTER_CACHE_PATH, JSON.stringify(Object.fromEntries(masterMap)), 'utf8');

// Sync across ALL 4 exam corpus packs + ALL 6 CEFR A1-C2 packs + manifest.json
const BAD_SYNS = { school: 'shoal', die: 'break', edit: 'delete', find: 'get, receive, obtain' };
const packIds = ['ngsl', 'tsl', 'bsl', 'nawl'];
const uniqueBest = new Map();

for (const id of packIds) {
    const filePath = path.join(DATA_DIR, `${id}.json`);
    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    for (const item of data.words || []) {
        const w = item.w.toLowerCase();
        const cur = curatedMap.get(w);
        const sc = masterMap.get(w);

        if (cur) {
            item.pos = cur.pos || item.pos;
            item.m = cur.back || item.m;
            if (cur.definitionEn) item.en = cur.definitionEn;
            if (cur.meaningJa) item.ja = cur.meaningJa;
            if (cur.wordFamily) item.wf = cur.wordFamily;
            if (cur.collocations) item.col = cur.collocations;
            if (cur.synonym) item.syn = cur.synonym;
            if (cur.example) item.ex = cur.example;
            if (cur.exampleMeaning) item.exm = cur.exampleMeaning;
        } else if (sc) {
            if (sc.pos) item.pos = sc.pos;
            if (sc.m) item.m = sc.m;
            if (sc.en) item.en = sc.en;
            if (sc.col) item.col = sc.col;
            if (sc.ex && sc.exm) {
                item.ex = sc.ex;
                item.exm = sc.exm;
            }
        }

        if (BAD_SYNS[w] && item.syn === BAD_SYNS[w]) delete item.syn;
        if (item.ex && /\.\.\.|\(by\)/.test(item.ex) && CURATED_440[w]?.[4]) {
            item.ex = CURATED_440[w][4];
            item.exm = CURATED_440[w][5];
        }
        if (item.exm) {
            item.exm = item.exm.trim().replace(/\s+,/g, ',');
            if (/^[a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/.test(item.exm)) {
                item.exm = item.exm.charAt(0).toUpperCase() + item.exm.slice(1);
            }
            if (!/[.?!]$/.test(item.exm)) item.exm += '.';
        }

        if (!uniqueBest.has(w)) uniqueBest.set(w, item);
    }
    data.cleanedAt = new Date().toISOString();
    data.enrichedAt = new Date().toISOString();
    fs.writeFileSync(filePath, JSON.stringify(data), 'utf8');
}

const cefrBuckets = { A1: [], A2: [], B1: [], B2: [], C1: [], C2: [] };
for (const item of uniqueBest.values()) {
    cefrBuckets[cefrBuckets[item.cefr] ? item.cefr : 'B2'].push(item);
}
for (const lvl of ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']) {
    const filePath = path.join(DATA_DIR, `cefr_${lvl.toLowerCase()}.json`);
    const d = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    d.words = cefrBuckets[lvl];
    d.total = cefrBuckets[lvl].length;
    d.cleanedAt = new Date().toISOString();
    fs.writeFileSync(filePath, JSON.stringify(d), 'utf8');
}

const manifestPath = path.join(DATA_DIR, 'manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
manifest.generatedAt = new Date().toISOString();
manifest.uniqueWords = uniqueBest.size;
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');

// FINAL ZERO-COMPROMISE QUALITY AUDIT ACROSS ALL 5,403 UNIQUE WORDS!
let hasP = 0, hasUk = 0, hasPos = 0, hasCefr = 0, hasEn = 0, hasEx = 0, hasCol = 0, hasSyn = 0, hasWf = 0;
let unclosedParen = 0, brokenTag = 0, longM = 0;
const missingExList = [];
for (const w of uniqueBest.values()) {
    if (w.p) hasP++;
    if (w.pUk) hasUk++;
    if (w.pos) hasPos++;
    if (w.cefr) hasCefr++;
    if (w.en) hasEn++;
    if (w.ex && w.exm) hasEx++; else missingExList.push(w.w);
    if (w.col) hasCol++;
    if (w.syn) hasSyn++;
    if (w.wf) hasWf++;
    const m = w.m || '';
    if ((m.match(/\(/g) || []).length !== (m.match(/\)/g) || []).length) unclosedParen++;
    if (/<thgt>|<Mỹ>|Cách viết khác|chăn sóc|từ hiếm|nghĩa hiếm|từ cổ/i.test(m)) brokenTag++;
    if (m.length > 85) longM++;
}

console.log('=== FINAL 100% CORPUS AUDIT ===');
console.log({
    injected,
    uniqueWords: uniqueBest.size,
    hasP, hasUk, hasPos, hasCefr, hasEn, hasEx, hasCol, hasSyn, hasWf,
    unclosedParen, brokenTag, longM,
    missingExCount: missingExList.length,
    missingExSample: missingExList.slice(0, 10)
});
