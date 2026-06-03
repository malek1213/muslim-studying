// ====================================
// ISLAMIC & ACADEMIC STUDY HUB
// Complete Front-End Application
// ====================================

// ==================== APP STATE ====================
class AppState {
    constructor() {
        this.loadFromStorage();
    }

    loadFromStorage() {
        const savedData = localStorage.getItem('studyHubData');
        if (savedData) {
            const data = JSON.parse(savedData);
            Object.assign(this, data);
        } else {
            this.initializeDefaults();
        }
    }

    initializeDefaults() {
        this.userId = 'user_' + Math.random().toString(36).substr(2, 9);
        this.userName = 'طالب مبتدئ';
        
        // Pomodoro Data
        this.pomodoroStats = {
            totalSessions: 0,
            todaySessions: 0,
            todayMinutes: 0,
            totalMinutes: 0,
            lastSession: null
        };
        
        // XP & Level System
        this.xp = 0;
        this.level = 1;
        this.streak = 0;
        this.lastActiveDate = new Date().toDateString();
        
        // Flashcards
        this.flashcards = [];
        this.cardStats = {
            easy: 0,
            hard: 0
        };
        
        // Wird Tracker
        this.wirdToday = {
            morning: false,
            evening: false,
            prayers: false,
            quran: false,
            mutoon: false
        };
        this.wirdDate = new Date().toDateString();
        
        // Chat
        this.chatMessages = {
            general: [],
            sharia: [],
            school: []
        };
        this.currentChannel = 'general';
        
        // Notes
        this.notes = '';
        
        // Leaderboard
        this.leaderboard = this.generateMockLeaderboard();
        
        // Sharia skill tree progress
        this.shariaTree = [
            { id: 'L1-1', title: 'مقدمات الفقه', level: 1, done: false },
            { id: 'L1-2', title: 'البلاغة ومبادئ اللغة', level: 1, done: false },
            { id: 'L1-3', title: 'مصطلح الحديث', level: 1, done: false },
            { id: 'L2-1', title: 'أصول الفقه', level: 2, done: false },
            { id: 'L2-2', title: 'علوم القرآن', level: 2, done: false },
            { id: 'L2-3', title: 'الحديث النبوي - شرح مختصر', level: 2, done: false },
            { id: 'L3-1', title: 'الفقه المقارن', level: 3, done: false },
            { id: 'L3-2', title: 'علوم اللغة المتقدمة', level: 3, done: false },
            { id: 'L3-3', title: 'منهجية البحث العلمي الشرعي', level: 3, done: false }
        ];

        // Quotes store isn't large in state; we'll keep static array below
        
        this.saveToStorage();
    }

    generateMockLeaderboard() {
        const names = [
            'أحمد علي', 'فاطمة محمد', 'عبد الرحمن', 'نور هاجر',
            'محمود حسن', 'زينب علي', 'علي محمد', 'سارة نور'
        ];
        return names.map((name, index) => ({
            name,
            xp: Math.floor(Math.random() * 10000) + 500,
            level: Math.floor(Math.random() * 10) + 1,
            sessions: Math.floor(Math.random() * 100) + 10
        })).sort((a, b) => b.xp - a.xp);
    }

    saveToStorage() {
        localStorage.setItem('studyHubData', JSON.stringify(this));
    }

    addXP(amount) {
        this.xp += amount;
        this.checkLevelUp();
        this.saveToStorage();
    }

    checkLevelUp() {
        const xpPerLevel = 1000;
        const newLevel = Math.floor(this.xp / xpPerLevel) + 1;
        if (newLevel > this.level) {
            this.level = newLevel;
            this.showNotification(`تهانينا! وصلت للمستوى ${newLevel}`, 'success');
        }
    }

    updateStreak() {
        const today = new Date().toDateString();
        if (this.lastActiveDate !== today) {
            const lastDate = new Date(this.lastActiveDate);
            const todayDate = new Date();
            const dayDiff = Math.floor((todayDate - lastDate) / (1000 * 60 * 60 * 24));
            
            if (dayDiff === 1) {
                this.streak++;
            } else if (dayDiff > 1) {
                this.streak = 1;
            }
            this.lastActiveDate = today;
            this.saveToStorage();
        }
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `fixed top-4 right-4 p-4 rounded-lg font-bold z-50 animate-slide-in ${
            type === 'success' ? 'bg-green-500 text-white' : 'bg-blue-500 text-white'
        }`;
        notification.textContent = message;
        document.body.appendChild(notification);
        setTimeout(() => notification.remove(), 3000);
    }
}

// ==================== POMODORO TIMER ====================
class PomodoroTimer {
    constructor(appState) {
        this.appState = appState;
        this.modes = {
            work: { duration: 25 * 60, label: 'العمل المركز' },
            shortbreak: { duration: 5 * 60, label: 'راحة قصيرة' },
            longbreak: { duration: 15 * 60, label: 'راحة طويلة' }
        };
        
        this.currentMode = 'work';
        this.timeLeft = this.modes.work.duration;
        this.isRunning = false;
        this.timerInterval = null;
        
        this.setupEventListeners();
    }

