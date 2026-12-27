/**
 * Tadaima Tokyo 3D — Zone 9 (Asakusa Shrine & Hanabi Matsuri) + 6-Chapter Tokyo Life Storyline
 * Strictly zero purple/violet/indigo palette.
 */

export const MATSURI_WORLD_ZONE = {
    id: 'matsuri',
    order: 11,
    jaName: '大阪天満宮 — 天神祭・花火',
    name: 'Đền Osaka Tenmangu & Pháo Hoa Tenjin',
    subtitle: 'Cầu đỗ JLPT tại Đền Học Vấn Osaka Tenmangu, vớt cá vàng 金魚すくい, ăn Takoyaki & ngắm pháo hoa Tenjin Matsuri',
    badge: '⛩️',
    level: 'N4',
    spawn: [0, 0, 5.0],
    bounds: { minX: -6.5, maxX: 6.5, minZ: -1.8, maxZ: 5.8 },
    hotspots: [
        {
            id: 'matsuri_shrine_omikuji',
            type: 'dialogue',
            title: 'Đền Osaka Tenmangu • Rút quẻ Omikuji (おみくじ)',
            jaTitle: '大阪天満宮・合格祈願',
            missionHint: 'Bước lên chính điện Đền Học Vấn Osaka Tenmangu rung chuông cầu đỗ JLPT & rút quẻ Omikuji!',
            pos: [0, 1.1, -2.2],
            standPos: [0, 0, -1.0],
            lookAt: [0, 1.8, -3.2],
            camPos: [-1.4, 2.0, 1.2],
            npcName: 'Nữ tư tế Miko-san (Osaka Tenmangu)',
            npcJa: '大阪天満宮の巫女',
            npcReading: 'おおさかてんまんぐうの みこ',
            npcVoice: 'female',
            rewardYen: 800,
            rewardXp: 28,
            grantsItem: 'matsuri_omamori',
            steps: [
                {
                    ja: 'こんばんは、大阪天満宮へようこそ。神社でお参りするときの正しい作法をご存じですか？',
                    reading: 'こんばんは、おおさかてんまんぐうへ ようこそ。じんじゃで おまいり するときの ただしい さほうを ごぞんじですか？',
                    vi: 'Chào buổi tối, chào mừng tới Đền Học Vấn Osaka Tenmangu. Bạn có biết lễ nghi cầu nguyện đúng chuẩn tại đền Thần đạo Nhật Bản không?',
                    vocab: [
                        { front: '参拝', hiragana: 'さんぱい', sinoVietnamese: 'THAM BÁI', back: 'Đi lễ đền / Viếng chùa cầu nguyện', pos: 'N/Vs', level: 'N3', example: 'お正月に神社へ参拝します。', exampleMeaning: 'Dịp năm mới tôi đi lễ đền cầu may.' },
                        { front: 'お賽銭', hiragana: 'おさいせん', sinoVietnamese: 'TÁI TIỀN', back: 'Tiền công đức bỏ vào hòm gỗ ở đền', pos: 'N', level: 'N3', example: '五円玉をお賽銭箱に入れます。', exampleMeaning: 'Bỏ đồng xu 5 Yên (Go-en = hữu duyên) vào hòm công đức.' },
                    ],
                    choices: [
                        { ja: '二礼二拍手一礼（にれい・にはくしゅ・いちれい）でお祈りします！', reading: 'にれい・にはくしゅ・いちれいで おいのり します！', vi: 'Cúi đầu 2 lần, vỗ tay 2 lần, cầu nguyện rồi cúi đầu 1 lần ạ!', quality: 'best', replyJa: '素晴らしいです！五円玉で「ご縁」を結ぶとさらに縁起が良いですよ！', replyVi: 'Tuyệt vời! Bỏ đồng xu 5 Yên (Go-en = Hữu duyên) càng mang lại nhiều may mắn nhé!', tip: 'Nhớ nghi lễ đền Thần đạo Nhật (神社): 2 cúi – 2 vỗ tay – cầu nguyện – 1 cúi! (Chùa Phật giáo お寺 không vỗ tay).' },
                        { ja: '大きな声で叫んで拍手を10回します。', reading: 'おおきな こえで さけんで はくしゅを 10かい します。', vi: 'Hô thật to rồi vỗ tay 10 cái.', quality: 'miss', replyJa: 'ふふ、神様が驚いてしまいますよ！静かに「二礼二拍手一礼」しましょうね。', replyVi: 'Hihi, thần linh giật mình mất đấy! Nhẹ nhàng 2 cúi - 2 vỗ tay - 1 cúi nhé.', tip: 'Đền có cổng đỏ 鳥居 (Torii) là Thần đạo (神社), dùng 二礼二拍手一礼.' },
                        { ja: 'お賽銭箱からお金を借ります。', reading: 'おさいせんばこから おかねを かります。', vi: 'Mượn tạm tiền từ hòm công đức.', quality: 'miss', replyJa: 'それは絶対ダメですよ〜！(笑) 5円玉を入れてお願いしましょうね！', replyVi: 'Tuyệt đối không được nhé! (cười) Hãy thả đồng 5 Yên và ước nguyện nha!', tip: '五円 (5 Yên) đồng âm với ご縁 (duyên lành) trong tiếng Nhật!' },
                    ],
                },
                {
                    ja: 'さあ、おみくじを引いてみましょう！…わあ！「大吉」が出ましたよ！「大吉」はどんな運勢ですか？',
                    reading: 'さあ、おみくじを ひいてみましょう！…わあ！「だいきち」が でましたよ！「だいきち」は どんな うんせいですか？',
                    vi: 'Nào, hãy thử rút quẻ Omikuji xem sao! ...Oa! Ra quẻ 「大吉」 rồi! 「大吉」 nghĩa là vận may thế nào?',
                    vocab: [
                        { front: 'おみくじ', hiragana: 'おみくじ', back: 'Quẻ xăm cầu may tại đền chùa Nhật Bản', pos: 'N', level: 'N4', example: '神社でおみくじを引いたら大吉でした！', exampleMeaning: 'Tôi rút quẻ ở đền và trúng quẻ Đại Cát!' },
                        { front: '大吉', hiragana: 'だいきち', sinoVietnamese: 'ĐẠI CÁT', back: 'Quẻ Đại Cát (may mắn tuyệt đỉnh nhất!)', pos: 'N', level: 'N3', example: '今年は大吉だからJLPTに合格できそう！', exampleMeaning: 'Năm nay rút được Đại Cát nên chắc sẽ đỗ JLPT!' },
                    ],
                    choices: [
                        { ja: '一番縁起の良い「最高の幸運」！JLPT合格お守りもいただきます！', reading: 'いちばん えんぎの いい「さいこうの こううん」！JLPT ごうかく おまもりも いただきます！', vi: 'Quẻ may mắn tuyệt vời nhất! Cho em thỉnh thêm bùa Đỗ JLPT ạ!', quality: 'best', replyJa: 'おめでとうございます！大阪での夢と日本語の勉強、ずっと応援しています！合格お守りをどうぞ！', replyVi: 'Chúc mừng bạn! Chúc ước mơ tại Osaka & hành trình học tiếng Nhật của bạn đại thành công! Tặng bạn Bùa Đỗ JLPT!', tip: 'Thứ tự quẻ Omikuji: 大吉 (Đại cát) > 中吉 > 小吉 > 吉 > 末吉 > 凶 (Hung — buộc lên giá gỗ ở đền để hóa giải!).' },
                        { ja: '一番悪い運勢なので帰ります。', reading: 'いちばん わるい うんせい なので かえります。', vi: 'Là quẻ xui nhất nên em về đây.', quality: 'miss', replyJa: '逆ですよ！「大吉」は一番ラッキーな当たりくじです！', replyVi: 'Ngược rồi! 大吉 là quẻ may mắn nhất luôn đấy!', tip: 'Nếu lỡ rút trúng 凶 (Hung) chỉ cần buộc giấy lên dây ở đền để bỏ lại vận xui.' },
                        { ja: '明日の天気予報です。', reading: 'あしたの てんきよほう です。', vi: 'Là dự báo thời tiết ngày mai.', quality: 'miss', replyJa: 'おみくじは運勢を占う紙ですよ！大吉おめでとうございます！', replyVi: 'Omikuji là quẻ xem vận may nhé! Chúc mừng bạn trúng Đại Cát!', tip: 'Bùa hộ mệnh gọi là お守り (おまもり) — nên giữ bên cặp/ví 1 năm.' },
                    ],
                },
            ],
        },
        {
            id: 'matsuri_takoyaki_yuna',
            type: 'dialogue',
            title: 'Đêm Pháo Hoa & Takoyaki cùng Yuna-san',
            jaTitle: 'ゆなさん・屋台と花火大会',
            missionHint: 'Qua gian hàng Takoyaki nóng hổi gặp Yuna-san cùng ngắm pháo hoa Tenjin Osaka!',
            pos: [-3.4, 1.1, 2.1],
            standPos: [-2.1, 0, 2.1],
            lookAt: [-3.6, 1.4, 2.4],
            camPos: [-0.6, 1.9, 3.8],
            npcName: 'Bạn bản xứ Yuna-san',
            npcJa: 'ゆなさん',
            npcReading: 'ゆなさん',
            npcVoice: 'female',
            rewardYen: 950,
            rewardXp: 30,
            steps: [
                {
                    ja: 'わあ、花火が上がったよ！たまや〜！アツアツのたこ焼き、一緒に食べない？',
                    reading: 'わあ、はなびが あがったよ！たまや〜！アツアツの たこやき、いっしょに たべない？',
                    vi: 'Oa, pháo hoa bắn lên rồi kìa! Tamaya~! Ăn bánh bạch tuộc Takoyaki nóng hổi cùng tớ không?',
                    vocab: [
                        { front: '花火大会', hiragana: 'はなびたいかい', sinoVietnamese: 'HOA HỎA ĐẠI HỘI', back: 'Lễ hội bắn pháo hoa mùa hè Nhật Bản', pos: 'N', level: 'N4', example: '友達と浴衣を着て花火大会へ行きました。', exampleMeaning: 'Tôi đã mặc Yukata đi xem lễ hội pháo hoa cùng bạn.' },
                        { front: '思い出', hiragana: 'おもいで', sinoVietnamese: 'TƯ XUẤT', back: 'Kỷ niệm đẹp / Hồi ức', pos: 'N', level: 'N4', example: '大阪の天神祭は一生の思い出です。', exampleMeaning: 'Lễ hội Tenjin mùa hè ở Osaka là kỷ niệm đẹp cả đời.' },
                    ],
                    choices: [
                        { ja: 'わあ、最高！日本に来て本当に良かった！一生の思い出になったよ！', reading: 'わあ、さいこう！にほんに きて ほんとうに よかった！いっしょうの おもいでに なったよ！', vi: 'Oa, tuyệt vời quá! Sang Nhật thật sự là quyết định đúng đắn! Đây là kỷ niệm đáng nhớ cả đời!', quality: 'best', replyJa: 'えへへ、日本語も最初よりずっと上手になったね！これからもずっと友達だよ！', replyVi: 'Hihi, tiếng Nhật của cậu giỏi hơn hồi mới sang nhiều lắm luôn! Sau này mãi là bạn thân nhé!', tip: '「〜て本当に良かった！」 = Thật sự may mắn/tuyệt vời vì đã làm gì (câu biểu đạt cảm xúc siêu tự nhiên!).' },
                        { ja: 'いただきます！マヨネーズと鰹節たっぷりかけてください！', reading: 'いただきます！マヨネーズと かつおぶし たっぷり かけて ください！', vi: 'Xin mời ăn! Cho nhiều sốt mayonnaise và cá bào nhảy múa nhé!', quality: 'best', replyJa: '通だねえ！熱々だから火傷しないように気をつけて食べてね！', replyVi: 'Sành ăn ghê! Nóng hổi đấy nên cẩn thận kẻo bỏng lưỡi nha!', tip: '鰹節 (かつおぶし) = Cá ngừ bào khô nhảy múa trên viên Takoyaki nóng!' },
                        { ja: '眠いから花火は見ません。', reading: 'ねむいから はなびは みません。', vi: 'Buồn ngủ quá không xem pháo hoa đâu.', quality: 'miss', replyJa: 'ええっ、せっかくなのに！ほら、あの大きい金色の花火だけ見ていこうよ！', replyVi: 'Ơ uổng quá đi! Kìa xem nốt chùm pháo hoa vàng rực rỡ kia đã rồi về nhé!', tip: 'Người Nhật hay hô 「たまや〜！」 khi ngắm pháo hoa rực sáng trên trời.' },
                    ],
                },
                {
                    ja: '日本での暮らし、最初はドキドキしたけど今はもう第二の故郷みたいだね。家に帰ったときの温かい一言といえば？',
                    reading: 'にほんでの くらし、さいしょは ドキドキしたけど いまは もう だいにの ふるさと みたいだね。いえに かえったときの あたたかい ひとことと いえば？',
                    vi: 'Cuộc sống ở Nhật ban đầu hồi hộp lắm mà giờ như quê hương thứ hai rồi nhỉ. Câu nói ấm áp mỗi khi về nhà ở Nhật là gì?',
                    vocab: [
                        { front: 'ただいま', hiragana: 'ただいま', back: 'Tôi đã về rồi đây (câu nói ấm áp khi về tới nhà)', pos: 'Khác', level: 'N5', example: 'ただいま！今日もいい一日だったよ。', exampleMeaning: 'Mình về rồi đây! Hôm nay thật là một ngày tuyệt vời.' },
                    ],
                    choices: [
                        { ja: '「ただいま！」 — そして迎える人は「おかえりなさい！」', reading: '「ただいま！」— そして むかえる ひとは「おかえりなさい！」', vi: '「Tadaima!」(Tôi về rồi) — và người đón đáp lại 「Okaerinasai!」(Mừng bạn về nhà)', quality: 'best', replyJa: 'おかえりなさい！大阪・関西でのあなたの物語はこれからもずっと続いていくよ！乾杯！', replyVi: 'Mừng bạn về nhà! Câu chuyện Osaka – Kansai của bạn sẽ còn tiếp tục rực rỡ hơn nữa! Cạn ly nào!', tip: 'ただいま (Tôi đã về) — おかえりなさい (Mừng bạn về nhà): Cặp câu ấm áp nhất của văn hóa Nhật Bản!' },
                        { ja: '「さようなら！」', reading: '「さようなら！」', vi: 'Tạm biệt mãi mãi!', quality: 'miss', replyJa: 'それはお別れの言葉だよ！帰ってきたときは「ただいま」だよ！', replyVi: 'Đó là lời chia tay nhé! Khi về nhà phải nói 「ただいま」!', tip: 'Nhớ cặp: 行ってきます (tôi đi nhé) / 行ってらっしゃい (đi cẩn thận nhé) và ただいま / おかえり.' },
                        { ja: '「ごちそうさまでした！」', reading: '「ごちそうさまでした！」', vi: 'Cảm ơn vì bữa ăn!', quality: 'miss', replyJa: 'それは食べ終わったときだね！家に着いたら「ただいま」って言おう！', replyVi: 'Câu đó dùng sau bữa ăn nha! Về nhà phải nói 「ただいま」!', tip: 'Chỉ cần giữ đều thói quen ôn thẻ SRS QuizKi mỗi ngày, tiếng Nhật của bạn sẽ bật lên cực nhanh!' },
                    ],
                },
            ],
        },
        {
            id: 'matsuri_yukata_stall',
            type: 'dialogue',
            title: 'Vớt Cá Vàng (金魚すくい) & Văn hoá Yukata',
            jaTitle: '夏祭り・金魚すくいと浴衣',
            missionHint: 'Ghé góc phải dưới hoa anh đào trải nghiệm trò Vớt cá vàng lễ hội & mẹo mặc Yukata chuẩn Nhật!',
            pos: [3.2, 1.1, -1.2],
            standPos: [2.2, 0, -0.4],
            lookAt: [4.2, 1.4, -1.8],
            camPos: [0.8, 1.9, 1.0],
            npcName: 'Anh chủ gian hàng Lễ hội',
            npcJa: '金魚すくいのお兄さん',
            npcReading: 'きんぎょすくいの おにいさん',
            npcVoice: 'male',
            rewardYen: 550,
            rewardXp: 22,
            steps: [
                {
                    ja: 'いらっしゃい！大阪の天神祭へようこそ！夏祭りで着る「浴衣（ゆかた）」の正しい合わせ方、どっちの襟を上にするか知ってる？',
                    reading: 'いらっしゃい！おおさかの てんじんまつりへ ようこそ！なつまつりで きる「ゆかた」の ただしい あわせかた、どっちの えりを うえに するか しってる？',
                    vi: 'Chào mừng tới lễ hội Tenjin Matsuri Osaka! Bạn có biết khi mặc Yukata mùa hè, vạt áo bên nào phải chồng lên trên không?',
                    vocab: [
                        { front: '浴衣', hiragana: 'ゆかた', sinoVietnamese: 'DỤC Y', back: 'Áo Yukata truyền thống mặc dịp lễ hội mùa hè Nhật', pos: 'N', level: 'N4', example: '天神祭の花火大会に浴衣で行きました。', exampleMeaning: 'Tôi đã mặc Yukata đi xem pháo hoa lễ hội Tenjin.' },
                        { front: '金魚すくい', hiragana: 'きんぎょすくい', back: 'Trò chơi vớt cá vàng bằng vợt giấy ở lễ hội Nhật', pos: 'N', level: 'N3', example: '屋台で金魚すくいに挑戦して2匹すくえました！', exampleMeaning: 'Tôi thử trò vớt cá vàng ở gian hàng lễ hội và vớt được 2 con!' },
                    ],
                    choices: [
                        { ja: '左前（自分の左側を上）に合わせます！右を上にするのは絶対にNG！', reading: 'ひだりの えりを うえに あわせます！', vi: 'Đặt vạt TRÁI chồng lên trên (tạo hình chữ y)! Tuyệt đối không chồng vạt phải lên!', quality: 'best', replyJa: 'お見事！よく知ってるね！日本の着物は必ず左が上だよ！ほら、金魚すくいのポイを1本サービス！', replyVi: 'Xuất sắc! Hiểu văn hóa Nhật quá chuẩn! Kimono/Yukata luôn để vạt trái đè lên trên nhé! Tặng thêm 1 vợt vớt cá vàng luôn!', tip: 'Mẹo nhớ mãi không quên: Khi nhìn vào gương, cổ áo Yukata/Kimono tạo thành chữ **y** (vạt trái ở trên)!' },
                        { ja: 'どちらを上にしても同じです。', reading: 'どちらを うえにしても おなじです。', vi: 'Bên nào đè lên trên cũng giống nhau cả.', quality: 'miss', replyJa: 'それは絶対気をつけて！右を上にするのは亡くなった方だけの着方だから必ず左を上にしてね！', replyVi: 'Cẩn thận lắm nhé! Vạt phải đè lên trên ở Nhật chỉ dùng trong tang lễ — người sống luôn chồng vạt trái lên!', tip: 'Nhớ kỹ chi tiết này khi đi thuê Kimono chụp ảnh ở Kyoto/Osaka!' },
                        { ja: '後ろ前に着ます！', reading: 'うしろまえに きます！', vi: 'Mặc ngược lưng ra phía trước!', quality: 'miss', replyJa: 'あはは、それじゃ歩けないよ〜！左を上にして帯をキュッと結ぼうね！', replyVi: 'Haha thế thì sao đi được! Chồng vạt trái lên trên và thắt đai Obi gọn gàng nhé!', tip: '帯 (おび) = Đai thắt lưng áo Kimono/Yukata.' },
                    ],
                },
            ],
        },
        {
            id: 'matsuri_kyoto_dream',
            type: 'dialogue',
            title: 'Hội ngộ Nhóm bạn Hikari Kansai (大阪・京都の夢)',
            jaTitle: 'ヒカリ関西仲間・将来の夢',
            missionHint: 'Trò chuyện cùng nhóm bạn du học sinh Hikari dưới ánh đèn lồng chia sẻ ước mơ tại Kansai!',
            pos: [-2.6, 1.1, 4.6],
            standPos: [-1.4, 0, 4.2],
            lookAt: [-3.1, 1.4, 2.8],
            camPos: [0.2, 1.9, 5.2],
            npcName: 'Bạn đồng hương Hikari Kansai',
            npcJa: 'ヒカリの仲間・ラン',
            npcReading: 'ヒカリの なかま・ラン',
            npcVoice: 'female',
            rewardYen: 650,
            rewardXp: 24,
            steps: [
                {
                    ja: '関西国際空港に着いた日から、雨の朝の新聞配達もスタバでの勉強も全部頑張ったね！これからの目標は何？',
                    reading: 'かんさいこくさいくうこうに ついた ひから、あめの あさの しんぶんはいたつも スタバでの べんきょうも ぜんぶ がんばったね！これからの もくひょうは なに？',
                    vi: 'Từ ngày đáp xuống Sân bay Kansai, bao sáng mưa đi phát báo rồi tranh thủ ôn bài ở Starbucks, tụi mình cố gắng nhiều thật! Mục tiêu sắp tới của cậu là gì?',
                    vocab: [
                        { front: '目標', hiragana: 'もくひょう', sinoVietnamese: 'MỤC TIÊU', back: 'Mục tiêu phấn đấu', pos: 'N', level: 'N4', example: '今年の目標はJLPT N2に合格することです。', exampleMeaning: 'Mục tiêu năm nay của tôi là đỗ JLPT N2.' },
                        { front: '叶える', hiragana: 'かなえる', sinoVietnamese: 'DIỆP', back: 'Biến ước mơ thành hiện thực', pos: 'V2', level: 'N3', example: '日本で自分の夢を必ず叶えます！', exampleMeaning: 'Tôi nhất định sẽ biến ước mơ của mình tại Nhật thành hiện thực!' },
                    ],
                    choices: [
                        { ja: 'JLPT N2・N1に合格して、大阪とベトナムをつなぐ仕事で夢を叶えたいです！', reading: 'JLPTに ごうかくして、おおさかと ベトナムを つなぐ しごとで ゆめを かなえたいです！', vi: 'Đỗ JLPT N2/N1 và làm công việc kết nối Osaka – Việt Nam để hiện thực hóa ước mơ!', quality: 'best', replyJa: 'めっちゃカッコいい目標！毎日コツコツSRSを続ければ絶対に叶うよ！一緒に頑張ろうね！', replyVi: 'Mục tiêu quá ngầu luôn! Cứ kiên trì ôn SRS mỗi ngày là nhất định thành hiện thực! Cùng cố gắng nhé!', tip: 'コツコツ = Kiên trì từng chút một mỗi ngày (chìa khóa vàng của phương pháp lặp lại ngắt quãng SRS!).' },
                        { ja: 'まずは明日も寝坊せず午前2時に起きて完配します！', reading: 'まずは あしたも ねぼうせず ごぜん2じに おきて かんぱい します！', vi: 'Trước mắt ngày mai không ngủ quên, dậy lúc 2h sáng phát xong trọn tuyến báo đã!', quality: 'best', replyJa: 'あはは、リアルで最高！毎日の積み重ねが一番強いんだよ！ファイト！', replyVi: 'Haha quá thực tế và đỉnh cao! Sự kỷ luật mỗi ngày mới là sức mạnh lớn nhất! Cố lên!', tip: '積み重ね (つみかさね) = Sự tích lũy bền bỉ qua từng ngày.' },
                        { ja: '明日から全部さぼります！', reading: 'あしたから ぜんぶ さぼります！', vi: 'Từ mai nghỉ hết đi chơi thôi!', quality: 'miss', replyJa: 'なんでやねん！(笑) たまには京都や奈良で息抜きしつつ、コツコツ続けようね！', replyVi: 'Gì kỳ vậy trời! (cười) Thỉnh thoảng đi Kyoto/Nara xả hơi rồi lại bền bỉ học tiếp nhé!', tip: '息抜き (いきぬき) = Thư giãn, xả hơi lấy lại năng lượng.' },
                    ],
                },
            ],
        },
        {
            id: 'matsuri_srs_shrine',
            type: 'srs',
            title: 'Đền Thần Học Vấn SRS • Thử Thách Đỗ JLPT',
            jaTitle: '大阪天満宮 合格SRSチャレンジ',
            missionHint: 'Ôn tập bộ thẻ SRS QuizKi ngay dưới ánh pháo hoa Lễ hội Tenjin Osaka!',
            pos: [4.6, 1.1, 0.6],
            standPos: [3.6, 0, 0.6],
            lookAt: [5.2, 1.3, 0.6],
            camPos: [2.0, 1.85, 2.2],
        },
        {
            id: 'matsuri_to_home',
            type: 'travel',
            targetZone: 'apartment',
            title: 'Về mái nhà Osaka Tennoji (ただいま！)',
            jaTitle: '大阪マイホームへ帰る',
            missionHint: 'Đi qua cổng đền đỏ để trở về căn phòng Tennoji ấm áp!',
            pos: [2.8, 1.1, 5.0],
            standPos: [2.4, 0, 4.3],
            lookAt: [0, 2.5, 6.2],
            camPos: [1.2, 2.0, 2.6],
        },
    ],
};

