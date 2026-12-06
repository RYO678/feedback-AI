document.addEventListener("DOMContentLoaded", () => {
    const feedbackInput = document.getElementById("feedbackInput");
    const charCounter = document.getElementById("charCounter");
    const wordCounter = document.getElementById("wordCounter");
    const analyzeBtn = document.getElementById("analyzeBtn");
    const clearBtn = document.getElementById("clearBtn");
    const pasteBtn = document.getElementById("pasteBtn");
    const errorBanner = document.getElementById("errorBanner");
    const errorText = document.getElementById("errorText");
    const loadingSection = document.getElementById("loadingSection");
    const resultsSection = document.getElementById("resultsSection");
    const themeToggle = document.getElementById("themeToggle");
    const toast = document.getElementById("toast");

    // Dashboard elements
    const analysisTimestamp = document.getElementById("analysisTimestamp");
    const sentimentBadge = document.getElementById("sentimentBadge");
    const sentimentRawCode = document.getElementById("sentimentRawCode");
    const sentimentExplanation = document.getElementById("sentimentExplanation");
    const positiveCount = document.getElementById("positiveCount");
    const negativeCount = document.getElementById("negativeCount");
    const issuesCount = document.getElementById("issuesCount");
    const positiveList = document.getElementById("positiveList");
    const negativeList = document.getElementById("negativeList");
    const issuesList = document.getElementById("issuesList");
    const recommendationsList = document.getElementById("recommendationsList");

    // Export & History elements
    const copyReportBtn = document.getElementById("copyReportBtn");
    const downloadJsonBtn = document.getElementById("downloadJsonBtn");
    const historyContainer = document.getElementById("historyContainer");
    const clearHistoryBtn = document.getElementById("clearHistoryBtn");

    // Stepper elements
    const stepPills = [
        document.getElementById("step1"),
        document.getElementById("step2"),
        document.getElementById("step3")
    ];

    const HISTORY_KEY = "feedbackai_session_history_v2";
    const THEME_KEY = "feedbackai_theme";

    let currentReport = null;
    let currentFeedback = "";
    let stepTimer = null;

    const SENTIMENT_MAP = {
        Positive: { label: "Tích cực", className: "badge-positive", icon: "●" },
        Negative: { label: "Tiêu cực", className: "badge-negative", icon: "●" },
        Neutral:  { label: "Trung tính", className: "badge-neutral", icon: "●" },
        Mixed:    { label: "Hỗn hợp", className: "badge-mixed", icon: "●" }
    };

    const EXAMPLES = {
        "mixed-vn":
            "Cà phê và bánh ngọt ở quán rất ngon, nhân viên phục vụ niềm nở và không gian trang trí đẹp. Tuy nhiên Wi-Fi quá chập chờn không làm việc được, cuối tuần đợi gần 25 phút mới có ly latte khiến mình khá mệt mỏi.",
        "negative-vn":
            "Mình đặt hàng từ tuần trước nhưng shop giao trễ tận 4 ngày. Hộp bên ngoài bị móp méo, sản phẩm bên trong bị trầy xước khá rõ. Nhắn tin cho bộ phận chăm sóc khách hàng trên fanpage từ sáng đến tối vẫn không ai phản hồi.",
        "positive-vn":
            "Áo vải mặc rất mát, đường may tỉ mỉ và đóng gói cực kỳ cẩn thận. Shop tư vấn chọn size rất nhiệt tình, giao hàng chỉ mất 1 ngày. Chắc chắn mình sẽ tiếp tục ủng hộ shop lâu dài!",
        "multi-vn":
            "Quán ăn đồ ngon, giá hợp lý nhưng có quá nhiều điểm trừ: bãi giữ xe chật và nhân viên bảo vệ khá khó tính, gọi món chờ gần 40 phút mới lên, đến lúc thanh toán thì máy POS bị lỗi không quẹt thẻ được và không có nhân viên hỗ trợ kịp thời.",
        "neutral-vn":
            "Mình đã nhận được đơn hàng vào chiều thứ Ba. Sản phẩm đúng màu sắc và thông số như mô tả trên website, đóng gói bình thường.",
        "mixed-en":
            "The coffee and pastries at your shop are delicious and the staff are always smiling. However, the Wi-Fi barely works, and waiting 25 minutes for a latte on Sunday morning was really frustrating."
    };

    // --- Theme Initialization ---
    const savedTheme = localStorage.getItem(THEME_KEY) || "dark";
    document.documentElement.setAttribute("data-theme", savedTheme);

    themeToggle.addEventListener("click", () => {
        const current = document.documentElement.getAttribute("data-theme");
        const next = current === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", next);
        localStorage.setItem(THEME_KEY, next);
    });

    // --- Counters ---
    const updateCounters = () => {
        const text = feedbackInput.value;
        charCounter.textContent = `${text.length} / 5000`;
        const words = text.trim() ? text.trim().split(/\s+/).length : 0;
        wordCounter.textContent = `${words} từ`;
    };

    feedbackInput.addEventListener("input", () => {
        updateCounters();
        hideError();
    });

    // Ctrl + Enter shortcut
    feedbackInput.addEventListener("keydown", (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
            e.preventDefault();
            analyzeBtn.click();
        }
    });

    // Paste from clipboard
    pasteBtn.addEventListener("click", async () => {
        try {
            const text = await navigator.clipboard.readText();
            if (!text) {
                showToast("Bộ nhớ tạm hiện đang trống.");
                return;
            }
            feedbackInput.value = text.slice(0, 5000);
            updateCounters();
            hideError();
            feedbackInput.focus();
            showToast("Đã dán nội dung từ bộ nhớ tạm.");
        } catch {
            showToast("Trình duyệt không cho phép đọc bộ nhớ tạm. Hãy nhấn Ctrl+V.");
        }
    });

    // Sample buttons
    document.querySelectorAll(".sample-chip").forEach((chip) => {
        chip.addEventListener("click", () => {
            const key = chip.getAttribute("data-example");
            if (EXAMPLES[key]) {
                feedbackInput.value = EXAMPLES[key];
                updateCounters();
                hideError();
                feedbackInput.focus();
            }
        });
    });

    // Clear button
    clearBtn.addEventListener("click", () => {
        feedbackInput.value = "";
        updateCounters();
        hideError();
        resultsSection.classList.add("hidden");
        feedbackInput.focus();
    });

    // --- Analyze Feedback ---
    analyzeBtn.addEventListener("click", async () => {
        const feedback = feedbackInput.value.trim();

        if (!feedback) {
            showError("Vui lòng nhập phản hồi của khách hàng trước khi nhấn Phân tích.");
            feedbackInput.focus();
            return;
        }

        hideError();
        setLoadingState(true);

        try {
            const response = await fetch("/api/analyze", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ feedback })
            });

            const payload = await response.json();

            if (!response.ok || !payload.success) {
                throw new Error(payload.error || "Không thể phân tích phản hồi vào lúc này.");
            }

            currentFeedback = feedback;
            currentReport = payload.data;

            const timestamp = formatTimestamp(new Date());
            renderResults(payload.data, timestamp);
            saveToHistory({ feedback, data: payload.data, timestamp });
            renderHistory();
            showToast("Phân tích hoàn tất!");
        } catch (error) {
            showError(error.message || "Lỗi kết nối máy chủ. Hãy đảm bảo Flask (app.py) đang chạy.");
        } finally {
            setLoadingState(false);
        }
    });

    // --- Loading Stepper Animation ---
    function setLoadingState(isLoading) {
        analyzeBtn.disabled = isLoading;
        clearBtn.disabled = isLoading;

        if (isLoading) {
            loadingSection.classList.remove("hidden");
            resultsSection.classList.add("hidden");
            let idx = 0;
            stepPills.forEach((p, i) => p.classList.toggle("active", i === 0));
            stepTimer = setInterval(() => {
                idx = Math.min(idx + 1, stepPills.length - 1);
                stepPills.forEach((p, i) => p.classList.toggle("active", i <= idx));
            }, 900);
        } else {
            loadingSection.classList.add("hidden");
            if (stepTimer) {
                clearInterval(stepTimer);
                stepTimer = null;
            }
        }
    }

    function showError(message) {
        errorText.textContent = message;
        errorBanner.classList.remove("hidden");
    }

    function hideError() {
        errorText.textContent = "";
        errorBanner.classList.add("hidden");
    }

    function showToast(message) {
        toast.textContent = message;
        toast.classList.remove("hidden");
        clearTimeout(toast._timer);
        toast._timer = setTimeout(() => toast.classList.add("hidden"), 2800);
    }

    function renderList(element, items, emptyMessage) {
        element.innerHTML = "";
        if (!Array.isArray(items) || items.length === 0) {
            const li = document.createElement("li");
            li.className = "empty-state";
            li.textContent = emptyMessage;
            element.appendChild(li);
            return;
        }

        items.forEach((item) => {
            const li = document.createElement("li");
            li.textContent = item;
            element.appendChild(li);
        });
    }

    function renderResults(data, timestampText) {
        const rawSentiment = data.sentiment || "Neutral";
        const meta = SENTIMENT_MAP[rawSentiment] || SENTIMENT_MAP.Neutral;

        analysisTimestamp.textContent = `Hoàn tất lúc ${timestampText}`;
        sentimentBadge.textContent = `${meta.icon} ${meta.label}`;
        sentimentBadge.className = `sentiment-badge ${meta.className}`;
        sentimentRawCode.textContent = `Phân loại hệ thống: ${rawSentiment}`;

        sentimentExplanation.textContent =
            data.sentiment_explanation || "Không có lời giải thích chi tiết.";

        const pos = Array.isArray(data.positive_aspects) ? data.positive_aspects : [];
        const neg = Array.isArray(data.negative_aspects) ? data.negative_aspects : [];
        const iss = Array.isArray(data.main_issues) ? data.main_issues : [];
        const rec = Array.isArray(data.recommendations) ? data.recommendations : [];

        positiveCount.textContent = pos.length;
        negativeCount.textContent = neg.length;
        issuesCount.textContent = iss.length;

        renderList(positiveList, pos, "Không phát hiện điểm tích cực cụ thể trong phản hồi này.");
        renderList(negativeList, neg, "Không phát hiện điểm tiêu cực nào.");
        renderList(issuesList, iss, "Không phát hiện vấn đề hoặc phàn nàn cốt lõi nào.");
        renderList(recommendationsList, rec, "Chưa có đề xuất hành động cụ thể.");

        resultsSection.classList.remove("hidden");
        resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    // --- Export Report & JSON ---
    copyReportBtn.addEventListener("click", async () => {
        if (!currentReport) return;
        const meta = SENTIMENT_MAP[currentReport.sentiment] || SENTIMENT_MAP.Neutral;
        const reportText = [
            "=== BÁO CÁO PHÂN TÍCH FEEDBACKAI ===",
            `Cảm xúc tổng thể: ${meta.label} (${currentReport.sentiment})`,
            `Giải thích: ${currentReport.sentiment_explanation}`,
            "",
            "1. Điểm tích cực:",
            ...(currentReport.positive_aspects.length ? currentReport.positive_aspects.map(i => ` - ${i}`) : [" - Không có"]),
            "",
            "2. Điểm hạn chế:",
            ...(currentReport.negative_aspects.length ? currentReport.negative_aspects.map(i => ` - ${i}`) : [" - Không có"]),
            "",
            "3. Vấn đề cốt lõi:",
            ...(currentReport.main_issues.length ? currentReport.main_issues.map(i => ` - ${i}`) : [" - Không có"]),
            "",
            "4. Đề xuất hành động:",
            ...(currentReport.recommendations.length ? currentReport.recommendations.map((i, idx) => ` ${idx + 1}. ${i}`) : [" - Không có"])
        ].join("\n");

        try {
            await navigator.clipboard.writeText(reportText);
            showToast("Đã sao chép báo cáo vào bộ nhớ tạm!");
        } catch {
            showToast("Không thể sao chép tự động trên trình duyệt này.");
        }
    });

    downloadJsonBtn.addEventListener("click", () => {
        if (!currentReport) return;
        const exportObj = {
            feedback: currentFeedback,
            analysis: currentReport,
            exported_at: new Date().toISOString()
        };
        const blob = new Blob([JSON.stringify(exportObj, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `feedbackai-report-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast("Đã tải xuống tệp JSON!");
    });

    // --- Session History (LocalStorage) ---
    function loadHistory() {
        try {
            return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
        } catch {
            return [];
        }
    }

    function saveToHistory(entry) {
        const list = loadHistory();
        list.unshift(entry);
        localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 9)));
    }

    function renderHistory() {
        const list = loadHistory();
        historyContainer.innerHTML = "";

        if (list.length === 0) {
            clearHistoryBtn.classList.add("hidden");
            historyContainer.innerHTML = `
                <div class="history-empty glass-panel">
                    Chưa có lịch sử phân tích nào. Hãy nhập phản hồi phía trên và nhấn <strong>Phân tích bằng AI</strong> để bắt đầu.
                </div>
            `;
            return;
        }

        clearHistoryBtn.classList.remove("hidden");
        list.forEach((item) => {
            const meta = SENTIMENT_MAP[item.data.sentiment] || SENTIMENT_MAP.Neutral;
            const card = document.createElement("div");
            card.className = "history-item glass-panel";

            const top = document.createElement("div");
            top.className = "history-item-top";

            const badge = document.createElement("span");
            badge.className = `sentiment-badge ${meta.className}`;
            badge.style.fontSize = "0.75rem";
            badge.style.padding = "4px 10px";
            badge.textContent = `${meta.icon} ${meta.label}`;

            const time = document.createElement("span");
            time.className = "history-time";
            time.textContent = item.timestamp;

            const snippet = document.createElement("p");
            snippet.className = "history-snippet";
            snippet.textContent = item.feedback;

            top.appendChild(badge);
            top.appendChild(time);
            card.appendChild(top);
            card.appendChild(snippet);

            card.addEventListener("click", () => {
                feedbackInput.value = item.feedback;
                updateCounters();
                currentFeedback = item.feedback;
                currentReport = item.data;
                renderResults(item.data, item.timestamp);
            });

            historyContainer.appendChild(card);
        });
    }

    clearHistoryBtn.addEventListener("click", () => {
        localStorage.removeItem(HISTORY_KEY);
        renderHistory();
        showToast("Đã xóa lịch sử phân tích trên trình duyệt.");
    });

    function formatTimestamp(date) {
        return date.toLocaleString("vi-VN", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            day: "2-digit",
            month: "2-digit",
            year: "numeric"
        });
    }

    // Initialize UI
    updateCounters();
    renderHistory();
});