    setupEventListeners() {
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchMode(e.target.closest('.mode-btn').dataset.mode));
        });
        
        document.getElementById('play-btn').addEventListener('click', () => this.start());
        document.getElementById('pause-btn').addEventListener('click', () => this.pause());
        document.getElementById('reset-btn').addEventListener('click', () => this.reset());
        
        // Ambient Sounds
        document.querySelectorAll('.ambient-sound').forEach(checkbox => {
            checkbox.addEventListener('change', (e) => this.toggleAmbientSound(e));
        });
        
        document.getElementById('volume-control').addEventListener('input', (e) => {
            const volume = e.target.value / 100;
            ['rain', 'whitenoise', 'quran'].forEach(sound => {
                const audio = document.getElementById(`audio-${sound}`);
                if (audio) audio.volume = volume;
            });
        });
    }

    switchMode(mode) {
        if (this.isRunning) return;
        
        this.currentMode = mode;
        this.timeLeft = this.modes[mode].duration;
        
        document.querySelectorAll('.mode-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelector(`[data-mode="${mode}"]`).classList.add('active');
        
        this.updateDisplay();
    }

    start() {
        if (this.isRunning) return;
        this.isRunning = true;
        
        this.timerInterval = setInterval(() => {
            this.timeLeft--;
            this.updateDisplay();
            
            if (this.timeLeft <= 0) {
                this.onTimerEnd();
            }
        }, 1000);
    }

    pause() {
        this.isRunning = false;
        clearInterval(this.timerInterval);
    }

    reset() {
        this.pause();
        this.timeLeft = this.modes[this.currentMode].duration;
        this.updateDisplay();
    }

    onTimerEnd() {
        this.pause();
        
        // Play alert sound
        const alertAudio = document.getElementById('timer-alert');
        alertAudio.src = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAAB9AAACABAAZGF0YQIAAAAAAAA=';
        alertAudio.play();
        
        // Add XP if work session completed
        if (this.currentMode === 'work') {
            this.appState.addXP(100);
            this.appState.pomodoroStats.totalSessions++;
            this.appState.pomodoroStats.todaySessions++;
            this.appState.pomodoroStats.todayMinutes += 25;
            this.appState.pomodoroStats.totalMinutes += 25;
            this.appState.saveToStorage();
            this.appState.showNotification('🎉 ممتاز! أكملت جلسة تركيز. +100 XP', 'success');
            
            // Update stats display
            this.updateStats();
        }
        
        this.appState.showNotification(`انتهت جلسة ${this.modes[this.currentMode].label}`);
        
        // Auto-switch to next session
        if (this.currentMode === 'work') {
            const nextMode = this.appState.pomodoroStats.todaySessions % 4 === 0 ? 'longbreak' : 'shortbreak';
            setTimeout(() => this.switchMode(nextMode), 2000);
        } else {
            setTimeout(() => this.switchMode('work'), 2000);
        }
    }

    updateDisplay() {
        const minutes = Math.floor(this.timeLeft / 60);
        const seconds = this.timeLeft % 60;
        const displayText = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        
        document.getElementById('timer-display').textContent = displayText;
        document.getElementById('timer-mode').textContent = this.modes[this.currentMode].label;
        
        // Update circular progress
        const totalTime = this.modes[this.currentMode].duration;
        const progress = ((totalTime - this.timeLeft) / totalTime) * 565.48;
        document.getElementById('progress-circle').style.strokeDashoffset = 565.48 - progress;
    }

    toggleAmbientSound(event) {
        const sound = event.target.dataset.sound;
        const audioElement = document.getElementById(`audio-${sound}`);
        
        const soundUrls = {
            rain: 'https://www.soundly.com/sounds/1bb5eda8-2f5a-4e27-b0e9-85bb83c4e3b7.mp3',
            whitenoise: 'https://www.fesliyanstudios.com/play-mp3/5988',
            quran: 'https://quran.com/audio/321/1'
        };
        
        if (event.target.checked) {
            audioElement.src = soundUrls[sound] || '';
            audioElement.loop = true;
            audioElement.volume = document.getElementById('volume-control').value / 100;
            audioElement.play().catch(() => {
                // If audio fails to load, show message
                this.appState.showNotification('لم يتمكن من تحميل الصوت. تحقق من الاتصال بالإنترنت.');
            });
        } else {
            audioElement.pause();
            audioElement.src = '';
        }
    }

    updateStats() {
        document.getElementById('today-sessions').textContent = this.appState.pomodoroStats.todaySessions;
        document.getElementById('today-minutes').textContent = this.appState.pomodoroStats.todayMinutes;
        document.getElementById('total-sessions').textContent = this.appState.pomodoroStats.totalSessions;
        document.getElementById('total-xp-focus').textContent = this.appState.pomodoroStats.totalSessions * 100;
    }
}