/**
 * 6-Chapter Serialized Du Học Sinh Báo ASAHI — KANSAI OSAKA (朝日新聞奨学生・関西編) Storyline
 * Weaves all 11 Kansai/Osaka 3D Zones (4 missions each + 8 drivable mailboxes), Real QuizKi SRS, & 9 NPCs!
 */
export const STORY_CHAPTERS = [
    {
        id: 'ch1_narita',
        number: 1,
        badge: '✈️',
        title: 'Chương 1: Hạ Cánh Sân Bay Kansai (KIX) — Osaka',
        jaTitle: '第1章・関西国際空港到着（新聞奨学生）',
        zoneId: 'airport',
        recommendedTime: 'morning',
        quoteJa: 'ようこそ関西・大阪へ！朝日新聞奨学生としての新しい挑戦が始まります。',
        quoteVi: 'Chào mừng tới Kansai – Osaka! Hành trình Du học sinh Báo ASAHI chính thức bắt đầu.',
        quoteVoice: 'female',
        introStory: '07:20 sáng — Khoác lên mình đồng phục Hikari Academy, bạn hạ cánh xuống Sân bay Quốc tế Kansai (KIX — Osaka) theo diện Học bổng Du học sinh Báo ASAHI. Hãy qua quầy A4 nhận Thẻ cư trú 在留カード, lắp SIM 5G, qua Hải quan và mua vé tàu tốc hành JR Haruka + Thẻ ICOCA về khu Tennoji, Osaka!',
        outroStory: 'Tuyệt vời! Tấm Thẻ cư trú 在留カード và thẻ ICOCA đã nằm gọn trong ví. Chuyến tàu JR Haruka đang lướt qua cầu biển Kansai đưa bạn vào trung tâm Osaka!',
        rewardYen: 1800,
        rewardStars: 6,
        rewardXp: 35,
        objectives: [
            { id: 'airport_counter_a4', label: 'Làm thủ tục nhập cảnh KIX & nhận Thẻ cư trú A4', zoneId: 'airport' },
            { id: 'airport_sim_wifi', label: 'Đăng ký SIM 5G & ghi nhớ số khẩn cấp 110/119', zoneId: 'airport' },
            { id: 'airport_customs', label: 'Qua cửa kiểm tra Hải quan Sân bay Kansai', zoneId: 'airport' },
            { id: 'airport_icoca_haruka', label: 'Mua vé JR Haruka & tìm hiểu thẻ ICOCA về Osaka', zoneId: 'airport' },
        ],
    },
    {
        id: 'ch2_asagaya',
        number: 2,
        badge: '📰',
        title: 'Chương 2: Phòng Trọ Tennoji & Tiệm Báo ASAHI Osaka',
        jaTitle: '第2章・大阪天王寺と朝日新聞販売所',
        zoneId: 'asahi_shop',
        recommendedTime: 'morning',
        quoteJa: 'おはよう！午前2時15分、折り込みと雨袋入れを完璧に仕上げよう！',
        quoteVi: 'Chào buổi sáng 02:15! Cùng lồng tờ rơi, bọc túi nilong mưa & kiểm tra xe Super Cub nào!',
        quoteVoice: 'male',
        introStory: 'Sau khi ổn định phòng trọ khu Tennoji Osaka (bật điều hòa, phân loại rác, chào hàng xóm Suzuki), đồng hồ điểm 02:15 sáng! Bạn tới Tiệm Báo ASAHI Osaka (ASA) gặp Sở trưởng Saito nhận Thẻ nhân viên, thực hành Mini-Game lồng tờ rơi & bọc nilong mưa, tập thu tiền báo 集金 cùng Senpai Minh và kiểm tra an toàn xe Honda Super Cub!',
        outroStory: 'Đỉnh cao! Giỏ xe Honda Super Cub đã đầy ắp chồng báo Asahi bọc nilong kín nước, mũ bảo hiểm sẵn sàng. Thẻ Nhân viên Báo ASAHI Osaka đã lấp lánh trên ngực áo!',
        rewardYen: 2500,
        rewardStars: 8,
        rewardXp: 42,
        objectives: [
            { id: 'apt_remote', label: 'Bật điều hòa & chọn chế độ 冷房 trong phòng trọ Osaka', zoneId: 'apartment' },
            { id: 'apt_trash', label: 'Học phân loại rác PET & rác cồng kềnh chuẩn Nhật', zoneId: 'apartment' },
            { id: 'asahi_timecard', label: 'Chấm công vào ca (出勤 02:15) tại máy タイムカード', zoneId: 'asahi_shop' },
            { id: 'asahi_manager_saito', label: 'Điểm danh Sở trưởng Saito & nhận Thẻ Báo ASAHI', zoneId: 'asahi_shop' },
            { id: 'asahi_orikomi_table', label: 'Kiểm Tờ Bộ Số 7 đầu báo & chạy Máy Lồng Tờ Rơi → Bọc nilong', zoneId: 'asahi_shop' },
            { id: 'asahi_shukin_brief', label: 'Tập thu tiền báo cuối tháng 集金 cùng Senpai Minh', zoneId: 'asahi_shop' },
        ],
    },
    {
        id: 'ch3_shinjuku',
        number: 3,
        badge: '🛵',
        title: 'Chương 3: Lái Super Cub Phát Báo 03:00 Sáng Ở Osaka',
        jaTitle: '第3章・大阪午前3時の雨と配達エリア',
        zoneId: 'asahi_route',
        recommendedTime: 'night',
        quoteJa: '雨の日も風の日も、5時までに温かい朝刊を届けるのが誇りだ！',
        quoteVi: 'Dù mưa hay gió, giao tờ báo sáng khô ráo trước 5 giờ chính là niềm tự hào!',
        quoteVoice: 'male',
        introStory: '03:15 sáng — Mưa rơi rả rích khắp 3 khu phố Tennoji 1〜3丁目 Osaka! Hãy mở Sổ Thuận Lộ 順路帳 (phím J), lái chiếc Honda Super Cub giao trọn 12/12 điểm (7 đầu báo Nhật Asahi/Mainichi/Sankei/Nikkei/Sports/Nikkan/Kids) cùng 2 tòa Mansion có thang máy (nhập Auto-Lock 2408) và leo cầu thang bộ 3 tầng!',
        outroStory: '🎉 完配! Bạn đã hoàn tất trọn vẹn tuyến phát báo 12 điểm trên 3 khu phố Osaka & 2 tòa Mansion trước 05:00 sáng mà không giao nhầm tờ nào!',
        rewardYen: 3000,
        rewardStars: 10,
        rewardXp: 48,
        objectives: [
            { id: '__asahi_shift_complete__', label: 'Lái xe Super Cub giao đủ 12/12 điểm 順路帳 (3 khu Osaka & 2 tòa Mansion)', zoneId: 'asahi_route', isDeliveryShiftGoal: true },
            { id: 'route_house_yamada', label: 'Hỏi quy tắc giao báo nhẹ tay tại nhà cụ Yamada (1-2-1)', zoneId: 'asahi_route' },
            { id: 'route_sakura_apt', label: 'Kiểm tra 集合ポスト Sakura Haitsu (bỏ qua 201 止め)', zoneId: 'asahi_route' },
            { id: 'route_house_tanaka', label: 'Trò chuyện cùng cụ đi bộ sáng bên nhà cô Tanaka (猛犬注意)', zoneId: 'asahi_route' },
            { id: 'route_re_delivery', label: 'Xử lý đổi báo khô ráo chuẩn Kính ngữ cho chị Suzuki', zoneId: 'asahi_route' },
        ],
    },
    {
        id: 'ch4_shibuya_cafe',
        number: 4,
        badge: '☕',
        title: 'Chương 4: Starbucks Namba, Ga JR Osaka & Phố Đêm Dōtonbori',
        jaTitle: '第4章・スタバ難波・大阪駅・道頓堀',
        zoneId: 'cafe',
        recommendedTime: 'morning',
        quoteJa: '配達お疲れ様！難波のスタバで抹茶を飲んで、道頓堀へ遊びに行こう！',
        quoteVi: 'Vất vả ca phát báo rồi! Vào Starbucks Namba uống Matcha rồi dạo phố Dōtonbori thôi!',
        quoteVoice: 'female',
        introStory: 'Xong ca báo sáng trời hửng nắng! Bạn ghé Starbucks Namba gọi Matcha Frappuccino cỡ Tall, học tiếng Kansai cùng Kenta, ôn 1 ca thẻ SRS QuizKi, rồi nạp thẻ ICOCA ở Ga JR Osaka (tuyến Osaka Loop Line) và thưởng thức Takoyaki – Yakitori giữa đêm Dōtonbori rực rỡ!',
        outroStory: 'Vừa tự lập kiếm học bổng phát báo, vừa sành sỏi gọi Starbucks, nghe hiểu tiếng Kansai và vi vu Ga Osaka – Dōtonbori không hề lạc đường!',
        rewardYen: 3400,
        rewardStars: 10,
        rewardXp: 52,
        objectives: [
            { id: 'cafe_haruka_shift', label: 'Gọi Matcha cỡ Tall & tùy chỉnh 豆乳 tại Starbucks Namba', zoneId: 'cafe' },
            { id: 'cafe_kansai_chat', label: 'Giao lưu tiếng Kansai (おおきに・めっちゃ) cùng Kenta', zoneId: 'cafe' },
            { id: 'st_ticket_machine', label: 'Nạp thẻ ICOCA & tìm hiểu vé tháng tại Ga JR Osaka', zoneId: 'station' },
            { id: 'str_takoyaki_dotonbori', label: 'Gọi Takoyaki & Okonomiyaki chuẩn vị tại Dōtonbori', zoneId: 'street' },
            { id: '__srs_shift__', label: 'Hoàn thành ít nhất 1 ca Ôn tập thẻ SRS QuizKi trong game', zoneId: 'cafe', isSrsGoal: true },
        ],
    },
    {
        id: 'ch5_ward_clinic',
        number: 5,
        badge: '🏥',
        title: 'Chương 5: Ủy Ban Quận Tennoji, Yucho & Phòng Khám Osaka',
        jaTitle: '第5章・天王寺区役所と大阪クリニック',
        zoneId: 'clinic',
        recommendedTime: 'morning',
        quoteJa: '雨の配達のあとは風邪に気をつけて。お大事になさってくださいね。',
        quoteVi: 'Sau những sáng phát báo trời mưa nhớ giữ ấm nhé. Chúc bạn mau khỏe!',
        quoteVoice: 'female',
        introStory: 'Tới hạn 14 ngày phải đăng ký địa chỉ Osaka lên Thẻ cư trú và mở tài khoản bưu điện Yucho nhận lương Báo ASAHI, lại vừa cảm nhẹ sau những sáng mưa! Hãy tới Ủy ban Quận Tennoji nộp 転入届 lấy Bảo hiểm Y tế giảm 70%, học mở thẻ Yucho/My Number rồi khám Bác sĩ Aoi & lấy thuốc chuẩn Nhật.',
        outroStory: 'Địa chỉ 大阪市天王寺区 đã được in trang trọng lên mặt sau Thẻ cư trú, tài khoản Yucho nhận lương đã sẵn sàng và bạn đã khỏe khoắn 100%!',
        rewardYen: 3600,
        rewardStars: 10,
        rewardXp: 54,
        objectives: [
            { id: 'clinic_ward_office', label: 'Nộp 転入届 Quận Tennoji & nhận Thẻ Bảo hiểm Y tế', zoneId: 'clinic' },
            { id: 'clinic_mynumber_bank', label: 'Học mở tài khoản ゆうちょ銀行 nhận lương & My Number', zoneId: 'clinic' },
            { id: 'clinic_doctor_aoi', label: 'Mô tả triệu chứng cảm sốt cùng Bác sĩ Aoi', zoneId: 'clinic' },
            { id: 'clinic_pharmacy', label: 'Nghe dặn uống thuốc 食後 & làm sổ thuốc お薬手帳', zoneId: 'clinic' },
        ],
    },
    {
        id: 'ch6_finale',
        number: 6,
        badge: '🎆',
        title: 'Chương 6 (Kết): Văn Phòng Umeda & Pháo Hoa Tenjin Matsuri',
        jaTitle: '最終章・梅田オフィスと大阪天満宮・天神祭',
        zoneId: 'office',
        recommendedTime: 'night',
        quoteJa: '新聞奨学生から大阪・梅田の社会人へ！努力は裏切らない！',
        quoteVi: 'Từ Du học sinh Báo ASAHI tới nhân viên chính thức Umeda Osaka! Nỗ lực luôn được đền đáp!',
        quoteVoice: 'female',
        introStory: 'Thành quả của những ngày 2 giờ sáng phát báo và miệt mài ôn thẻ SRS đã tới! Ban ngày, bạn khoác vest bước vào Văn phòng Umeda thực hành báo cáo Hō-Ren-Sō, trực điện thoại 電話対応 và trao Danh thiếp 名刺. Đêm xuống, hãy tới Đền Học Vấn Osaka Tenmangu rút quẻ Đại Cát, chơi vớt cá vàng & ngắm pháo hoa Lễ hội Tenjin Matsuri cùng nhóm bạn Hikari Kansai!',
        outroStory: '🎉 CHÚC MỪNG HOÀN THÀNH CỐT TRUYỆN DU HỌC SINH BÁO ASAHI — KANSAI OSAKA! Từ ngày đặt chân xuống Sân bay Kansai, những sáng mưa 02:15 ở Tiệm Báo ASAHI tới đêm pháo hoa Tenjin Matsuri rực rỡ, bạn đã làm chủ trọn vẹn tiếng Nhật đời thực tại Nhật Bản!',
        rewardYen: 5500,
        rewardStars: 15,
        rewardXp: 85,
        objectives: [
            { id: 'office_senpai_horenso', label: 'Thực hành báo cáo 報連相 cùng Yamada-senpai tại Umeda', zoneId: 'office' },
            { id: 'office_meishi_exchange', label: 'Trao Danh thiếp 名刺交換 với Trưởng phòng Tanaka', zoneId: 'office' },
            { id: 'office_phone_keigo', label: 'Trực điện thoại công ty 電話対応 chuẩn Kính ngữ N3', zoneId: 'office' },
            { id: 'matsuri_shrine_omikuji', label: 'Cầu đỗ JLPT & rút quẻ Đại Cát tại Đền Osaka Tenmangu', zoneId: 'matsuri' },
            { id: 'matsuri_yukata_stall', label: 'Chơi vớt cá vàng 金魚すくい & học mặc Yukata chuẩn Nhật', zoneId: 'matsuri' },
            { id: 'matsuri_kyoto_dream', label: 'Hội ngộ nhóm bạn Hikari Kansai dưới pháo hoa Tenjin', zoneId: 'matsuri' },
        ],
    },
];

