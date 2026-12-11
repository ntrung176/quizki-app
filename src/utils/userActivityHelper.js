/**
 * Utility functions for user activity tracking, last active timestamp extraction,
 * online presence detection, and human-readable time formatting.
 */

/**
 * Trích xuất timestamp (ms) hoạt động gần nhất của người dùng từ đối tượng hoặc giá trị timestamp
 * Hỗ trợ đa dạng trường: lastActive, lastActiveAt, userLastActive, updatedAt, lastUpdated, lastLoginAt, createdAt
 * Hỗ trợ các kiểu dữ liệu: Firestore Timestamp (toMillis/toDate/seconds), number, ISO string, Date
 */
export const extractUserLastActive = (userOrObj) => {
    if (!userOrObj) return 0;
    
    // Nếu truyền vào trực tiếp là number (timestamp ms hoặc unix seconds)
    if (typeof userOrObj === 'number') {
        if (userOrObj <= 0) return 0;
        return userOrObj < 10000000000 ? userOrObj * 1000 : userOrObj;
    }
    
    // Nếu truyền vào trực tiếp là Firestore Timestamp object
    if (typeof userOrObj?.toMillis === 'function') {
        try { return userOrObj.toMillis(); } catch { return 0; }
    }
    if (typeof userOrObj?.toDate === 'function') {
        try { return userOrObj.toDate().getTime(); } catch { return 0; }
    }
    if (typeof userOrObj?.seconds === 'number') {
        return userOrObj.seconds * 1000;
    }
    
    // Nếu truyền vào trực tiếp là Date object
    if (userOrObj instanceof Date) {
        const time = userOrObj.getTime();
        return isNaN(time) ? 0 : time;
    }
    
    // Nếu truyền vào trực tiếp là ISO Date string hoặc timestamp string
    if (typeof userOrObj === 'string') {
        if (/^\d+$/.test(userOrObj)) {
            const num = Number(userOrObj);
            return num < 10000000000 ? num * 1000 : num;
        }
        const parsed = new Date(userOrObj).getTime();
        return isNaN(parsed) ? 0 : parsed;
    }

    // Nếu truyền vào là User object hoặc Thread object có nhiều trường timestamp
    // Ưu tiên tuyệt đối các trường phản ánh hoạt động THỰC của người dùng (tránh trường updatedAt do Admin chỉnh sửa hồ sơ)
    const primaryUserCandidates = [
        userOrObj.lastActive,
        userOrObj.lastActiveAt,
        userOrObj.userLastActive,
        userOrObj.lastStudyAt,
        userOrObj.lastLoginAt,
        userOrObj.lastSeen,
        userOrObj.lastActivity,
        userOrObj.lastStudy,
        userOrObj.lastMessage?.createdAt,
    ];

    let maxTime = 0;
    for (const val of primaryUserCandidates) {
        if (!val) continue;
        const time = extractUserLastActive(val);
        if (time > maxTime) {
            maxTime = time;
        }
    }

    // Chỉ dùng fallback timestamp phụ khi hoàn toàn chưa có timestamp hoạt động thực nào
    if (maxTime === 0) {
        const fallbackCandidates = [
            userOrObj.lastUpdated,
            userOrObj.updatedAt,
            userOrObj.lastSyncedAt,
            userOrObj.createdAt,
        ];
        for (const val of fallbackCandidates) {
            if (!val) continue;
            const time = extractUserLastActive(val);
            if (time > maxTime) {
                maxTime = time;
            }
        }
    }

    return maxTime;
};

/**
 * Kiểm tra xem người dùng có đang online/trực tuyến không (mặc định trong vòng 3 phút)
 */
export const isUserOnline = (userOrTimestamp, thresholdMs = 3 * 60 * 1000) => {
    const lastActiveTime = extractUserLastActive(userOrTimestamp);
    if (!lastActiveTime) return false;
    const diff = Date.now() - lastActiveTime;
    return diff >= -60000 && diff < thresholdMs;
};

/**
 * Định dạng thời gian hoạt động cuối cùng của người dùng theo tiếng Việt
 * Ví dụ: "Vừa hoạt động", "5 phút trước", "2 giờ trước", "Hôm qua", "3 ngày trước"
 */
export const formatLastActive = (userOrTimestamp, fallbackText = 'Không rõ') => {
    const lastActiveTime = extractUserLastActive(userOrTimestamp);
    if (!lastActiveTime) return fallbackText;
    
    const diffMs = Date.now() - lastActiveTime;
    if (diffMs < 0) return 'Vừa hoạt động';
    
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'Vừa hoạt động';
    if (diffMins < 60) return `${diffMins} phút trước`;
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} giờ trước`;
    
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return 'Hôm qua';
    return `${diffDays} ngày trước`;
};

/**
 * Trích xuất timestamp (ms) hoạt động mới nhất của học viên trong hộp chat hỗ trợ,
 * kết hợp đồng bộ giữa hồ sơ công khai (userStats - cùng nguồn với Danh sách người dùng)
 * và bản ghi hội thoại (chỉ tính thời gian tin nhắn khi do chính học viên gửi, không tính tin nhắn do Admin trả lời).
 */
export const resolveSupportThreadUserActivity = (thread, userStatsDoc = null) => {
    const userStatsTime = userStatsDoc ? extractUserLastActive(userStatsDoc) : 0;

    let threadUserTime = 0;
    if (thread) {
        const directUserActive = extractUserLastActive(thread.userLastActive);
        threadUserTime = Math.max(threadUserTime, directUserActive);

        const isLastMsgFromAdmin = Boolean(thread.isAdminReply || thread.lastMessage?.isAdmin);
        if (!isLastMsgFromAdmin) {
            const msgTime = Math.max(
                extractUserLastActive(thread.updatedAt),
                extractUserLastActive(thread.lastMessage?.createdAt),
                extractUserLastActive(thread.createdAt)
            );
            threadUserTime = Math.max(threadUserTime, msgTime);
        }
    }

    return Math.max(userStatsTime, threadUserTime);
};

/**
 * Định dạng nhãn trạng thái hoạt động dùng trong tiêu đề hộp chat hỗ trợ
 * Ví dụ: "Vừa hoạt động", "Hoạt động 12 giờ trước", "Hoạt động hôm qua", "Hoạt động 3 ngày trước"
 */
export const formatChatLastActive = (userOrTimestamp, fallbackText = 'Ngoại tuyến') => {
    const lastActiveTime = extractUserLastActive(userOrTimestamp);
    if (!lastActiveTime) return fallbackText;

    const diffMs = Date.now() - lastActiveTime;
    if (diffMs < 60000) return 'Vừa hoạt động';

    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 60) return `Hoạt động ${diffMins} phút trước`;

    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `Hoạt động ${diffHours} giờ trước`;

    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return 'Hoạt động hôm qua';
    return `Hoạt động ${diffDays} ngày trước`;
};