// ==================== VIRTUAL MENTOR: QUOTES + TTS + STT ====================
const QUOTES = [
    'اعلم أن طلب العلم عبادة ومفتاح كل خير.',
    'من طلب العلم سخر له اللسان واليدان.',
    'العلم نور يضيء قلوب العباد ويهديهم.',
    'السعي في طلب العلم من أفضل القربات.',
    'من تعلم علماً نفع الله به أمته.',
    'اطلب العلم ولو في بلاد بعيدة.',
    'العلم زاد لا ينفد لمن اتصف به.',
    'التواضع للعلماء يزيد العلم ثمره.',
    'لا يلتقي العلم والكسل أبداً.',
    'من حفظ العلم بحق حفظه الله.',
    'العلم يعطيك سلطاناً على الجهل.',
    'الاجتهاد في التعلم طريق إلى الحكمة.',
    'لا خير في قلب لا يحب التعلم.',
    'العلم الذي لا عمل به كالزمجرة بلا صوت.',
    'اطلبوا العلم من المهد إلى اللحد.',
    'العلم ينير الدرب فيظفر بالعز والكرامة.',
    'من وقف عن التعلم فقد بدأ في النسيان.',
    'اجعل ليله ونهاره في طلب العلم متواصلاً.',
    'طلب العلم للجميع فريضة ومهمة عظيمة.',
    'العلم شرف لا يزول مع مرور الزمن.',
    'تعلم لتُعلّم، ولا تُعلّم لتتباهى.',
    'اختر معلمك بقلب واعٍ وتواضع سليم.',
    'التأمل من طرق العلم الرفيعة.',
    'العلم لا يقاس بكثرة الكلام بل بجودة الفهم.',
    'الاستمرارية في التعلم تثمر نتائج باقية.',
    'لا تستكمل الحكمة إلا بالعلم والعمل.',
    'من أضاع وقته عن التعلم فقد خسر كثيراً.',
    'العلماء ورثة الأنبياء فاحرص أن تكون من ورثتهم.',
    'احفظ العلم في قلبك يعمل عند الحاجة.',
    'المعلم الناجح يوقظ فيك حب الاستقصاء.',
    'الاخلاص في طلب العلم يبارك في وقته.',
    'لا تقلق من السهو ما دمت تستعيد العلم.',
    'التدبر طريق لتقوية الرجوع إلى النصوص.',
    'اجلس مع أهل العلم لاكتساب الأدب والمعرفة.',
    'العلم الذي ينفعك يزيدك تواضعاً.',
    'المثابرة أفضل من الذكاء دون عمل.',
    'العلم يجمع القلوب على المصلحة.' ,
    'اطرح الأسئلة ولا تخجل فهي باب الفهم.',
    'الاستيعاب أهم من الحفظ الآلي.',
    'العلم يسهل العمل الصالح ويقويه.',
    'تعلم من المخطئين لتتفادى الأخطاء.',
    'الكتاب خير معلم متى ما احترمت محتواه.',
    'العلم يزدهر في بيئة منظمّة ومحفّزة.',
    'لا تؤجل دراسة اليوم إلى الغد وانتفع الآن.',
    'خذ العلم بسخاء وشاركه بلا حساب.',
    'التواضع علامة العارفين بالعلم.',
    'اطرح الشرح وشارك الفهم لتثبت العلم.',
    'العلم يحتاج إلى صحبة صالحة ومنهج واضح.',
    'استثمر وقت الصباح في حفظ وتعلم جديد.',
    'الاستمرارية تقود إلى إتقان المَهارة.',
    'اجعل هدفك من التعليم نفع الأمة لا الشهرة.',
    'العلم عبادة واللسان أمانة فلا تسفه ما تعلمت.',
    'لا تتوقف عن القراءة حتى وإن كانت دقائق.',
    'التكرار طريق لإدراك معاني النصوص.',
    'اطرح أمثلة وعلاقات لتسهل الفهم.',
    'العلم محبة تنبت في النفوس الصافية.',
    'احرص على نقل الفائدة بوضوح وبساطة.',
    'لا تؤجل مراجعة ما تعلمت فقد يزول أثره.',
    'المذاكرة مع الآخرين تزيد من فاعلية الحفظ.',
    'التواضع في العلم يفتح أبواب المعرفة.',
    'اطلب العلم لوجه الله فهو أرفع الدوافع.',
    'من علّم نصيحة فقد أعطى أحسن العطاءات.',
    'العلم يبعدك عن البدع والضلال.',
    'استعن بصحبة العلماء لكن احكم بنفسك.',
    'لا يغنيك العلم عن الأخلاق الحسنة.',
    'الاستقامة في العلم تتطلب الانضباط الذاتي.',
    'العلماء مسؤولون عن توصيل العلم بصدق.',
    'اقرأ الكتب القديمة والحديثة لتكسب رؤية كاملة.',
    'العلم به تتقرب إلى خالقك وتخدم الخلق.',
    'احتفظ بمذكرات صغيرة لتراجعها يومياً.',
    'جودة الوقت أهم من كميته في التعلم.',
    'اجعل لنفسك هدفاً محدداً في كل جلسة دراسة.',
    'استرح بين فترات الدراسة لتجدد نشاطك.',
    'شارك ما تعلمت تقدم فهماً أشمل.',
    'العلم ليس ملكاً بل أمانة توارثها البشر.',
    'اطلب العلم بصبر فالنتائج تحتاج وقتاً.',
    'العلم الحقيقي يظهر في السلوك والتواضع.',
    'الاستعانة بالله أساس كل نجاح في التعلم.',
    'اقْرأْ بتفرّغ وتدبّر لتحصل على الفائدة.',
    'التدرج في المواد يسهّل الفهم العميق.',
    'اجعل القراءة عادة يومية ولو قصيرة.',
    'مراجعة البسيط أفضل من حفظ المعقد بدون فهم.',
    'العلماء يبنون أجيالاً بالمعرفة والتطبيق.',
    'اقرأ قبل النوم لتحفظ بعض المعلومات.',
    'العلم نور ينعكس على كل تعاملاتك.',
    'لا تُحتقر العلم اليسير فقد ينقذك.',
    'الاجتهاد لا يضيع ثمره أبداً.'
];

function getQuoteOfDay() {
    const date = new Date();
    const dayIndex = Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000)) % QUOTES.length;
    return QUOTES[dayIndex];
}

function initMentor() {
    const qEl = document.getElementById('quote-of-day');
    const ttsBtn = document.getElementById('mentor-tts-btn');
    const newQuoteBtn = document.getElementById('mentor-newquote-btn');
    const textarea = document.getElementById('mentor-textarea');
    const micBtn = document.getElementById('mentor-mic-btn');
    const stopBtn = document.getElementById('mentor-stop-btn');
    const resultEl = document.getElementById('mentor-result');

    let currentQuote = getQuoteOfDay();
    qEl.textContent = currentQuote;

    newQuoteBtn.addEventListener('click', () => {
        currentQuote = QUOTES[Math.floor(Math.random() * QUOTES.length)];
        qEl.textContent = currentQuote;
    });

    ttsBtn.addEventListener('click', () => speakText(qEl.textContent));

    // Speech Recognition
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition || null;
    let recognition = null;
    if (SpeechRecognition) {
        recognition = new SpeechRecognition();
        recognition.lang = 'ar-SA';
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;
        
        recognition.onresult = (e) => {
            const spoken = e.results[0][0].transcript;
            compareSpeechToText(spoken, textarea.value || currentQuote, resultEl);
        };

        recognition.onerror = (e) => {
            resultEl.textContent = 'حدث خطأ في التعرف الصوتي.';
        };
    } else {
        micBtn.disabled = true;
        resultEl.textContent = 'متصفحك لا يدعم التعرف الصوتي.';
    }

    micBtn.addEventListener('click', () => {
        if (!recognition) return;
        try {
            recognition.start();
            resultEl.textContent = 'استمع... قُل النص الآن.';
        } catch (e) { console.error(e); }
    });

    stopBtn.addEventListener('click', () => {
        if (recognition) recognition.stop();
    });
}

function speakText(text) {
    if (!('speechSynthesis' in window)) return alert('متصفحك لا يدعم النطق');
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'ar-SA';
    utter.rate = 0.95;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
}

function compareSpeechToText(spoken, reference, resultEl) {
    const normalize = s => s.replace(/[\W_]+/g, ' ').trim().toLowerCase();
    const sp = normalize(spoken).split(/\s+/).filter(Boolean);
    const ref = normalize(reference).split(/\s+/).filter(Boolean);
    if (!ref.length) { resultEl.textContent = 'لا يوجد نص للمقارنة.'; return; }

    // simple word-match ratio
    let match = 0;
    const refSet = new Set(ref);
    sp.forEach(w => { if (refSet.has(w)) match++; });
    const ratio = match / Math.max(ref.length, 1);

    if (ratio >= 0.75) {
        resultEl.innerHTML = `<span style="color: #39FF14; font-weight:700">تمت المطابقة (${Math.round(ratio*100)}%)</span>`;
    } else if (ratio >= 0.45) {
        resultEl.innerHTML = `<span style="color: #FBBF24; font-weight:700">مطابقة جزئية (${Math.round(ratio*100)}%)</span>`;
    } else {
        resultEl.innerHTML = `<span style="color: #FF6B6B; font-weight:700">لم تتم المطابقة (${Math.round(ratio*100)}%)</span>`;
    }
}

