/**
 * Modern AI Conversational Guidance Assistant Component
 * Fully bilingual AR/EN with RTL-aware layout, child context bar,
 * interactive prompt starters, consultation history drawer, and copy feedback.
 */
import { api } from '../api.js?v=20261211_v10';
import { i18n, t } from '../i18n.js?v=20261211_v10';
import { escapeHtml, showToast } from '../ui.js?v=20261211_v10';

function tr(key, arFallback, enFallback) {
  const val = t(key);
  if (val && val !== key) return val;
  return i18n.getLang() === 'ar' ? arFallback : enFallback;
}

export function renderAIAssistantComponent(container, { selectedChildId = null } = {}) {
  const isAr = i18n.getLang() === 'ar';

  const styles = `
    <style>
      .ai-chat-shell {
        display: flex;
        flex-direction: column;
        height: calc(100vh - 150px);
        min-height: 580px;
        max-width: 1120px;
        margin: 0 auto;
        background: var(--surface);
        border-radius: var(--radius-xl);
        box-shadow: var(--shadow-md);
        border: 1px solid var(--border);
        overflow: hidden;
        position: relative;
      }
      .ai-chat-header {
        background: linear-gradient(135deg, var(--primary-soft) 0%, var(--secondary-soft) 100%);
        border-bottom: 1px solid var(--border);
        padding: 0.95rem 1.35rem;
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 0.75rem;
      }
      .ai-header-brand {
        display: flex;
        align-items: center;
        gap: 0.85rem;
      }
      .ai-avatar-icon {
        width: 44px;
        height: 44px;
        border-radius: var(--radius-md);
        background: linear-gradient(135deg, var(--primary) 0%, var(--primary-hover) 100%);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1.4rem;
        color: #fff;
        flex-shrink: 0;
      }
      .ai-header-title {
        font-size: 1.18rem;
        font-weight: 800;
        color: var(--text-heading);
        margin: 0 0 2px 0;
      }
      .ai-header-subtitle {
        font-size: 0.84rem;
        color: var(--text-muted);
        margin: 0;
      }
      .ai-header-pills {
        display: flex;
        align-items: center;
        gap: 0.55rem;
        flex-wrap: wrap;
      }
      .ai-context-strip {
        background: var(--surface-muted);
        border-bottom: 1px solid var(--border);
        padding: 0.65rem 1.35rem;
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 0.65rem;
        font-size: 0.84rem;
      }
      .ai-context-selector-group {
        display: flex;
        align-items: center;
        gap: 0.55rem;
        flex-wrap: wrap;
      }
      .ai-disclaimer-strip {
        background: var(--warning-soft);
        border-bottom: 1px solid var(--border);
        padding: 0.55rem 1.35rem;
        font-size: 0.8rem;
        color: var(--text-body);
        display: flex;
        align-items: center;
        gap: 0.5rem;
      }
      .ai-messages-canvas {
        flex: 1;
        overflow-y: auto;
        padding: 1.25rem 1.35rem;
        display: flex;
        flex-direction: column;
        gap: 1rem;
        background: var(--bg);
      }
      .ai-welcome-card {
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: var(--radius-lg);
        padding: 1.75rem 1.35rem;
        max-width: 780px;
        margin: auto;
        text-align: center;
        box-shadow: var(--shadow-sm);
      }
      .ai-welcome-avatar {
        width: 56px;
        height: 56px;
        margin: 0 auto 0.85rem auto;
        border-radius: 16px;
        background: var(--primary-soft);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1.75rem;
      }
      .starter-cards-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
        gap: 0.75rem;
        margin-top: 1.25rem;
        text-align: start;
      }
      .starter-card-btn {
        display: flex;
        align-items: flex-start;
        gap: 0.75rem;
        padding: 0.85rem 1rem;
        border-radius: var(--radius-md);
        border: 1px solid var(--border);
        background: var(--surface-muted);
        cursor: pointer;
        text-align: start;
        font: inherit;
        transition: border-color 0.15s ease, background 0.15s ease;
      }
      .starter-card-btn:hover {
        border-color: var(--primary);
        background: var(--primary-soft);
      }
      .starter-icon { font-size: 1.35rem; line-height: 1; }
      .starter-title { font-weight: 700; color: var(--text-heading); font-size: 0.92rem; margin-bottom: 2px; }
      .starter-desc { font-size: 0.8rem; color: var(--text-muted); }
      .chat-msg-row {
        display: flex;
        align-items: flex-end;
        gap: 0.65rem;
        max-width: 86%;
      }
      .chat-msg-row.user {
        align-self: flex-end;
      }
      .chat-msg-row.ai {
        align-self: flex-start;
      }
      .msg-avatar {
        width: 34px;
        height: 34px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1rem;
        flex-shrink: 0;
        background: var(--primary-soft);
      }
      .msg-card {
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: var(--radius-lg);
        padding: 0.85rem 1.05rem;
        box-shadow: var(--shadow-sm);
      }
      .chat-msg-row.user .msg-card {
        background: var(--primary);
        color: #ffffff;
        border-color: var(--primary);
      }
      .msg-meta-bar {
        display: flex;
        justify-content: space-between;
        gap: 1rem;
        font-size: 0.76rem;
        margin-bottom: 0.4rem;
        opacity: 0.85;
      }
      .msg-actions-bar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 0.65rem;
        border-top: 1px solid var(--border);
        padding-top: 0.55rem;
        margin-top: 0.65rem;
        font-size: 0.76rem;
      }
      .typing-row {
        display: flex;
        align-items: center;
        gap: 0.65rem;
        padding: 0.5rem 1.35rem;
        background: var(--surface-muted);
        border-top: 1px solid var(--border);
      }
      .typing-bubble-dots { display: flex; gap: 4px; }
      .t-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: var(--primary);
        animation: aiBounce 1.2s infinite ease-in-out;
      }
      .t-dot:nth-child(2) { animation-delay: 0.2s; }
      .t-dot:nth-child(3) { animation-delay: 0.4s; }
      @keyframes aiBounce {
        0%, 80%, 100% { transform: scale(0.7); opacity: 0.45; }
        40% { transform: scale(1); opacity: 1; }
      }
      .quick-chips-dock {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.55rem 1.35rem;
        background: var(--surface-muted);
        border-top: 1px solid var(--border);
        overflow-x: auto;
      }
      .chip-mini-btn {
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: var(--radius-pill);
        padding: 0.32rem 0.75rem;
        font-size: 0.78rem;
        font-weight: 600;
        color: var(--primary);
        cursor: pointer;
        white-space: nowrap;
      }
      .chip-mini-btn:hover {
        background: var(--primary-soft);
        border-color: var(--primary);
      }
      .ai-chat-input-area {
        background: var(--surface);
        border-top: 1px solid var(--border);
        padding: 0.85rem 1.35rem 1rem 1.35rem;
      }
      .chat-input-box {
        display: flex;
        align-items: flex-end;
        background: var(--surface-muted);
        border: 2px solid var(--border);
        border-radius: var(--radius-lg);
        padding: 0.45rem 0.75rem;
        gap: 0.65rem;
      }
      .chat-input-box:focus-within {
        border-color: var(--primary);
        background: var(--surface);
      }
      .chat-textarea {
        flex: 1;
        border: none;
        background: transparent;
        resize: none;
        outline: none;
        padding: 0.35rem 0.25rem;
        font: inherit;
        font-size: 0.94rem;
        line-height: 1.5;
        max-height: 120px;
        min-height: 36px;
        color: var(--text-heading);
      }
      .chat-input-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-top: 0.45rem;
        font-size: 0.76rem;
        color: var(--text-muted);
      }
      .history-drawer-overlay {
        position: absolute;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        display: none;
        z-index: 40;
      }
      .history-drawer-overlay.active { display: block; }
      .history-drawer-panel {
        position: absolute;
        top: 0;
        bottom: 0;
        inset-inline-end: 0;
        width: 360px;
        max-width: 88%;
        background: var(--surface);
        box-shadow: var(--shadow-lg);
        display: flex;
        flex-direction: column;
      }
      .history-drawer-top {
        padding: 1rem 1.15rem;
        background: var(--surface-muted);
        border-bottom: 1px solid var(--border);
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      .history-items-list {
        flex: 1;
        overflow-y: auto;
        padding: 0.9rem;
        display: flex;
        flex-direction: column;
        gap: 0.65rem;
      }
      .history-consultation-card {
        background: var(--surface-muted);
        border: 1px solid var(--border);
        border-radius: var(--radius-md);
        padding: 0.75rem 0.9rem;
        cursor: pointer;
        text-align: start;
      }
      .history-consultation-card:hover {
        border-color: var(--primary);
        background: var(--primary-soft);
      }
      @media (max-width: 768px) {
        .ai-chat-shell { height: auto; min-height: 540px; }
        .chat-msg-row { max-width: 96%; }
      }
    </style>
  `;

  container.innerHTML = `
    ${styles}
    <div class="ai-chat-shell">
      <header class="ai-chat-header">
        <div class="ai-header-brand">
          <div class="ai-avatar-icon" aria-hidden="true">🤖</div>
          <div>
            <h1 class="ai-header-title">${escapeHtml(tr('ai.title', 'المستشار التربوي الذكي', 'AI Caregiving Guidance Assistant'))}</h1>
            <p class="ai-header-subtitle">${escapeHtml(tr('ai.subtitle', 'نصائح عملية مخصصة لروتين طفلك واحتياجاته الحسية والسلوكية', 'Tailored developmental & sensory strategies based on your child profile'))}</p>
          </div>
        </div>
        <div class="ai-header-pills">
          <span class="badge badge-primary">⚡ ${escapeHtml(tr('ai.model_badge', 'دعم ذكي مخصص', 'Context-Aware AI'))}</span>
          <button id="btn-open-history" type="button" class="btn btn-outline btn-sm">
            📜 ${escapeHtml(tr('ai_history_btn', 'سجل الاستشارات', 'Past Consultations'))}
            <span id="history-counter-badge" class="badge badge-primary" style="font-variant-numeric: tabular-nums;">0</span>
          </button>
        </div>
      </header>

      <div class="ai-context-strip">
        <div class="ai-context-selector-group">
          <label for="select-active-child" style="margin: 0; font-weight: 700; color: var(--text-body);">${escapeHtml(tr('ai_active_child', 'الطفل المستهدف:', 'Active Child:'))}</label>
          <select id="select-active-child" class="form-select" style="width: auto; min-width: 180px;"></select>
          <span id="badge-child-diagnosis" class="badge badge-neutral">--</span>
          <span id="badge-child-sensory" class="badge badge-neutral">${escapeHtml(tr('ai_sensory_badge', 'الملاحظات الحسية', 'Sensory Notes'))}</span>
        </div>
        <div style="color: var(--text-muted); font-size: 0.78rem;">
          🛡️ ${escapeHtml(tr('ai_nonclinical_tag', 'مساعد توجيهي مساند غير طبي', 'Non-clinical parenting companion'))}
        </div>
      </div>

      <div class="ai-disclaimer-strip">
        <span aria-hidden="true">ℹ️</span>
        <span>
          <strong>${escapeHtml(tr('ai.disclaimer_title', 'تنبيه مهم', 'Important Note'))}:</strong>
          ${escapeHtml(tr('ai.disclaimer_text', 'هذه الإرشادات للتوعية والدعم اليومي ولا تغني عن استشارة الطبيب أو الأخصائي.', 'Guidance is educational and does not replace medical or clinical evaluation.'))}
        </span>
      </div>

      <main id="chat-messages-canvas" class="ai-messages-canvas"></main>

      <div id="ai-typing-indicator" class="typing-row" style="display: none;">
        <span style="font-size: 0.82rem; font-weight: 700; color: var(--primary);">
          ${escapeHtml(tr('ai_thinking', 'المستشار الذكي يقرأ سياق الطفل ويجهز التوجيهات...', 'Preparing tailored guidance...'))}
        </span>
        <div class="typing-bubble-dots" aria-hidden="true">
          <div class="t-dot"></div>
          <div class="t-dot"></div>
          <div class="t-dot"></div>
        </div>
      </div>

      <div class="quick-chips-dock">
        <span style="font-size: 0.76rem; color: var(--text-muted); font-weight: 700; white-space: nowrap;">
          ${escapeHtml(tr('ai_suggested_label', 'مقترحات سريعة:', 'Suggested:'))}
        </span>
        <button type="button" class="chip-mini-btn" data-query="${escapeHtml(isAr ? 'كيف أساعد طفلي على الانتقال بسلاسة بين وقت اللعب ووقت وجبة الطعام؟' : 'How can I help transition smoothly between playtime and mealtime?')}">
          🍽️ ${escapeHtml(tr('ai_chip_meal', 'الانتقال للوجبات', 'Mealtime Transitions'))}
        </button>
        <button type="button" class="chip-mini-btn" data-query="${escapeHtml(isAr ? 'ما هي استراتيجيات التهدئة الحسية عند سماع أصوات مفاجئة وعالية؟' : 'What sensory calming strategies help during sudden loud noises?')}">
          🎧 ${escapeHtml(tr('ai_chip_sound', 'التحسس الصوتي', 'Sensory Overload'))}
        </button>
        <button type="button" class="chip-mini-btn" data-query="${escapeHtml(isAr ? 'طفلي يواجه صعوبة في روتين النوم المسائي. ما هي الخطوات المهدئة؟' : 'My child struggles with the evening bedtime routine. What steps help?')}">
          🛏️ ${escapeHtml(tr('ai_chip_sleep', 'روتين النوم', 'Bedtime Routine'))}
        </button>
        <button type="button" class="chip-mini-btn" data-query="${escapeHtml(isAr ? 'كيف أشجع طفلي على التواصل والتفاعل الاجتماعي أثناء اللعب؟' : 'How can I encourage communication and social play with my child?')}">
          🗣️ ${escapeHtml(tr('ai_chip_play', 'التواصل واللعب', 'Play & PECS'))}
        </button>
      </div>

      <footer class="ai-chat-input-area">
        <div class="chat-input-box">
          <textarea
            id="chat-textarea-input"
            class="chat-textarea"
            rows="1"
            placeholder="${escapeHtml(tr('ai.input_placeholder', 'اكتب سؤالك هنا حول سلوك الطفل أو روتينه اليومي...', 'Ask a question about daily routines, triggers, or activities...'))}"
            maxlength="2000"
          ></textarea>
          <button id="btn-submit-chat" type="button" class="btn btn-primary btn-sm" disabled>
            <span>${escapeHtml(tr('ai.send', 'إرسال', 'Send'))}</span>
            <span aria-hidden="true">✨</span>
          </button>
        </div>
        <div class="chat-input-footer">
          <span>${isAr ? 'اضغط <strong>Enter</strong> للإرسال، و <strong>Shift + Enter</strong> لسطر جديد' : 'Press <strong>Enter</strong> to send, <strong>Shift + Enter</strong> for a new line'}</span>
          <span id="char-count-display" style="font-variant-numeric: tabular-nums;">0 / 2000</span>
        </div>
      </footer>

      <div id="history-drawer-overlay" class="history-drawer-overlay">
        <aside class="history-drawer-panel" role="dialog" aria-label="${escapeHtml(tr('ai_history_btn', 'سجل الاستشارات', 'Consultation History'))}">
          <div class="history-drawer-top">
            <h3 style="font-size: 1rem; font-weight: 800; margin: 0;">📜 ${escapeHtml(tr('ai_history_btn', 'سجل الاستشارات', 'Consultation History'))}</h3>
            <button id="btn-close-history" type="button" class="modal-close-btn" aria-label="${escapeHtml(t('close'))}">&times;</button>
          </div>
          <div id="history-items-container" class="history-items-list"></div>
        </aside>
      </div>
    </div>
  `;

  const childSelect = container.querySelector('#select-active-child');
  const diagBadge = container.querySelector('#badge-child-diagnosis');
  const sensoryBadge = container.querySelector('#badge-child-sensory');
  const messagesCanvas = container.querySelector('#chat-messages-canvas');
  const typingIndicator = container.querySelector('#ai-typing-indicator');
  const chatInput = container.querySelector('#chat-textarea-input');
  const sendBtn = container.querySelector('#btn-submit-chat');
  const charCountDisplay = container.querySelector('#char-count-display');
  const historyCounter = container.querySelector('#history-counter-badge');
  const historyOverlay = container.querySelector('#history-drawer-overlay');
  const historyListContainer = container.querySelector('#history-items-container');

  let childrenList = [];
  let currentChild = null;
  let conversationHistory = [];
  let isSending = false;

  initComponent();

  async function initComponent() {
    try {
      const res = await api.getChildren();
      if (!res.success || !Array.isArray(res.data) || res.data.length === 0) {
        renderNoChildView();
        return;
      }
      childrenList = res.data;
      childSelect.innerHTML = childrenList.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');

      let initialId = selectedChildId ? Number(selectedChildId) : childrenList[0].id;
      if (!childrenList.some((c) => c.id === initialId)) {
        initialId = childrenList[0].id;
      }
      childSelect.value = initialId;
      await selectActiveChild(initialId);
    } catch (err) {
      renderErrorView(err.message || tr('ai_init_err', 'تعذر تشغيل المستشار الذكي.', 'Unable to initialize AI Assistant.'));
    }
  }

  async function selectActiveChild(childId) {
    currentChild = childrenList.find((c) => c.id === Number(childId)) || childrenList[0];
    if (!currentChild) return;

    const ageStr = calculateAge(currentChild.date_of_birth);
    diagBadge.textContent = `${currentChild.diagnosis_display || currentChild.diagnosis_info || tr('diag_default', 'طيف التوحد', 'ASD')} • ${ageStr}`;
    sensoryBadge.textContent = currentChild.sensory_notes
      ? `✨ ${currentChild.sensory_notes.slice(0, 32)}${currentChild.sensory_notes.length > 32 ? '...' : ''}`
      : tr('ai_no_sensory_notes', 'لا توجد ملاحظات حسية', 'No sensory notes');

    await fetchHistory(currentChild.id);
  }

  async function fetchHistory(childId) {
    messagesCanvas.innerHTML = `
      <div class="loading-placeholder" style="margin: auto;">
        <span class="spinner" aria-hidden="true"></span>
        <span>${escapeHtml(tr('ai_loading_history', 'جارٍ تحميل الاستشارات السابقة...', 'Loading consultation history...'))}</span>
      </div>
    `;
    try {
      const res = await api.getAIHistory(childId);
      conversationHistory = res.success && Array.isArray(res.data) ? res.data : [];
      historyCounter.textContent = conversationHistory.length;
      renderHistoryDrawerItems();
      renderConversationStream();
    } catch {
      conversationHistory = [];
      historyCounter.textContent = '0';
      renderWelcomeState();
    }
  }

  function renderConversationStream() {
    if (!conversationHistory || conversationHistory.length === 0) {
      renderWelcomeState();
      return;
    }
    messagesCanvas.innerHTML = '';
    const ordered = [...conversationHistory].reverse();
    ordered.forEach((item) => {
      appendUserBubble(item.parent_query, item.timestamp);
      appendAIBubble(item.ai_response, item.timestamp, item.child_name || currentChild.name);
    });
    scrollToBottom();
  }

  function renderWelcomeState() {
    const childName = currentChild ? currentChild.name : tr('assign_child_label', 'طفلك', 'your child');
    messagesCanvas.innerHTML = `
      <div class="ai-welcome-card">
        <div class="ai-welcome-avatar" aria-hidden="true">🤖</div>
        <h2 style="font-size: 1.25rem; font-weight: 800; margin-bottom: 0.45rem;">
          ${escapeHtml(isAr ? `كيف يمكنني مساعدتك اليوم مع ${childName}؟` : `How can I assist you with ${childName} today?`)}
        </h2>
        <p style="font-size: 0.92rem; color: var(--text-muted); margin-bottom: 0;">
          ${escapeHtml(isAr ? `الإجابات تراعي الملف النمائي والحسي لـ ${childName}. اختر أحد المقترحات أو اكتب سؤالك أدناه:` : `I am tuned to ${childName}'s developmental profile and sensory needs. Pick a starter below or ask anything:`)}
        </p>

        <div class="starter-cards-grid">
          <button type="button" class="starter-card-btn" data-query="${escapeHtml(isAr ? `كيف أساعد ${childName} على الهدوء عند سماع أصوات منزلية مرتفعة؟` : `How can I help de-escalate sensory overload when ${childName} hears loud sounds?`)}">
            <span class="starter-icon">🎧</span>
            <div>
              <div class="starter-title">${escapeHtml(tr('ai_chip_sound', 'التحسس الصوتي والحسي', 'Sensory Overload'))}</div>
              <div class="starter-desc">${escapeHtml(tr('ai_chip_sound_desc', 'التعامل الهادئ مع الأصوات والمثيرات', 'Calming loud noise triggers'))}</div>
            </div>
          </button>

          <button type="button" class="starter-card-btn" data-query="${escapeHtml(isAr ? `ساعدني في بناء روتين مسائي هادئ من 4 خطوات قبل النوم لـ ${childName}.` : `Help me build a calm 4-step visual bedtime routine for ${childName}.`)}">
            <span class="starter-icon">🌙</span>
            <div>
              <div class="starter-title">${escapeHtml(tr('ai_chip_sleep', 'روتين النوم المسائي', 'Bedtime Routine'))}</div>
              <div class="starter-desc">${escapeHtml(tr('ai_chip_sleep_desc', 'تهيئة الانتقال إلى النوم بيسر', 'Smooth evening transitions'))}</div>
            </div>
          </button>

          <button type="button" class="starter-card-btn" data-query="${escapeHtml(isAr ? `ما الاستراتيجيات اللطيفة لمساعدة ${childName} على الجلوس براحة وقت الوجبات؟` : `What gentle strategies help ${childName} sit comfortably during mealtimes?`)}">
            <span class="starter-icon">🍱</span>
            <div>
              <div class="starter-title">${escapeHtml(tr('ai_chip_meal', 'الانتقال لوقت الوجبات', 'Mealtime Transitions'))}</div>
              <div class="starter-desc">${escapeHtml(tr('ai_chip_meal_desc', 'تقليل التوتر أثناء تناول الطعام', 'Reducing dining anxiety'))}</div>
            </div>
          </button>

          <button type="button" class="starter-card-btn" data-query="${escapeHtml(isAr ? `كيف أشجع ${childName} على استخدام بطاقات التواصل (PECS) لطلب ما يريد؟` : `How can I encourage ${childName} to use picture cards (PECS) to ask for snacks?`)}">
            <span class="starter-icon">🗣️</span>
            <div>
              <div class="starter-title">${escapeHtml(tr('ai_chip_play', 'التواصل المصور PECS', 'PECS Communication'))}</div>
              <div class="starter-desc">${escapeHtml(tr('ai_chip_play_desc', 'تشجيع التعبير عن الرغبات بوضوح', 'Supporting expressive requests'))}</div>
            </div>
          </button>
        </div>
      </div>
    `;

    messagesCanvas.querySelectorAll('.starter-card-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        chatInput.value = btn.getAttribute('data-query');
        updateInputState();
        submitMessage();
      });
    });
  }

  function appendUserBubble(text, timestamp) {
    const row = document.createElement('div');
    row.className = 'chat-msg-row user';
    row.innerHTML = `
      <div class="msg-card">
        <div class="msg-meta-bar">
          <strong>${escapeHtml(tr('ai_you', 'أنت', 'You'))}</strong>
          <span>${escapeHtml(i18n.formatDateTime(timestamp))}</span>
        </div>
        <div class="msg-body">${escapeHtml(text).replace(/\n/g, '<br>')}</div>
      </div>
      <div class="msg-avatar" aria-hidden="true">👤</div>
    `;
    messagesCanvas.appendChild(row);
  }

  function appendAIBubble(text, timestamp, childName) {
    const row = document.createElement('div');
    row.className = 'chat-msg-row ai';
    row.innerHTML = `
      <div class="msg-avatar" aria-hidden="true">🤖</div>
      <div class="msg-card">
        <div class="msg-meta-bar">
          <strong style="color: var(--primary);">
            ${escapeHtml(isAr ? `المستشار الذكي • مخصص لـ ${childName || 'الطفل'}` : `AI Assistant • Tailored for ${childName || 'Child'}`)}
          </strong>
          <span style="color: var(--text-muted);">${escapeHtml(i18n.formatDateTime(timestamp))}</span>
        </div>
        <div class="msg-body">${formatAIResponseText(text)}</div>
        <div class="msg-actions-bar">
          <button type="button" class="btn btn-outline btn-sm btn-copy-advice">
            📋 ${escapeHtml(tr('ai_copy_btn', 'نسخ التوصية', 'Copy Advice'))}
          </button>
          <span style="color: var(--text-muted);">
            🩺 ${escapeHtml(tr('ai_consult_note', 'دعم تربوي • استشر طبيبك أو أخصائيك', 'Educational support • Consult your clinician'))}
          </span>
        </div>
      </div>
    `;

    const copyBtn = row.querySelector('.btn-copy-advice');
    copyBtn?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(text);
        showToast(tr('ai_copied_toast', 'تم نسخ النص بنجاح.', 'Advice copied to clipboard!'), 'success');
      } catch {
        showToast(tr('ai_copy_err', 'تعذر النسخ التلقائي.', 'Could not copy text.'), 'warning');
      }
    });

    messagesCanvas.appendChild(row);
  }

  async function submitMessage() {
    const text = chatInput.value.trim();
    if (!text || isSending || !currentChild) return;

    isSending = true;
    chatInput.value = '';
    chatInput.style.height = 'auto';
    updateInputState();

    messagesCanvas.querySelector('.ai-welcome-card')?.remove();
    appendUserBubble(text, new Date().toISOString());
    scrollToBottom();

    typingIndicator.style.display = 'flex';
    scrollToBottom();

    try {
      const res = await api.sendAIChat(currentChild.id, text);
      typingIndicator.style.display = 'none';

      if (res && res.success && res.data) {
        appendAIBubble(res.data.ai_response, res.data.timestamp, res.data.child_name || currentChild.name);
        conversationHistory.unshift(res.data);
        historyCounter.textContent = conversationHistory.length;
        renderHistoryDrawerItems();
      } else {
        appendAIBubble(
          tr('ai_fallback_retry', '⚠️ واجهت مشكلة مؤقتة في إعداد الرد. يرجى إعادة المحاولة.', '⚠️ I encountered a temporary issue preparing guidance. Please retry your question.'),
          new Date().toISOString(),
          currentChild.name
        );
      }
    } catch (err) {
      typingIndicator.style.display = 'none';
      appendAIBubble(
        `⚠️ ${err.message || tr('ai_comm_err', 'تعذر الاتصال بخدمة المستشار الذكي.', 'Unable to connect to AI service.')}`,
        new Date().toISOString(),
        currentChild.name
      );
    } finally {
      isSending = false;
      scrollToBottom();
      chatInput.focus();
    }
  }

  function renderHistoryDrawerItems() {
    if (!conversationHistory || conversationHistory.length === 0) {
      historyListContainer.innerHTML = `
        <div style="text-align: center; padding: 2rem; color: var(--text-muted); font-size: 0.9rem;">
          ${escapeHtml(tr('ai_history_empty', 'لا توجد استشارات سابقة لهذا الطفل بعد.', 'No previous consultations for this child yet.'))}
        </div>
      `;
      return;
    }

    historyListContainer.innerHTML = conversationHistory
      .map(
        (item, idx) => `
      <button type="button" class="history-consultation-card" data-idx="${idx}">
        <div style="font-size: 0.88rem; font-weight: 700; color: var(--text-heading); margin-bottom: 4px;">
          ${escapeHtml(item.parent_query || '')}
        </div>
        <div style="font-size: 0.74rem; color: var(--text-muted);">
          📅 ${escapeHtml(i18n.formatDateTime(item.timestamp))}
        </div>
      </button>
    `
      )
      .join('');

    historyListContainer.querySelectorAll('.history-consultation-card').forEach((card) => {
      card.addEventListener('click', () => {
        const idx = Number(card.getAttribute('data-idx'));
        const item = conversationHistory[idx];
        if (!item) return;
        historyOverlay.classList.remove('active');
        messagesCanvas.innerHTML = '';
        appendUserBubble(item.parent_query, item.timestamp);
        appendAIBubble(item.ai_response, item.timestamp, item.child_name || currentChild.name);
        scrollToBottom();
      });
    });
  }

  function updateInputState() {
    const len = chatInput.value.length;
    charCountDisplay.textContent = `${len} / 2000`;
    sendBtn.disabled = chatInput.value.trim().length === 0 || isSending;
  }

  function scrollToBottom() {
    messagesCanvas.scrollTop = messagesCanvas.scrollHeight;
  }

  childSelect.addEventListener('change', () => selectActiveChild(childSelect.value));

  chatInput.addEventListener('input', () => {
    chatInput.style.height = 'auto';
    chatInput.style.height = `${Math.min(chatInput.scrollHeight, 120)}px`;
    updateInputState();
  });

  chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitMessage();
    }
  });

  sendBtn.addEventListener('click', submitMessage);

  container.querySelectorAll('.chip-mini-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      chatInput.value = btn.getAttribute('data-query');
      updateInputState();
      submitMessage();
    });
  });

  container.querySelector('#btn-open-history').addEventListener('click', () => {
    historyOverlay.classList.add('active');
  });
  container.querySelector('#btn-close-history').addEventListener('click', () => {
    historyOverlay.classList.remove('active');
  });
  historyOverlay.addEventListener('click', (e) => {
    if (e.target === historyOverlay) historyOverlay.classList.remove('active');
  });

  function formatAIResponseText(text) {
    if (!text) return '';
    const lines = String(text).replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
    const result = [];
    let currentList = null;

    function closeList() {
      if (currentList) {
        result.push(currentList === 'ol' ? '</ol>' : '</ul>');
        currentList = null;
      }
    }

    for (const rawLine of lines) {
      const trimmed = rawLine.trim();
      if (!trimmed) {
        closeList();
        continue;
      }
      if (trimmed.startsWith('### ')) {
        closeList();
        result.push(`<h4 style="font-weight: 700; color: var(--primary); margin: 0.75rem 0 0.35rem 0;">${parseInlineFormatting(trimmed.slice(4))}</h4>`);
        continue;
      }
      if (trimmed.startsWith('## ')) {
        closeList();
        result.push(`<h3 style="font-weight: 800; color: var(--primary); margin: 0.85rem 0 0.4rem 0;">${parseInlineFormatting(trimmed.slice(3))}</h3>`);
        continue;
      }
      const numMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
      if (numMatch) {
        if (currentList !== 'ol') {
          closeList();
          result.push('<ol style="margin: 0.45rem 0; padding-inline-start: 1.4rem;">');
          currentList = 'ol';
        }
        result.push(`<li style="margin-bottom: 0.35rem; line-height: 1.6;">${parseInlineFormatting(numMatch[2])}</li>`);
        continue;
      }
      const bulletMatch = trimmed.match(/^[\*\-]\s+(.*)$/);
      if (bulletMatch) {
        if (currentList !== 'ul') {
          closeList();
          result.push('<ul style="margin: 0.45rem 0; padding-inline-start: 1.4rem;">');
          currentList = 'ul';
        }
        result.push(`<li style="margin-bottom: 0.35rem; line-height: 1.6;">${parseInlineFormatting(bulletMatch[1])}</li>`);
        continue;
      }
      closeList();
      result.push(`<p style="margin-bottom: 0.5rem; line-height: 1.65;">${parseInlineFormatting(trimmed)}</p>`);
    }
    closeList();
    return result.join('\n');
  }

  function parseInlineFormatting(str) {
    if (!str) return '';
    let safe = escapeHtml(str);
    safe = safe.replace(/\*\*([^*]+)\*\*/g, (_, p1) => `<strong>${p1}</strong>`);
    safe = safe.replace(/\*([^*]+)\*/g, (_, p1) => `<em>${p1}</em>`);
    return safe;
  }

  function calculateAge(dobStr) {
    if (!dobStr) return '';
    const dob = new Date(dobStr);
    const now = new Date();
    let years = now.getFullYear() - dob.getFullYear();
    const m = now.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) years -= 1;
    return isAr ? `${Math.max(0, years)} سنوات` : `${Math.max(0, years)} yrs`;
  }

  function renderNoChildView() {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🤖</div>
        <h2>${escapeHtml(tr('ai_no_child_title', 'أضف ملف طفل لتفعيل المستشار الذكي', 'Add a Child Profile to Activate AI Assistant'))}</h2>
        <p>${escapeHtml(tr('ai_no_child_desc', 'يعتمد المستشار على بيانات الطفل وملاحظاته الحسية لتقديم نصائح عملية مخصصة.', 'The assistant tailors recommendations to your child’s profile and sensory notes.'))}</p>
        <a href="#/children" class="btn btn-primary">${escapeHtml(tr('dash_add_child', 'إضافة ملف طفل', 'Add Child Profile'))}</a>
      </div>
    `;
  }

  function renderErrorView(msg) {
    container.innerHTML = `<div class="alert alert-error"><strong>${escapeHtml(t('error'))}:</strong> ${escapeHtml(msg)}</div>`;
  }
}