export const STORY_NPCS_BONDS = [
    { id: 'saito', name: 'Sở trưởng Saito', ja: '斎藤所長', role: 'Tiệm Báo ASAHI Osaka', avatar: '📰', hotspots: ['asahi_manager_saito', 'asahi_orikomi_table', 'asahi_shukin_brief', 'asahi_bike_check'] },
    { id: 'haruka', name: 'Haruka-chan', ja: 'はるかバリスタ', role: 'Barista Starbucks Namba', avatar: '☕', hotspots: ['cafe_haruka_shift', 'cafe_customer_order', 'cafe_mobile_order', 'cafe_kansai_chat'] },
    { id: 'suzuki', name: 'Suzuki-san', ja: '鈴木さん', role: 'Hàng xóm & Khách Báo Osaka', avatar: '👩', hotspots: ['apt_neighbor', 'apt_trash', 'route_re_delivery'] },
    { id: 'sato', name: 'Sato-kun', ja: '佐藤くん', role: 'Konbini 24h Namba', avatar: '🧑‍💼', hotspots: ['kb_register', 'kb_bento_shelf', 'kb_coffee_atm', 'kb_hot_snack'] },
    { id: 'takahashi', name: 'Takahashi-san', ja: '高橋駅員', role: 'Nhân viên Ga JR Osaka', avatar: '👮‍♂️', hotspots: ['st_staff', 'st_ticket_machine', 'st_coin_locker', 'st_lost_found'] },
    { id: 'kenji', name: 'Master Kenji', ja: '健二マスター', role: 'Phố đêm Dōtonbori', avatar: '👨‍🍳', hotspots: ['str_izakaya', 'str_ramen_stall', 'str_takoyaki_dotonbori'] },
    { id: 'aoi', name: 'Bác sĩ Aoi', ja: '葵先生', role: 'Phòng khám Osaka', avatar: '👩‍⚕️', hotspots: ['clinic_doctor_aoi', 'clinic_pharmacy', 'clinic_mynumber_bank'] },
    { id: 'yamada', name: 'Yamada-senpai', ja: '山田先輩', role: 'Văn phòng Umeda Osaka', avatar: '👨‍💻', hotspots: ['office_senpai_horenso', 'office_meishi_exchange', 'office_leave_request', 'office_phone_keigo'] },
    { id: 'yuna', name: 'Yuna-san', ja: 'ゆなさん', role: 'Lễ hội Tenjin Matsuri Osaka', avatar: '👘', hotspots: ['matsuri_takoyaki_yuna', 'matsuri_shrine_omikuji', 'matsuri_yukata_stall', 'matsuri_kyoto_dream'] },
];