// ==================== SHARIA SKILL TREE ====================
function renderShariaSkillTree() {
    const container = document.getElementById('skilltree-container');
    container.innerHTML = '';
    const groups = [1,2,3].map(lvl => ({ lvl, items: appState.shariaTree.filter(i=>i.level===lvl) }));

    groups.forEach(group => {
        const col = document.createElement('div');
        col.className = 'p-3';
        col.innerHTML = `<h4 class="font-bold text-${group.lvl===1? 'yellow':'green'}-400 mb-3">المستوى ${group.lvl}</h4>`;
        group.items.forEach(item => {
            const card = document.createElement('div');
            card.className = 'p-3 mb-3 rounded-lg border border-gray-700 flex items-center justify-between cursor-pointer';
            if (item.done) card.classList.add('bg-green-900/40');
            card.innerHTML = `
                <div class="text-sm">${item.title}</div>
                <div class="text-xs text-gray-400">${item.done? 'منجز' : 'غير منجز'}</div>
            `;
            card.addEventListener('click', () => {
                item.done = !item.done;
                appState.saveToStorage();
                renderShariaSkillTree();
            });
            col.appendChild(card);
        });
        container.appendChild(col);
    });
}
// ==================== FLASHCARD MANAGER ====================
class FlashcardManager {
    constructor(appState) {
        this.appState = appState;
        this.setupEventListeners();
        this.renderCards();
    }