export const computeStoryProgress = (gameState = {}) => {
    const completed = gameState.completedHotspots || {};
    const srsReviewed = gameState.srsShiftStats?.totalReviewed || 0;
    const deliveryShiftDone = Boolean(gameState.asahiShiftCompleted);
    const claimed = gameState.claimedChapters || {};

    const chaptersWithState = STORY_CHAPTERS.map((ch) => {
        const objs = ch.objectives.map((o) => ({
            ...o,
            done: o.isSrsGoal
                ? srsReviewed > 0
                : o.isDeliveryShiftGoal
                    ? deliveryShiftDone
                    : Boolean(completed[o.id]),
        }));
        const doneCount = objs.filter((o) => o.done).length;
        const isComplete = doneCount >= objs.length;
        return {
            ...ch,
            objectives: objs,
            doneCount,
            totalCount: objs.length,
            isComplete,
            isClaimed: Boolean(claimed[ch.id]),
        };
    });

    const currentChapter = chaptersWithState.find((c) => !c.isComplete) || chaptersWithState[chaptersWithState.length - 1];
    const nextObjective = currentChapter.objectives.find((o) => !o.done) || null;
    const totalObjs = chaptersWithState.reduce((acc, c) => acc + c.totalCount, 0);
    const doneObjs = chaptersWithState.reduce((acc, c) => acc + c.doneCount, 0);
    const overallPercent = totalObjs > 0 ? Math.round((doneObjs / totalObjs) * 100) : 0;

    const characterBonds = STORY_NPCS_BONDS.map((npc) => {
        const hits = npc.hotspots.filter((h) => Boolean(completed[h])).length;
        const level = hits === 0 ? 0 : hits >= npc.hotspots.length ? 3 : hits === 1 ? 1 : 2;
        return { ...npc, hits, maxHits: npc.hotspots.length, level };
    });

    const claimableChapter = chaptersWithState.find((c) => c.isComplete && !c.isClaimed) || null;

    return {
        chaptersWithState,
        currentChapter,
        nextObjective,
        claimableChapter,
        overallPercent,
        doneObjs,
        totalObjs,
        characterBonds,
    };
};