    setupEventListeners() {
        document.getElementById('create-card-btn').addEventListener('click', () => this.createCard());
        document.getElementById('clear-cards-btn').addEventListener('click', () => this.clearAllCards());
        
        // Enter key in answer field
        document.getElementById('card-answer').addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && e.ctrlKey) {
                this.createCard();
            }
        });
    }

    createCard() {
        const question = document.getElementById('card-question').value.trim();
        const answer = document.getElementById('card-answer').value.trim();
        
        if (!question || !answer) {
            this.appState.showNotification('الرجاء ملء السؤال والإجابة');
            return;
        }
        
        const card = {
            id: Date.now(),
            question,
            answer,
            createdAt: new Date().toISOString(),
            reviewed: false,
            reviewCount: 0
        };
        
        this.appState.flashcards.push(card);
        this.appState.saveToStorage();
        
        document.getElementById('card-question').value = '';
        document.getElementById('card-answer').value = '';
        document.getElementById('card-question').focus();
        
        this.appState.showNotification('✅ تم إنشاء البطاقة بنجاح', 'success');
        this.renderCards();
        this.updateStats();
    }

    renderCards() {
        const grid = document.getElementById('flashcards-grid');
        grid.innerHTML = '';
        
        this.appState.flashcards.forEach(card => {
            const cardElement = document.createElement('div');
            cardElement.className = 'flashcard bg-gray-900 border border-gray-700 rounded-2xl overflow-hidden shadow-lg hover:shadow-green-500/50 cursor-pointer';
            cardElement.innerHTML = `
                <div class="flashcard-inner">
                    <div class="flashcard-front">
                        <div class="text-center px-4">
                            <div class="text-sm text-gray-400 mb-2">السؤال</div>
                            <div class="text-lg font-semibold">${this.escapeHtml(card.question)}</div>
                        </div>
                    </div>
                    <div class="flashcard-back">
                        <div class="text-center px-4">
                            <div class="text-sm text-gray-400 mb-2">الإجابة</div>
                            <div class="text-lg font-semibold">${this.escapeHtml(card.answer)}</div>
                        </div>
                    </div>
                </div>
                <div class="p-3 bg-gray-800/50 border-t border-gray-700 flex gap-2">
                    <button class="flex-1 py-2 text-xs rounded font-semibold bg-green-500/20 text-green-400 hover:bg-green-500/30 transition-all"
                            onclick="flashcardManager.markEasy(${card.id})">
                        سهل
                    </button>
                    <button class="flex-1 py-2 text-xs rounded font-semibold bg-yellow-500/20 text-yellow-400 hover:bg-yellow-500/30 transition-all"
                            onclick="flashcardManager.markHard(${card.id})">
                        صعب
                    </button>
                    <button class="flex-1 py-2 text-xs rounded font-semibold bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-all"
                            onclick="flashcardManager.deleteCard(${card.id})">
                        حذف
                    </button>
                </div>
            `;
            
            cardElement.addEventListener('click', (e) => {
                if (!e.target.closest('button')) {
                    cardElement.classList.toggle('flipped');
                }
            });
            
            grid.appendChild(cardElement);
        });
    }

    markEasy(cardId) {
        const card = this.appState.flashcards.find(c => c.id === cardId);
        if (card) {
            card.reviewed = true;
            this.appState.cardStats.easy++;
            this.appState.addXP(10);
            this.appState.saveToStorage();
            this.appState.showNotification('✅ ممتاز! تم إزالتها من المراجعة اليوم', 'success');
            this.updateStats();
        }
    }

    markHard(cardId) {
        const card = this.appState.flashcards.find(c => c.id === cardId);
        if (card) {
            card.reviewCount++;
            this.appState.cardStats.hard++;
            this.appState.addXP(5);
            this.appState.saveToStorage();
            this.appState.showNotification('📌 تم الاحتفاظ بها للمراجعة', 'success');
            this.updateStats();
        }
    }

    deleteCard(cardId) {
        this.appState.flashcards = this.appState.flashcards.filter(c => c.id !== cardId);
        this.appState.saveToStorage();
        this.appState.showNotification('تم حذف البطاقة');
        this.renderCards();
        this.updateStats();
    }

    clearAllCards() {
        if (confirm('هل أنت متأكد أنك تريد حذف جميع البطاقات؟')) {
            this.appState.flashcards = [];
            this.appState.saveToStorage();
            this.renderCards();
            this.updateStats();
        }
    }

    updateStats() {
        document.getElementById('total-cards').textContent = this.appState.flashcards.length;
        document.getElementById('cards-review-today').textContent = this.appState.flashcards.filter(c => !c.reviewed).length;
        document.getElementById('cards-mastered').textContent = this.appState.cardStats.easy;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// ==================== MEMORIZATION TOOL ====================
class MemorizationTool {
    constructor(appState) {
        this.appState = appState;
        this.setupEventListeners();
    }

    setupEventListeners() {
        document.getElementById('test-memory-btn').addEventListener('click', () => this.startTest());
        document.getElementById('submit-test-btn').addEventListener('click', () => this.submitTest());
        document.getElementById('cancel-test-btn').addEventListener('click', () => this.cancelTest());
    }

    startTest() {
        const text = document.getElementById('memorization-text').value.trim();
        if (!text) {
            this.appState.showNotification('الرجاء إدراج النص أولاً');
            return;
        }

        const words = text.split(/\s+/);
        if (words.length < 10) {
            this.appState.showNotification('الرجاء إدراج نص أطول (10 كلمات على الأقل)');
            return;
        }

        // Hide 30% of words
        const hiddenIndices = new Set();
        const numToHide = Math.ceil(words.length * 0.3);
        while (hiddenIndices.size < numToHide) {
            hiddenIndices.add(Math.floor(Math.random() * words.length));
        }

        const testDisplay = document.getElementById('test-display');
        testDisplay.innerHTML = '';

        words.forEach((word, index) => {
            if (hiddenIndices.has(index)) {
                const input = document.createElement('input');
                input.type = 'text';
                input.dataset.correctAnswer = word;
                input.placeholder = '____';
                input.className = 'px-2 py-1 bg-gray-700 border border-yellow-500 rounded text-center text-sm font-mono focus:outline-none focus:border-green-500 focus:ring-2 focus:ring-green-500/30 mx-1 text-white';
                testDisplay.appendChild(input);
            } else {
                const span = document.createElement('span');
                span.textContent = word + ' ';
                span.className = 'text-gray-400';
                testDisplay.appendChild(span);
            }
        });

        document.getElementById('memorization-text').parentElement.classList.add('hidden');
        document.getElementById('test-mode').classList.remove('hidden');
        document.getElementById('test-results').classList.add('hidden');
    }

    submitTest() {
        const inputs = document.querySelectorAll('#test-display input');
        let correct = 0;
        let incorrect = 0;

        inputs.forEach(input => {
            const userAnswer = input.value.trim();
            const correctAnswer = input.dataset.correctAnswer;
            const isCorrect = userAnswer.toLowerCase() === correctAnswer.toLowerCase();

            if (isCorrect) {
                correct++;
                input.classList.add('border-green-500');
                input.classList.remove('border-yellow-500');
            } else {
                incorrect++;
                input.classList.add('border-red-500');
                input.classList.remove('border-yellow-500');
                input.disabled = true;
            }
        });

        const percentage = Math.round((correct / inputs.length) * 100);
        const resultsDiv = document.getElementById('test-results');
        resultsDiv.innerHTML = `
            <div class="text-center">
                <div class="text-3xl font-bold mb-4">
                    <span style="color: ${percentage >= 80 ? '#39FF14' : percentage >= 60 ? '#FBBF24' : '#FF6B6B'}">
                        ${percentage}%
                    </span>
                </div>
                <div class="mb-4">
                    <div class="text-green-400">✅ صحيح: ${correct}</div>
                    <div class="text-red-400">❌ خاطئ: ${incorrect}</div>
                </div>
                <p class="text-gray-400 text-sm">
                    ${percentage >= 80 ? '🎉 ممتاز! تذكرك قوي جداً!' : percentage >= 60 ? '👍 جيد، استمر في المراجعة' : '📚 تحتاج لمراجعة أكثر'}
                </p>
            </div>
        `;
        resultsDiv.classList.remove('hidden');

        if (percentage >= 70) {
            this.appState.addXP(50);
        }
    }

    cancelTest() {
        document.getElementById('test-mode').classList.add('hidden');
        document.getElementById('memorization-text').parentElement.classList.remove('hidden');
        document.getElementById('test-results').classList.add('hidden');
    }
}

// ==================== WIRD TRACKER ====================
class WirdTracker {
    constructor(appState) {
        this.appState = appState;
        this.checkDailyReset();
        this.setupEventListeners();
        this.updateDisplay();
    }

    checkDailyReset() {
        const today = new Date().toDateString();
        if (this.appState.wirdDate !== today) {
            this.appState.wirdToday = {
                morning: false,
                evening: false,
                prayers: false,
                quran: false,
                mutoon: false
            };
            this.appState.wirdDate = today;
            this.appState.saveToStorage();
        }
    }

    setupEventListeners() {
        document.querySelectorAll('.wird-checkbox').forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                const wird = e.target.id.replace('wird-', '');
                this.toggleWird(wird);
            });
        });
    }

    toggleWird(wird) {
        this.appState.wirdToday[wird] = !this.appState.wirdToday[wird];
        this.appState.addXP(20);
        this.appState.updateStreak();
        this.appState.saveToStorage();
        this.updateDisplay();
        this.appState.showNotification('✅ +20 XP', 'success');
    }

    updateDisplay() {
        // Update checkboxes
        Object.keys(this.appState.wirdToday).forEach(key => {
            const checkbox = document.getElementById(`wird-${key}`);
            if (checkbox) checkbox.checked = this.appState.wirdToday[key];
        });

        // Update progress
        const completed = Object.values(this.appState.wirdToday).filter(v => v).length;
        const total = 5;
        const percentage = (completed / total) * 100;

        document.getElementById('wird-progress-text').textContent = `${completed}/${total}`;
        document.getElementById('wird-progress-bar').style.width = percentage + '%';
    }
}

// ==================== CHAT SYSTEM ====================
class ChatSystem {
    constructor(appState) {
        this.appState = appState;
        this.mockUsers = ['أحمد علي', 'فاطمة', 'محمود', 'نور', 'سارة'];
        this.currentChannel = 'general';
        this.onlineCount = Math.floor(Math.random() * 15) + 5;
        
        // PeerJS related
        this.peer = null;
        this.peerConns = [];
        this.p2pEnabled = false;

        this.setupEventListeners();
        this.generateMockMessages();
        this.simulateChat();
        this.setupPeerControls();
    }

    setupEventListeners() {
        document.querySelectorAll('.channel-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const channel = e.target.closest('.channel-btn').dataset.channel;
                this.switchChannel(channel);
            });
        });

        document.getElementById('send-message-btn').addEventListener('click', () => this.sendMessage());
        document.getElementById('message-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.sendMessage();
        });
    }

    setupPeerControls() {
        // Toggle enable/disable P2P
        const enableCheckbox = document.getElementById('enable-p2p');
        const peerStatusEl = document.getElementById('peer-status');
        const connectBtn = document.getElementById('connect-peer-btn');
        const connectInput = document.getElementById('connect-peer-id');

        enableCheckbox.addEventListener('change', (e) => {
            this.p2pEnabled = e.target.checked;
            if (this.p2pEnabled) {
                this.initPeer();
            } else {
                peerStatusEl.textContent = 'غير مفعل';
                peerStatusEl.classList.remove('text-green-400');
                peerStatusEl.classList.add('text-yellow-400');
                this.disconnectPeers();
            }
        });

        connectBtn.addEventListener('click', () => {
            const id = connectInput.value.trim();
            if (!id) return;
            this.connectToPeer(id);
        });
    }

    initPeer() {
        if (!window.Peer) {
            document.getElementById('peer-status').textContent = 'غير متاح (مكتبة مفقودة)';
            return;
        }

        try {
            // Create a new Peer; let server defaults apply (cloud PeerServer)
            this.peer = new Peer();

            this.peer.on('open', (id) => {
                document.getElementById('peer-status').textContent = `معرّفك: ${id}`;
                document.getElementById('peer-status').classList.remove('text-yellow-400');
                document.getElementById('peer-status').classList.add('text-green-400');
            });

            this.peer.on('connection', (conn) => {
                this.setupPeerConnection(conn);
            });

            this.peer.on('error', (err) => {
                console.error('Peer error', err);
                document.getElementById('peer-status').textContent = 'خطأ في P2P';
            });
        } catch (err) {
            console.error('Failed to init PeerJS', err);
            document.getElementById('peer-status').textContent = 'فشل تهيئة P2P';
        }
    }

    setupPeerConnection(conn) {
        // Avoid duplicates
        if (this.peerConns.find(c => c.peer === conn.peer)) return;

        this.peerConns.push(conn);
        conn.on('data', (data) => this.handlePeerData(data, conn));
        conn.on('close', () => {
            this.peerConns = this.peerConns.filter(c => c !== conn);
        });
    }

    connectToPeer(remoteId) {
        if (!this.peer) {
            this.initPeer();
        }
        try {
            const conn = this.peer.connect(remoteId, { reliable: true });
            conn.on('open', () => {
                this.setupPeerConnection(conn);
                // send brief intro
                conn.send({ type: 'intro', name: this.appState.userName });
                this.appState.showNotification('🔗 تم الاتصال بنجاح', 'success');
            });
            conn.on('error', (e) => console.error('Connection error', e));
        } catch (err) {
            console.error('connectToPeer failed', err);
            this.appState.showNotification('فشل الاتصال بالمستخدم');
        }
    }

    disconnectPeers() {
        if (this.peerConns.length) {
            this.peerConns.forEach(c => c.close && c.close());
            this.peerConns = [];
        }
        if (this.peer) {
            try { this.peer.disconnect(); this.peer.destroy(); } catch (e) {}
            this.peer = null;
        }
    }

    broadcastToPeers(payload) {
        if (!this.peerConns.length) return;
        this.peerConns.forEach(conn => {
            try { conn.send(payload); } catch (e) { console.error('broadcast failed', e); }
        });
    }

    handlePeerData(data, conn) {
        // Data format: { type: 'message'|'intro', channel, msg }
        if (!data) return;
        if (data.type === 'intro') {
            // optional: store peer name
            conn.peerName = data.name || conn.peer;
            return;
        }
        if (data.type === 'message' && data.channel && data.msg) {
            // push into appState and render
            this.appState.chatMessages[data.channel] = this.appState.chatMessages[data.channel] || [];
            this.appState.chatMessages[data.channel].push(data.msg);
            this.appState.saveToStorage();
            // If message belongs to current channel, render
            if (this.currentChannel === data.channel) this.renderMessages();
        }
    }

    switchChannel(channel) {
        this.currentChannel = channel;
        
        // Update active button
        document.querySelectorAll('.channel-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-channel="${channel}"]`).classList.add('active');

        // Update channel name
        const channelNames = {
            general: 'عام 🌍',
            sharia: 'طلب العلم 📖',
            school: 'المدرسة 🎓'
        };
        document.getElementById('current-channel-name').textContent = channelNames[channel];

        this.renderMessages();
    }

    generateMockMessages() {
        const mockConversations = {
            general: [
                { user: 'أحمد علي', text: 'السلام عليكم، كيف الحال؟', time: '10:30' },
                { user: 'فاطمة', text: 'وعليكم السلام ورحمة الله، تمام الحمد لله', time: '10:31' },
                { user: 'محمود', text: 'إن شاء الله الجميع بتمام الصحة والعافية 🙏', time: '10:32' }
            ],
            sharia: [
                { user: 'نور', text: 'هل أحد يريد مناقشة في الفقه الإسلامي؟', time: '11:00' },
                { user: 'سارة', text: 'نعم! أنا مهتمة بدراسة الفقه', time: '11:01' },
                { user: 'أحمد علي', text: 'يمكنني مساعدتك، أنا أدرس الفقه الحنفي', time: '11:02' }
            ],
            school: [
                { user: 'فاطمة', text: 'هل واجبات الرياضيات صعبة؟', time: '09:30' },
                { user: 'محمود', text: 'نعم، المسائل الأخيرة صعبة جداً', time: '09:31' },
                { user: 'نور', text: 'يمكنني شرح الحل لك 😊', time: '09:32' }
            ]
        };

        this.appState.chatMessages = mockConversations;
    }

    renderMessages() {
        const messagesArea = document.getElementById('messages-area');
        messagesArea.innerHTML = '';

        const messages = this.appState.chatMessages[this.currentChannel] || [];
        messages.forEach(msg => {
            const messageDiv = document.createElement('div');
            const isOwn = msg.user === 'أنت';
            messageDiv.className = `flex ${isOwn ? 'justify-end' : 'justify-start'}`;
            messageDiv.innerHTML = `
                <div class="message-bubble ${isOwn ? 'own' : 'other'} p-3 rounded-lg max-w-xs">
                    ${!isOwn ? `<div class="text-xs font-bold mb-1 text-gray-300">${msg.user}</div>` : ''}
                    <div>${msg.text}</div>
                    <div class="message-time">${msg.time}</div>
                </div>
            `;
            messagesArea.appendChild(messageDiv);
        });

        messagesArea.scrollTop = messagesArea.scrollHeight;
    }

    sendMessage() {
        const input = document.getElementById('message-input');
        const message = input.value.trim();

        if (!message) return;

        const now = new Date();
        const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

        const msgObject = {
            user: 'أنت',
            text: message,
            time: time
        };

        this.appState.chatMessages[this.currentChannel].push(msgObject);
        this.appState.saveToStorage();
        input.value = '';
        this.renderMessages();

        // Broadcast to connected peers if P2P enabled
        if (this.p2pEnabled && this.peerConns.length) {
            this.broadcastToPeers({ type: 'message', channel: this.currentChannel, msg: msgObject });
        } else {
            // Simulate response only if local/mock
            setTimeout(() => this.generateResponse(), 1500 + Math.random() * 1500);
        }
    }

    generateResponse() {
        const responses = {
            general: [
                'ماشي يا أستاذ 👍',
                'متفق معك 100%',
                'نعم، صحيح جداً',
                'الحمد لله دائماً'
            ],
            sharia: [
                'نقطة ذهبية جداً!',
                'هذا موافق للشرع إن شاء الله',
                'جزاك الله خيراً على هذا الشرح',
                'نعم، فهمت الآن'
            ],
            school: [
                'أنا أيضاً أفكر فيها',
                'يمكنك محاولة هذا الحل',
                'يا سلام على الحل ده',
                'نعم، أنا متفق معك'
            ]
        };

        const user = this.mockUsers[Math.floor(Math.random() * this.mockUsers.length)];
        const response = responses[this.currentChannel][Math.floor(Math.random() * responses[this.currentChannel].length)];
        
        const now = new Date();
        const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

        this.appState.chatMessages[this.currentChannel].push({
            user: user,
            text: response,
            time: time
        });

        this.appState.saveToStorage();
        this.renderMessages();
    }

    simulateChat() {
        setInterval(() => {
            if (Math.random() > 0.7) {
                this.onlineCount = Math.floor(Math.random() * 15) + 5;
                document.getElementById('online-count').textContent = this.onlineCount;
            }
        }, 5000);
    }
}

// ==================== GAMIFICATION SYSTEM ====================
class GamificationSystem {
    constructor(appState) {
        this.appState = appState;
        this.levelTitles = [
            'طالب مبتدئ',
            'مجتهد',
            'باحث',
            'فقيه',
            'عالِم',
            'حكيم',
            'معلم',
            'إمام',
            'شيخ',
            'إمام أعظم'
        ];
        
        this.updateDisplay();
    }

    updateDisplay() {
        const xp = this.appState.xp;
        const level = this.appState.level;
        const nextLevelXP = level * 1000;
        const currentLevelXP = (level - 1) * 1000;
        const xpInCurrentLevel = xp - currentLevelXP;
        const xpNeededForNextLevel = nextLevelXP - currentLevelXP;
        const progress = (xpInCurrentLevel / xpNeededForNextLevel) * 100;

        // Update top profile
        const title = this.levelTitles[Math.min(level - 1, this.levelTitles.length - 1)];
        document.getElementById('profile-title').textContent = title;
        document.getElementById('profile-level').textContent = `المستوى ${level}`;
        document.getElementById('profile-name-sidebar').textContent = title;
        document.getElementById('profile-xp').textContent = xp;
        document.getElementById('profile-xp-sidebar').textContent = xpInCurrentLevel;
        document.getElementById('profile-xp-next-sidebar').textContent = xpNeededForNextLevel;
        document.getElementById('profile-xp-bar-sidebar').style.width = progress + '%';
        document.getElementById('profile-streak').textContent = this.appState.streak;
        document.getElementById('profile-avatar').textContent = title.charAt(0);

        // Update gamification tab
        document.getElementById('gam-level').textContent = level;
        document.getElementById('gam-xp').textContent = xp;
        document.getElementById('gam-streak').textContent = this.appState.streak;
        document.getElementById('gam-rank').textContent = this.getRank();
        
        document.getElementById('xp-progress-text').textContent = `${xpInCurrentLevel} / ${xpNeededForNextLevel} XP`;
        document.getElementById('next-level-title').textContent = `المستوى التالي: ${this.levelTitles[Math.min(level, this.levelTitles.length - 1)]}`;
        document.getElementById('xp-progress-fill').style.width = progress + '%';

        this.updateLeaderboard();
    }

    updateLeaderboard() {
        // Simulate leaderboard updates
        this.appState.leaderboard.forEach(entry => {
            if (Math.random() > 0.9) {
                entry.xp += Math.floor(Math.random() * 50);
            }
        });

        // Add user to leaderboard
        const userEntry = {
            name: this.levelTitles[Math.min(this.appState.level - 1, this.levelTitles.length - 1)],
            xp: this.appState.xp,
            level: this.appState.level,
            sessions: this.appState.pomodoroStats.totalSessions
        };

        let leaderboardWithUser = this.appState.leaderboard.map(entry => ({ ...entry }));
        const userIndex = leaderboardWithUser.findIndex(entry => entry.name === userEntry.name && entry.xp === userEntry.xp);
        
        if (userIndex === -1) {
            leaderboardWithUser.push(userEntry);
        }

        leaderboardWithUser.sort((a, b) => b.xp - a.xp);
        leaderboardWithUser = leaderboardWithUser.slice(0, 10);

        const tbody = document.getElementById('leaderboard-body');
        tbody.innerHTML = '';

        leaderboardWithUser.forEach((entry, index) => {
            const row = document.createElement('tr');
            const isUser = entry.xp === this.appState.xp && entry.level === this.appState.level;
            row.className = `border-b border-gray-700 hover:bg-gray-800/50 transition-all ${isUser ? 'leaderboard-row user-row' : 'leaderboard-row'}`;
            row.innerHTML = `
                <td class="py-3 px-4 text-center">
                    <span class="font-bold">
                        ${index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : '#' + (index + 1)}
                    </span>
                </td>
                <td class="py-3 px-4">${entry.name}${isUser ? ' (أنت)' : ''}</td>
                <td class="py-3 px-4 text-center">
                    <span class="inline-block px-2 py-1 rounded text-xs font-bold" style="background-color: #10B981; color: white;">
                        ${entry.level}
                    </span>
                </td>
                <td class="py-3 px-4 text-center text-green-400 font-bold">${entry.xp}</td>
                <td class="py-3 px-4 text-center text-gray-400">${entry.sessions}</td>
            `;
            tbody.appendChild(row);
        });
    }

    getRank() {
        const leaderboard = this.appState.leaderboard.sort((a, b) => b.xp - a.xp);
        const rank = leaderboard.findIndex(entry => entry.xp <= this.appState.xp) + 1;
        return rank || leaderboard.length + 1;
    }
}

// ==================== NOTES MANAGER ====================
class NotesManager {
    constructor(appState) {
        this.appState = appState;
        this.setupEventListeners();
        this.loadNotes();
    }

    setupEventListeners() {
        const textarea = document.getElementById('notes-textarea');
        textarea.addEventListener('input', () => this.autoSave());
        
        document.getElementById('clear-notes-btn').addEventListener('click', () => this.clearNotes());
        document.getElementById('export-btn').addEventListener('click', () => this.exportData());
        document.getElementById('import-btn').addEventListener('change', (e) => this.importData(e));
    }

    loadNotes() {
        document.getElementById('notes-textarea').value = this.appState.notes || '';
    }

    autoSave() {
        const content = document.getElementById('notes-textarea').value;
        this.appState.notes = content;
        this.appState.saveToStorage();
        
        // Update save time
        const now = new Date();
        const timeString = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        document.getElementById('last-save-time').textContent = timeString;
    }

    clearNotes() {
        if (confirm('هل أنت متأكد من حذف جميع الملاحظات؟')) {
            this.appState.notes = '';
            document.getElementById('notes-textarea').value = '';
            this.appState.saveToStorage();
            this.appState.showNotification('تم حذف الملاحظات');
        }
    }

    exportData() {
        const dataToExport = {
            timestamp: new Date().toISOString(),
            ...this.appState
        };

        const dataStr = JSON.stringify(dataToExport, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `study-hub-backup-${new Date().toISOString().slice(0, 10)}.json`;
        link.click();
        URL.revokeObjectURL(url);
        
        this.appState.showNotification('✅ تم تصدير البيانات بنجاح', 'success');
        
        // Update data size
        const sizeInKB = (dataStr.length / 1024).toFixed(2);
        document.getElementById('data-size').textContent = sizeInKB + ' KB';
    }

    importData(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importedData = JSON.parse(e.target.result);
                
                // Restore all data
                Object.assign(this.appState, importedData);
                this.appState.saveToStorage();
                
                this.appState.showNotification('✅ تم استيراد البيانات بنجاح', 'success');
                
                // Refresh all displays
                this.loadNotes();
                if (window.pomodoroTimer) pomodoroTimer.updateStats();
                if (window.gamificationSystem) gamificationSystem.updateDisplay();
                if (window.flashcardManager) flashcardManager.renderCards();
                if (window.wirdTracker) wirdTracker.updateDisplay();
            } catch (error) {
                this.appState.showNotification('❌ خطأ في قراءة الملف');
                console.error(error);
            }
        };
        reader.readAsText(file);
        
        // Reset file input
        event.target.value = '';
    }
}

// ==================== TAB NAVIGATION ====================
function setupTabNavigation() {
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tabName = btn.dataset.tab;
            
            // Hide all tabs
            document.querySelectorAll('.tab-content').forEach(tab => {
                tab.classList.add('hidden');
            });
            
            // Show selected tab
            document.getElementById(`${tabName}-tab`).classList.remove('hidden');
            
            // Update active button
            document.querySelectorAll('.nav-btn').forEach(b => {
                b.classList.remove('active');
            });
            btn.classList.add('active');
        });
    });
    
    // Set default active tab
    document.querySelector('[data-tab="focus"]').classList.add('active');
}

// ==================== SHARIA SUBTAB NAVIGATION ====================
function setupShariaSubtabs() {
    document.querySelectorAll('.sharia-subtab').forEach(btn => {
        btn.addEventListener('click', () => {
            const subtabName = btn.dataset.sharia;
            
            // Hide all subtabs
            document.querySelectorAll('.sharia-subtab-content').forEach(tab => {
                tab.classList.add('hidden');
            });
            
            // Show selected subtab
            document.getElementById(`sharia-${subtabName}`).classList.remove('hidden');
            
            // Update active button
            document.querySelectorAll('.sharia-subtab').forEach(b => {
                b.classList.remove('active');
            });
            btn.classList.add('active');
        });
    });
    
    // Set default active subtab
    document.querySelector('[data-sharia="memorization"]').classList.add('active');
}

// ==================== INITIALIZE APP ====================
let appState, pomodoroTimer, flashcardManager, memorizationTool, wirdTracker, chatSystem, gamificationSystem, notesManager;

document.addEventListener('DOMContentLoaded', () => {
    // Initialize app state
    appState = new AppState();
    
    // Initialize all modules
    pomodoroTimer = new PomodoroTimer(appState);
    flashcardManager = new FlashcardManager(appState);
    memorizationTool = new MemorizationTool(appState);
    wirdTracker = new WirdTracker(appState);
    chatSystem = new ChatSystem(appState);
    gamificationSystem = new GamificationSystem(appState);
    notesManager = new NotesManager(appState);
    
    // Setup navigation
    setupTabNavigation();
    setupShariaSubtabs();

    // Initialize Mentor and Skill Tree
    initMentor();
    renderShariaSkillTree();
    
    // Initialize chat display
    chatSystem.renderMessages();
    chatSystem.switchChannel('general');
    
    // Initialize flashcard and stats displays
    flashcardManager.updateStats();
    pomodoroTimer.updateStats();
    
    // Initial timer display
    pomodoroTimer.updateDisplay();
    
    // Setup global function for flashcard interaction
    window.flashcardManager = flashcardManager;
    window.toggleWird = (element, wird) => {
        const checkbox = element.querySelector('.wird-checkbox');
        checkbox.checked = !checkbox.checked;
        wirdTracker.toggleWird(wird);
    };
    
    // Show welcome message
    appState.showNotification('🌙 أهلاً بك في مركز الدراسة الإسلامية والأكاديمية!', 'success');
    
    // Update data size
    const dataStr = JSON.stringify(appState);
    const sizeInKB = (dataStr.length / 1024).toFixed(2);
    document.getElementById('data-size').textContent = sizeInKB + ' KB';
    
    console.log('✅ تم تحميل التطبيق بنجاح');
});

// ==================== SERVICE WORKER (For offline support - optional) ====================
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        // Service worker registration can be added here for offline support
    });
}