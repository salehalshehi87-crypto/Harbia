// --- Configuration & Data ---

// Define role permissions (which views they can see)
const rolePermissions = {
    system_admin: ['dashboard', 'members', 'events', 'reports', 'fund', 'users'],
    admin: ['dashboard', 'members', 'events', 'reports', 'fund'],
    data_entry: ['members', 'events']
};

let usersData = [
    {
        id: 1,
        title: 'مدير النظام',
        username: 'admin',
        password: 'admin',
        role: 'system_admin'
    },
    {
        id: 2,
        title: 'إداري',
        username: 'supervisor',
        password: 'super',
        role: 'admin'
    },
    {
        id: 3,
        title: 'مدخل بيانات',
        username: 'data',
        password: 'data',
        role: 'data_entry'
    }
];

// Define the menu items
const menuItems = [
    { id: 'dashboard', icon: 'fa-chart-line', text: 'لوحة التحكم', viewId: 'view-dashboard' },
    { id: 'members', icon: 'fa-users', text: 'إدارة الأعضاء', viewId: 'view-members' },
    { id: 'events', icon: 'fa-calendar-days', text: 'إدارة الاحتفالات', viewId: 'view-events' },
    { id: 'reports', icon: 'fa-file-lines', text: 'التقارير', viewId: 'view-reports' },
    { id: 'fund', icon: 'fa-vault', text: 'الصندوق', viewId: 'view-fund' },
    { id: 'users', icon: 'fa-users-cog', text: 'إدارة المستخدمين', viewId: 'view-users' }
];

// System Data (Mock State)
let systemData = {
    categories: [
        { name: 'شاعر', startNumber: 100 },
        { name: 'طبل', startNumber: 200 },
        { name: 'رزيف', startNumber: 300 },
        { name: 'يويل', startNumber: 400 }
    ],
    eventTypes: ['عرس', 'حفل', 'مشاركة'],
    regions: [
        { id: 1, name: 'أبوظبي', amount: 50 },
        { id: 2, name: 'دبي', amount: 50 },
        { id: 3, name: 'الشارقة', amount: 50 },
        { id: 4, name: 'عجمان', amount: 50 },
        { id: 5, name: 'أم القيوين', amount: 50 },
        { id: 6, name: 'رأس الخيمة', amount: 50 },
        { id: 7, name: 'الفجيرة', amount: 50 }
    ]
};

// دالة مساعدة للحصول على اسم الفئة (تتعامل مع الشكلين القديم والجديد)
function getCategoryName(cat) {
    if (!cat) return '';
    if (typeof cat === 'string') return cat;
    return cat.name || '';
}
function getCategoryStart(cat) {
    if (!cat) return 0;
    if (typeof cat === 'string') return 0;
    return cat.startNumber || 0;
}
// حساب رقم عضوية تسلسلي حسب الفئة
function getNextMemberNumberForCategory(categoryId) {
    const cat = systemData.categories[categoryId];
    const start = getCategoryStart(cat);
    if (!start) return null;
    // نحسب كم عضو موجود في نفس الفئة
    const countInCategory = membersData.filter(m => m.categoryId === categoryId).length;
    return start + countInCategory;
}

let membersData = [
    {
        id: 1001,
        name: 'أحمد محمد عبدالله',
        phone: '98765432',
        categoryId: 0,
        regionId: 1,
        joinDate: '2023-05-12',
        photo: 'https://ui-avatars.com/api/?name=Ahmed&background=0D8ABC&color=fff',
        attachments: true
    },
    {
        id: 1002,
        name: 'خالد سعيد الرئيسي',
        phone: '91234567',
        categoryId: 1,
        regionId: 2,
        joinDate: '2023-08-20',
        photo: 'https://ui-avatars.com/api/?name=Khalid&background=20c997&color=fff',
        attachments: false
    }
];

let eventsData = [
    {
        id: 2001,
        typeId: 0,
        regionId: 1,
        date: '2023-11-15',
        totalBudget: 1500,
        attendeesCount: 2,
        selectedMembers: [1001, 1002],
        expenses: [
            { desc: 'حجز القاعة', amount: 300 }
        ],
        auditTransactions: []
    }
];

let currentUser = null;
let initialFundBalance = 0; // رصيد افتتاحي — يبدأ صفر ويُحدَّث من شاشة الصندوق
let fundTransactions = [];

// ═══════════════════════════════════════════════════════════════════
// 📝 سجل التدقيق (Audit Log) — يُسجِّل كل الإجراءات المهمة
// ═══════════════════════════════════════════════════════════════════
let auditLog = []; // كل إدخال: { id, timestamp, username, userTitle, role, category, action, details }

/**
 * تسجيل إجراء جديد في السجل
 * @param {string} category - تصنيف الإجراء (auth, member, event, fund, user, settings, system)
 * @param {string} action   - وصف موجز للإجراء
 * @param {string} details  - تفاصيل اختيارية (اسم العنصر، المبلغ، إلخ)
 */
function logAction(category, action, details = '') {
    try {
        const user = (typeof currentUser !== 'undefined' && currentUser) ? currentUser : null;
        auditLog.unshift({
            id: Date.now() + Math.random().toString(36).slice(2, 6),
            timestamp: new Date().toISOString(),
            username: user ? user.username : 'system',
            userTitle: user ? user.title : 'النظام',
            role: user ? user.role : 'system',
            category: category,
            action: action,
            details: details
        });
        // قص السجل إذا تجاوز 5000 إدخال (نحتفظ بالأحدث)
        if (auditLog.length > 5000) auditLog.length = 5000;
        if (typeof scheduleSave === 'function') scheduleSave();
        // إعادة العرض إن كانت الصفحة مفتوحة
        if (typeof renderAuditLog === 'function') {
            const view = document.getElementById('view-users');
            if (view && !view.classList.contains('hidden')) renderAuditLog();
        }
    } catch (err) {
        console.warn('فشل تسجيل الإجراء في سجل التدقيق:', err);
    }
}

// ═══════════════════════════════════════════════════════════════════
// 💾 طبقة الحفظ التلقائي (IndexedDB Persistence)
// ═══════════════════════════════════════════════════════════════════
// IndexedDB يدعم مئات الميجابايت (وأحياناً عدة جيجا) من البيانات
// مع نسخ احتياطي/استيراد كملفات JSON خارج المتصفح
const STORAGE_KEY     = 'dibba_band_data_v1';   // مفتاح localStorage القديم (للترحيل)
const IDB_DB_NAME     = 'dibba_band_db';
const IDB_DB_VERSION  = 1;
const IDB_STORE_NAME  = 'appData';
const IDB_RECORD_KEY  = 'state';
let _idbInstance = null;
let _saveTimer   = null;
let _saveStatus  = 'idle';

/** فتح اتصال مع IndexedDB (مرة واحدة) */
function _openIDB() {
    if (_idbInstance) return Promise.resolve(_idbInstance);
    return new Promise((resolve, reject) => {
        if (!('indexedDB' in window)) {
            reject(new Error('متصفحك لا يدعم IndexedDB'));
            return;
        }
        const req = indexedDB.open(IDB_DB_NAME, IDB_DB_VERSION);
        req.onupgradeneeded = (e) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains(IDB_STORE_NAME)) {
                db.createObjectStore(IDB_STORE_NAME);
            }
        };
        req.onsuccess = (e) => {
            _idbInstance = e.target.result;
            // معالجة الإغلاق المفاجئ (مثلاً من علامة تبويب أخرى)
            _idbInstance.onversionchange = () => { try { _idbInstance.close(); } catch(_){} _idbInstance = null; };
            resolve(_idbInstance);
        };
        req.onerror = (e) => reject(e.target.error || new Error('IDB open failed'));
        req.onblocked = () => reject(new Error('IDB blocked by other tab'));
    });
}

/** قراءة سجل من IDB */
function _idbGet() {
    return _openIDB().then(db => new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE_NAME, 'readonly');
        const store = tx.objectStore(IDB_STORE_NAME);
        const req = store.get(IDB_RECORD_KEY);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = (e) => reject(e.target.error);
    }));
}

/** كتابة سجل إلى IDB */
function _idbPut(value) {
    return _openIDB().then(db => new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE_NAME, 'readwrite');
        const store = tx.objectStore(IDB_STORE_NAME);
        const req = store.put(value, IDB_RECORD_KEY);
        req.onsuccess = () => resolve(true);
        req.onerror = (e) => reject(e.target.error);
        tx.onerror = (e) => reject(e.target.error);
    }));
}

/** مسح كل البيانات من IDB */
function _idbClear() {
    return _openIDB().then(db => new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE_NAME, 'readwrite');
        const store = tx.objectStore(IDB_STORE_NAME);
        const req = store.delete(IDB_RECORD_KEY);
        req.onsuccess = () => resolve(true);
        req.onerror = (e) => reject(e.target.error);
    }));
}

/** بناء كائن البيانات الكامل */
function _buildPayload() {
    return {
        version: 2,
        savedAt: new Date().toISOString(),
        usersData,
        systemData,
        membersData,
        eventsData,
        initialFundBalance,
        fundTransactions,
        auditLog
    };
}

/** تطبيق البيانات المحمّلة على متغيرات التطبيق */
function _applyLoadedData(data) {
    if (!data || typeof data !== 'object') return false;
    if (Array.isArray(data.usersData))                usersData         = data.usersData;
    if (data.systemData && typeof data.systemData === 'object') systemData = data.systemData;
    if (Array.isArray(data.membersData))              membersData       = data.membersData;
    if (Array.isArray(data.eventsData))               eventsData        = data.eventsData;
    if (typeof data.initialFundBalance === 'number')  initialFundBalance = data.initialFundBalance;
    if (Array.isArray(data.fundTransactions))         fundTransactions  = data.fundTransactions;
    if (Array.isArray(data.auditLog))                 auditLog          = data.auditLog;
    return true;
}

/** حفظ كل بيانات التطبيق (IDB أولاً، ثم localStorage احتياطياً) */
async function saveAllData() {
    const payload = _buildPayload();
    try {
        await _idbPut(payload);
        _showSaveStatus('saved');
        return true;
    } catch (idbErr) {
        console.warn('فشل الكتابة في IndexedDB، محاولة localStorage:', idbErr);
        // احتياطي: جرّب localStorage (للبيانات الصغيرة فقط)
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
            _showSaveStatus('saved');
            return true;
        } catch (lsErr) {
            console.error('فشل الحفظ نهائياً:', idbErr, lsErr);
            _showSaveStatus('error');
            const isQuota = (idbErr && idbErr.name === 'QuotaExceededError') ||
                            (lsErr && (lsErr.name === 'QuotaExceededError' || lsErr.code === 22));
            if (isQuota) {
                alert('⚠ امتلأت ذاكرة التخزين.\nيُنصح بتصدير نسخة احتياطية (JSON) ثم تقليل حجم الصور المرفقة.');
            }
            return false;
        }
    }
}

/** تحميل البيانات المحفوظة (IDB، ثم ترحيل من localStorage إن وُجد) */
async function loadAllData() {
    try {
        let data = null;
        // 1) جرّب IDB أولاً
        try {
            data = await _idbGet();
        } catch (err) {
            console.warn('فشل قراءة IndexedDB:', err);
        }
        
        // 2) إذا لم يوجد سجل في IDB، تحقق من localStorage القديم وقم بالترحيل
        if (!data) {
            try {
                const raw = localStorage.getItem(STORAGE_KEY);
                if (raw) {
                    const legacy = JSON.parse(raw);
                    if (legacy && typeof legacy === 'object') {
                        console.log('🔄 ترحيل البيانات من localStorage إلى IndexedDB...');
                        _applyLoadedData(legacy);
                        // كتابة إلى IDB ثم تنظيف localStorage
                        try {
                            await _idbPut(_buildPayload());
                            localStorage.removeItem(STORAGE_KEY);
                            console.log('✓ اكتمل الترحيل بنجاح');
                        } catch(migErr) {
                            console.warn('فشل الترحيل، البيانات موجودة في الذاكرة:', migErr);
                        }
                        return true;
                    }
                }
            } catch (err) {
                console.error('فشل قراءة localStorage القديم:', err);
            }
        }
        
        // 3) تطبيق البيانات إن وُجدت
        if (data) {
            _applyLoadedData(data);
            console.log('✓ تم تحميل البيانات (آخر حفظ:', data.savedAt, ')');
            return true;
        }
        
        console.log('ℹ تشغيل أول مرة — استخدام البيانات الافتراضية');
        return false;
    } catch (err) {
        console.error('فشل تحميل البيانات:', err);
        return false;
    }
}

/** جدولة حفظ مؤجل (debounce) */
function scheduleSave() {
    _showSaveStatus('saving');
    if (_saveTimer) clearTimeout(_saveTimer);
    _saveTimer = setTimeout(() => {
        saveAllData();   // async — لن نُنتظره
        _saveTimer = null;
    }, 350);
}

/** عرض حالة الحفظ في الشريط العلوي */
function _showSaveStatus(status) {
    _saveStatus = status;
    const el = document.getElementById('save-status-indicator');
    if (!el) return;
    const map = {
        saving: { txt: 'جاري الحفظ...', cls: 'saving', icon: 'fa-spinner fa-spin' },
        saved:  { txt: 'تم الحفظ',       cls: 'saved',  icon: 'fa-circle-check' },
        error:  { txt: 'خطأ في الحفظ',   cls: 'error',  icon: 'fa-triangle-exclamation' },
        idle:   { txt: 'البيانات محفوظة', cls: 'idle',   icon: 'fa-database' }
    };
    const info = map[status] || map.idle;
    el.className = 'save-status-indicator ' + info.cls;
    el.innerHTML = `<i class="fa-solid ${info.icon}"></i><span>${info.txt}</span>`;
    if (status === 'saved') {
        clearTimeout(el._fadeTimer);
        el._fadeTimer = setTimeout(() => {
            if (_saveStatus === 'saved') _showSaveStatus('idle');
        }, 1800);
    }
}

/** تصدير جميع البيانات كملف JSON (نسخة احتياطية خارج المتصفح) */
window.exportAllData = async function() {
    try {
        // حفظ التغييرات المعلقة أولاً
        if (_saveTimer) { clearTimeout(_saveTimer); _saveTimer = null; await saveAllData(); }
        const payload = { ..._buildPayload(), exportedAt: new Date().toISOString() };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
        a.href = url;
        a.download = `dibba_backup_${stamp}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    } catch (err) {
        alert('فشل تصدير البيانات: ' + err.message);
    }
};

/** استيراد البيانات من ملف JSON */
window.importAllData = function(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const data = JSON.parse(e.target.result);
            if (!data || typeof data !== 'object') throw new Error('ملف غير صالح');
            if (!confirm('سيتم استبدال جميع البيانات الحالية بالبيانات المستوردة.\nهل أنت متأكد من المتابعة؟')) return;
            _applyLoadedData(data);
            await saveAllData();
            alert('✓ تم استيراد البيانات بنجاح. سيتم إعادة تحميل الصفحة.');
            location.reload();
        } catch (err) {
            alert('فشل استيراد البيانات: ' + err.message);
        }
    };
    reader.readAsText(file, 'utf-8');
};

/** مسح جميع البيانات وإعادة ضبط التطبيق */
window.resetAllData = async function() {
    if (!confirm('⚠ تحذير شديد!\n\nسيتم حذف جميع البيانات المحفوظة بشكل نهائي:\n• الأعضاء\n• المناسبات\n• الصندوق\n• المستخدمين\n• إعدادات النظام\n\nهل أنت متأكد تماماً؟')) return;
    if (!confirm('تأكيد ثانٍ: هل تريد فعلاً حذف كل البيانات؟ لا يمكن التراجع.')) return;
    try {
        try { await _idbClear(); } catch(_) {}
        try { localStorage.removeItem(STORAGE_KEY); } catch(_) {}
        try { localStorage.removeItem('dibba_session'); } catch(_) {}
        alert('تم حذف جميع البيانات. سيتم إعادة تحميل الصفحة.');
        location.reload();
    } catch (err) {
        alert('فشل المسح: ' + err.message);
    }
};

/** عرض إحصائيات التخزين (للمراقبة) */
window.getStorageInfo = async function() {
    try {
        if (navigator.storage && navigator.storage.estimate) {
            const est = await navigator.storage.estimate();
            const usedMB = (est.usage / (1024*1024)).toFixed(2);
            const quotaMB = (est.quota / (1024*1024)).toFixed(0);
            const pct = ((est.usage / est.quota) * 100).toFixed(1);
            const msg = `📊 إحصائيات التخزين:\n\n• المستخدم: ${usedMB} ميجابايت\n• المتاح: ${quotaMB} ميجابايت\n• النسبة: ${pct}%`;
            alert(msg);
            return est;
        } else {
            alert('متصفحك لا يدعم استعلام إحصائيات التخزين.');
        }
    } catch (err) {
        alert('فشل القراءة: ' + err.message);
    }
};

// ── بدء التشغيل: تحميل البيانات بشكل غير متزامن ──
// المتغير _bootReady يُمكِّن باقي الكود من انتظار اكتمال التحميل
const _bootReady = loadAllData()
    .then(() => {
        // إعادة عرض الواجهات المحمّلة بالبيانات الجديدة
        // (هذه الدوال معرّفة لاحقاً في الملف، .then تُنفَّذ بعد اكتمال السكربت)
        try { if (typeof renderMembers === 'function')      renderMembers(); } catch(_){}
        try { if (typeof renderEvents === 'function')       renderEvents(); } catch(_){}
        try { if (typeof renderUsers === 'function')        renderUsers(); } catch(_){}
        try { if (typeof renderFund === 'function')         renderFund(); } catch(_){}
        try { if (typeof renderSettings === 'function')     renderSettings(); } catch(_){}
        try { if (typeof updateDashboardStats === 'function') updateDashboardStats(); } catch(_){}
        return true;
    })
    .catch(err => { console.error('Boot load failed:', err); return false; });

// ── شبكة أمان: حفظ نهائي قبل إغلاق الصفحة ──
window.addEventListener('beforeunload', () => {
    if (_saveTimer) {
        clearTimeout(_saveTimer);
        // لا يمكن استخدام async هنا — استدعاء مباشر (قد يفشل أحياناً، لكنه أفضل من لا شيء)
        saveAllData();
    }
});

// ── حفظ احتياطي عند فقدان رؤية الصفحة (مفيد على الجوال) ──
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && _saveTimer) {
        clearTimeout(_saveTimer);
        saveAllData();
        _saveTimer = null;
    }
});

// --- DOM Elements ---
const loginScreen = document.getElementById('login-screen');
const appShell = document.getElementById('app-shell');
const loginForm = document.getElementById('login-form');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const navList = document.getElementById('nav-list');
const logoutBtn = document.getElementById('logout-btn');
const userRoleBadge = document.getElementById('user-role-badge');
const welcomeName = document.getElementById('welcome-name');
const currentPageTitle = document.getElementById('current-page-title');

// Mobile menu elements
const menuToggle = document.querySelector('.menu-toggle');
const sidebar = document.querySelector('.sidebar');

// --- Functions ---

/**
 * Handle Login Submission
 */
loginForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const user = usernameInput.value.trim();
    const pass = passwordInput.value.trim();

    // Check against usersData
    let matchedUser = usersData.find(u => u.username === user && u.password === pass);

    if (matchedUser) {
        login(matchedUser);
    } else {
        alert('اسم المستخدم أو كلمة المرور غير صحيحة. يرجى تجربة الحسابات التجريبية الموضحة في الشاشة.');
    }
});

/**
 * Login Logic
 */
function login(user) {
    currentUser = user;
    
    // تسجيل في سجل التدقيق
    logAction('auth', 'تسجيل دخول', `المستخدم: ${user.username}`);
    
    // حفظ الجلسة في localStorage للبقاء على تسجيل الدخول عند تحديث الصفحة
    try {
        localStorage.setItem('dibba_session', JSON.stringify({
            username: user.username,
            loginTime: Date.now()
        }));
    } catch (e) { console.warn('لا يمكن حفظ الجلسة:', e); }
    
    // Update UI Elements
    if (userRoleBadge) userRoleBadge.textContent = user.title;
    if (welcomeName) welcomeName.textContent = `مرحباً، ${user.title}`;
    
    // Build Navigation based on role permissions
    const allowedViews = rolePermissions[user.role] || [];
    buildNavigation(allowedViews);
    
    // Switch screens with small delay for animation
    setTimeout(() => {
        loginScreen.classList.remove('active');
        appShell.classList.add('active');
        // Clear password
        passwordInput.value = '';
        
        // --- NEW: Restricted visibility for Admin role ---
        const configSection = document.getElementById('system-config-section');
        if (configSection) {
            if (user.role === 'system_admin') {
                configSection.classList.remove('hidden');
            } else {
                configSection.classList.add('hidden');
            }
        }
        
        // إظهار/إخفاء سجل التدقيق حسب الصلاحية
        if (typeof _toggleAuditLogVisibility === 'function') _toggleAuditLogVisibility();

        // Trigger initial stats update
        updateDashboardStats();
    }, 400);
}

// استعادة الجلسة تلقائياً عند تحميل الصفحة (تنتظر تحميل البيانات من IndexedDB أولاً)
(async function restoreSession() {
    try {
        await _bootReady;  // انتظار اكتمال تحميل البيانات
        const sessionRaw = localStorage.getItem('dibba_session');
        if (!sessionRaw) return;
        const session = JSON.parse(sessionRaw);
        if (!session || !session.username) return;
        
        // الجلسة صالحة لمدة 7 أيام
        const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;
        if (Date.now() - (session.loginTime || 0) > SEVEN_DAYS) {
            localStorage.removeItem('dibba_session');
            return;
        }
        
        // العثور على المستخدم المسجل من جدول المستخدمين
        const matched = usersData.find(u => u.username === session.username);
        if (matched) {
            // استعادة مباشرة بدون تأخير الأنيميشن
            currentUser = matched;
            if (userRoleBadge) userRoleBadge.textContent = matched.title;
            if (welcomeName) welcomeName.textContent = `مرحباً، ${matched.title}`;
            const allowedViews = rolePermissions[matched.role] || [];
            buildNavigation(allowedViews);
            loginScreen.classList.remove('active');
            appShell.classList.add('active');
            const configSection = document.getElementById('system-config-section');
            if (configSection) {
                configSection.classList.toggle('hidden', matched.role !== 'system_admin');
            }
            updateDashboardStats();
            // إظهار/إخفاء سجل التدقيق حسب الصلاحية المستردة
            if (typeof _toggleAuditLogVisibility === 'function') _toggleAuditLogVisibility();
        }
    } catch (e) {
        console.warn('تعذّرت استعادة الجلسة:', e);
    }
})();

/**
 * Build Sidebar Navigation
 */
function buildNavigation(allowedIds) {
    if (!navList) return;
    
    navList.innerHTML = ''; // Clear default
    let firstLi = null;

    menuItems.forEach(item => {
        if (allowedIds.includes(item.id)) {
            const li = document.createElement('li');
            li.className = 'nav-item';
            li.dataset.target = item.viewId;
            li.dataset.title = item.text;
            
            li.innerHTML = `
                <i class="fa-solid ${item.icon}"></i>
                <span>${item.text}</span>
            `;

            li.addEventListener('click', () => {
                switchView(li);
                // Close sidebar on mobile
                if (window.innerWidth <= 768) {
                    sidebar.classList.remove('open');
                }
            });

            navList.appendChild(li);
            if (!firstLi) firstLi = li;
        }
    });

    // Auto select first allowed view
    if (firstLi) {
        setTimeout(() => switchView(firstLi), 50);
    }
}

/**
 * Switch View sections
 */
function switchView(navElement) {
    // Remove active class from all nav items
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    
    // Add active class to clicked
    navElement.classList.add('active');

    // Update page title
    if (currentPageTitle) {
        currentPageTitle.textContent = navElement.dataset.title;
    }

    // Hide all view sections
    document.querySelectorAll('.view-section').forEach(el => {
        el.classList.add('hidden');
        el.style.animation = 'none'; // reset animation
    });

    // Show target section with animation
    const targetId = navElement.dataset.target;
    const targetView = document.getElementById(targetId);
    if (targetView) {
        targetView.classList.remove('hidden');
        // Trigger reflow for animation
        void targetView.offsetWidth;
        targetView.style.animation = 'fadeIn 0.4s ease';

        // --- NEW: Reset sub-views and filters on Navigation ---
        if (targetId === 'view-members') {
            if(memberProfileContainer) memberProfileContainer.classList.add('hidden');
            if(addMemberContainer) addMemberContainer.classList.add('hidden');
            if(membersListContainer) membersListContainer.classList.remove('hidden');
            if(memberSearchInput) memberSearchInput.value = '';
            renderMembers('');
        } else if (targetId === 'view-events') {
            if(addEventContainer) addEventContainer.classList.add('hidden');
            if(window.eventAuditContainer) window.eventAuditContainer.classList.add('hidden');
            if(eventsListContainer) eventsListContainer.classList.remove('hidden');
            renderEvents();
        } else if (targetId === 'view-reports') {
            if(globalSearchInput) globalSearchInput.value = '';
            if(reportsRecentContainer) reportsRecentContainer.classList.remove('hidden');
            if(reportsResultsContainer) reportsResultsContainer.classList.add('hidden');
        }
    }
}

/**
 * Logout
 */
logoutBtn?.addEventListener('click', () => {
    // تسجيل في سجل التدقيق قبل التسجيل خروج
    logAction('auth', 'تسجيل خروج', currentUser ? `المستخدم: ${currentUser.username}` : '');
    
    // Reset state
    currentUser = null;
    loginForm.reset();
    
    // حذف جلسة الدخول المحفوظة
    try { localStorage.removeItem('dibba_session'); } catch(e) {}
    
    // Switch screens
    appShell.classList.remove('active');
    loginScreen.classList.add('active');
    document.querySelectorAll('.view-section').forEach(el => el.classList.add('hidden'));
});

/**
 * Mobile Menu Toggle
 */
menuToggle?.addEventListener('click', () => {
    sidebar?.classList.toggle('open');
});

// Close sidebar if clicking outside on mobile
document.addEventListener('click', (e) => {
    if (window.innerWidth <= 768 && sidebar?.classList.contains('open')) {
        const isClickInsideSidebar = sidebar.contains(e.target);
        const isClickOnToggle = menuToggle.contains(e.target);
        
        if (!isClickInsideSidebar && !isClickOnToggle) {
            sidebar.classList.remove('open');
        }
    }
});

// --- System Settings (Dashboard) Logic ---

function renderSettings() {
    // 1. Categories (تدعم شكل الكائن {name, startNumber} والشكل القديم النصي)
    const categoriesList = document.getElementById('categories-list');
    if (categoriesList) {
        categoriesList.innerHTML = systemData.categories.map((cat, index) => {
            const name = getCategoryName(cat);
            const start = getCategoryStart(cat);
            return `
            <li style="display: flex; justify-content: space-between; align-items: center; background: var(--bg-card); color: var(--text-main); padding: 0.5rem 1rem; border: 1px solid var(--border); border-radius: 6px;">
                <div style="display:flex; align-items:center; gap:0.6rem; flex:1;">
                    <span style="font-weight: 600;">${name}</span>
                    ${start ? `<span style="background: var(--gold-dim); color: var(--gold); border:1px solid var(--gold-border); padding: 0.2rem 0.6rem; border-radius: 20px; font-size: 0.75rem; font-family: monospace;" title="رقم العضوية يبدأ من"><i class="fa-solid fa-hashtag" style="font-size:0.65rem;"></i> ${start}</span>` : ''}
                </div>
                <button class="action-btn delete btn-sm" onclick="deleteCategory(${index})" style="width:28px; height:28px; margin:0;" title="حذف"><i class="fa-solid fa-xmark"></i></button>
            </li>
        `;}).join('');
    }

    // 2. Event Types
    const eventTypesList = document.getElementById('event-types-list');
    if (eventTypesList) {
        eventTypesList.innerHTML = systemData.eventTypes.map((type, index) => `
            <li style="display: flex; justify-content: space-between; align-items: center; background: var(--bg-card); color: var(--text-main); padding: 0.5rem 1rem; border: 1px solid var(--border); border-radius: 6px;">
                <span style="font-weight: 500;">${type}</span>
                <button class="action-btn delete btn-sm" onclick="deleteEventType(${index})" style="width:28px; height:28px; margin:0;" title="حذف"><i class="fa-solid fa-xmark"></i></button>
            </li>
        `).join('');
    }

    // 3. Regions
    const regionsTableBody = document.getElementById('regions-table-body');
    if (regionsTableBody) {
        regionsTableBody.innerHTML = systemData.regions.map(region => `
            <tr>
                <td style="font-weight: 500;">${region.name}</td>
                <td style="font-weight: 700; color: var(--primary);">${region.amount} د.إ</td>
                <td>
                    <button class="action-btn delete btn-sm" onclick="deleteRegion(${region.id})" title="حذف"><i class="fa-solid fa-trash"></i></button>
                </td>
            </tr>
        `).join('');
    }

    // تحديث قوائم فلاتر الأعضاء عند أي تعديل في الإعدادات
    if (typeof window.populateMemberFilters === 'function') {
        window.populateMemberFilters();
    }
}

// Add hooks for forms
document.getElementById('add-category-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const nameInput = document.getElementById('category-name-input');
    const startInput = document.getElementById('category-start-input');
    const name = nameInput.value.trim();
    const start = parseInt(startInput.value);
    
    if (!name) { alert('يرجى إدخال اسم الفئة.'); return; }
    if (isNaN(start) || start < 1) { alert('يرجى إدخال رقم بداية صحيح أكبر من صفر.'); return; }
    
    // منع التكرار في الاسم أو تداخل الأرقام
    const exists = systemData.categories.some(c => getCategoryName(c) === name);
    if (exists) { alert('اسم الفئة موجود مسبقاً.'); return; }
    
    const startsConflict = systemData.categories.some(c => {
        const s = getCategoryStart(c);
        if (!s) return false;
        // نعتبر التداخل إذا كان الرقم الجديد ضمن مدى فئة أخرى (افتراضياً 100 رقم لكل فئة)
        return Math.abs(s - start) < 100;
    });
    if (startsConflict) {
        if (!confirm(`قد يحدث تداخل مع فئة أخرى قريبة من الرقم ${start}. هل تريد المتابعة على أي حال؟`)) return;
    }
    
    systemData.categories.push({ name: name, startNumber: start });
    logAction('settings', 'إضافة فئة جديدة', `${name} — رقم البداية ${start}`);
    scheduleSave();
    nameInput.value = '';
    startInput.value = '';
    renderSettings();
});

document.getElementById('add-event-type-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('event-type-name-input');
    if (input.value.trim()) {
        systemData.eventTypes.push(input.value.trim());
        logAction('settings', 'إضافة مسمى مناسبة', input.value.trim());
        scheduleSave();
        input.value = '';
        renderSettings();
    }
});

document.getElementById('add-region-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const nameInput = document.getElementById('region-name-input');
    const amountInput = document.getElementById('region-amount-input');
    if (nameInput.value.trim() && amountInput.value) {
        systemData.regions.push({
            id: Date.now(),
            name: nameInput.value.trim(),
            amount: parseFloat(amountInput.value)
        });
        logAction('settings', 'إضافة منطقة', `${nameInput.value.trim()} — مبلغ ${amountInput.value} د.إ`);
        scheduleSave();
        nameInput.value = '';
        amountInput.value = '';
        renderSettings();
    }
});

// Delete functions (Must be global for inline onclick)
window.deleteCategory = function(index) {
    if (confirm('هل أنت متأكد من حذف هذه الفئة؟')) {
        const name = systemData.categories[index]?.name || '';
        systemData.categories.splice(index, 1);
        logAction('settings', 'حذف فئة', name);
        scheduleSave();
        renderSettings();
    }
};

window.deleteEventType = function(index) {
    if (confirm('هل أنت متأكد من حذف هذا المسمى؟')) {
        const name = systemData.eventTypes[index] || '';
        systemData.eventTypes.splice(index, 1);
        logAction('settings', 'حذف مسمى مناسبة', name);
        scheduleSave();
        renderSettings();
    }
};

window.deleteRegion = function(id) {
    if (confirm('هل أنت متأكد من حذف هذه المنطقة؟')) {
        const region = systemData.regions.find(r => r.id === id);
        systemData.regions = systemData.regions.filter(r => r.id !== id);
        logAction('settings', 'حذف منطقة', region ? region.name : '');
        scheduleSave();
        renderSettings();
    }
};

// Initial Render
renderSettings();

/**
 * Update Initial Fund Balance from Dashboard
 */
window.saveInitialFund = function() {
    const input = document.getElementById('initial-fund-input');
    if (!input) return;
    const amount = parseFloat(input.value);
    
    if (!isNaN(amount)) {
        const oldVal = initialFundBalance;
        initialFundBalance = amount;
        logAction('fund', 'تعديل الميزانية المبدئية', `من ${oldVal} إلى ${amount} د.إ`);
        
        // Update the first transaction which is usually the initial deposit
        if (fundTransactions.length > 0) {
            fundTransactions[fundTransactions.length - 1].amount = amount;
        } else {
            fundTransactions.push({ id: Date.now(), date: new Date().toISOString().split('T')[0], desc: 'إيداع رصيد افتتاحي', type: 'in', amount: amount });
        }
        scheduleSave();
        
        renderFund(); // Refresh fund UI and Dashboard stats
        alert('تم تحديث الميزانية المبدئية بنجاح.');
    }
};

// --- Member Management Logic ---

// DOM Elements for Members
const membersListContainer = document.getElementById('members-list-container');
const addMemberContainer = document.getElementById('add-member-container');
const memberProfileContainer = document.getElementById('member-profile-container');

function renderMembers(filterText = '') {
    const container = document.getElementById('categorized-members-container');
    if (!container) return;

    // قراءة الفلاتر
    const regionFilterEl = document.getElementById('member-region-filter');
    const categoryFilterEl = document.getElementById('member-category-filter');
    const regionFilter = regionFilterEl ? regionFilterEl.value : '';
    const categoryFilter = categoryFilterEl ? categoryFilterEl.value : '';

    if (membersData.length === 0) {
        container.innerHTML = '<p class="text-muted" style="text-align:center;">لا يوجد أعضاء مسجلين بعد.</p>';
        return;
    }

    const groups = {};
    let filteredCount = 0;
    membersData.forEach(member => {
        // فلتر البحث النصي
        if (filterText) {
            const term = filterText.toLowerCase();
            const matches = member.name.toLowerCase().includes(term) || 
                            member.phone.includes(term) ||
                            member.id.toString().includes(term);
            if (!matches) return;
        }
        // فلتر المنطقة
        if (regionFilter !== '' && String(member.regionId) !== String(regionFilter)) return;
        // فلتر الفئة
        if (categoryFilter !== '' && String(member.categoryId) !== String(categoryFilter)) return;
        
        filteredCount++;
        if (!groups[member.categoryId]) groups[member.categoryId] = [];
        groups[member.categoryId].push(member);
    });

    if (filteredCount === 0) {
        container.innerHTML = '<p class="text-muted" style="text-align:center; padding: 2rem;"><i class="fa-solid fa-circle-info"></i> لا توجد أي نتائج مطابقة للفلاتر المحددة.</p>';
        return;
    }

    let html = '';
    systemData.categories.forEach((cat, catId) => {
        const catName = getCategoryName(cat);
        const groupMembers = groups[catId] || [];
        if (groupMembers.length === 0) return;

        html += `
            <div class="category-group" style="background: var(--bg-card); border: 1px solid var(--border); border-radius: 8px; overflow: hidden; box-shadow: var(--shadow-sm);">
                <div style="background: var(--bg-form); padding: 1rem 1.5rem; border-bottom: 2px solid var(--gold); display: flex; align-items: center; justify-content: space-between;">
                    <h3 style="margin: 0; color: var(--gold); font-size: 1.2rem;"><i class="fa-solid fa-layer-group"></i> ${catName}</h3>
                    <span class="badge" style="background: linear-gradient(135deg, var(--gold-dark), var(--gold)); color: #0C0B09; font-size:0.9rem;">${groupMembers.length} أعضاء</span>
                </div>
                <div class="table-responsive">
                    <table class="data-table" style="margin: 0; border: none; border-radius: 0;">
                        <thead>
                            <tr>
                                <th>الاسم</th>
                                <th>رقم الهاتف</th>
                                <th>المنطقة</th>
                                <th>مبلغ القسمة</th>
                                <th>الإجراءات</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${groupMembers.map(member => {
                                const region = systemData.regions.find(r => r.id === member.regionId);
                                const regionName = region ? region.name : 'غير محدد';
                                const amount = region ? region.amount : 0;
                                return `
                                    <tr>
                                        <td>
                                            <div style="display: flex; align-items: center; gap: 0.8rem;">
                                                <img src="${member.photo}" alt="${member.name}" style="width: 32px; height: 32px; border-radius: 50%; object-fit: cover;">
                                                <span style="font-weight: 600;">${member.name}</span>
                                            </div>
                                        </td>
                                        <td style="direction: ltr; text-align: right;">${member.phone}</td>
                                        <td><span class="badge" style="background:var(--text-muted)">${regionName}</span></td>
                                        <td><strong style="color:var(--primary);">${amount} د.إ</strong></td>
                                        <td>
                                            <button class="action-btn edit" title="عرض الملف والتقارير" onclick="viewMemberProfile(${member.id})" style="width:auto; padding:0 0.8rem; font-size:0.85rem;"><i class="fa-solid fa-file-invoice"></i> استعراض التقرير</button>
                                            <button class="action-btn edit" title="تعديل بيانات العضو" onclick="editMember(${member.id})" style="background:rgba(201,168,76,0.15); color:var(--gold); border:1px solid var(--gold-border);"><i class="fa-solid fa-pen"></i></button>
                                            <button class="action-btn delete" title="حذف" onclick="deleteMember(${member.id})"><i class="fa-solid fa-trash"></i></button>
                                        </td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
}

// ═══════════════════════════════════════════════════════════════════
// 🆕 / ✏ نموذج العضو — يعمل في وضع الإضافة أو التعديل
// ═══════════════════════════════════════════════════════════════════
let _editingMemberId = null;  // null = وضع الإضافة، رقم = وضع التعديل

/** إعادة ضبط نموذج العضو إلى وضع الإضافة */
function _resetMemberForm() {
    _editingMemberId = null;
    const form = document.getElementById('add-member-form');
    if (form) form.reset();
    // إعادة عنوان اللوحة وزر الحفظ
    const header = document.querySelector('#add-member-container .panel-header h3');
    if (header) header.innerHTML = '<i class="fa-solid fa-user-plus"></i> إضافة عضو جديد';
    const submitBtn = document.querySelector('#add-member-form button[type="submit"]');
    if (submitBtn) submitBtn.innerHTML = '<i class="fa-solid fa-save"></i> حفظ بيانات العضو';
    // إخفاء أي ملاحظات للمرفقات الموجودة
    document.querySelectorAll('.attachment-existing-note').forEach(el => el.remove());
}

/** تعبئة قوائم المنطقة والفئة */
function _populateMemberFormDropdowns() {
    const regionSelect = document.getElementById('new-member-region');
    const categorySelect = document.getElementById('new-member-category');
    if (regionSelect) {
        regionSelect.innerHTML = systemData.regions.map(r => `<option value="${r.id}">${r.name}</option>`).join('');
    }
    if (categorySelect) {
        categorySelect.innerHTML = systemData.categories.map((c, i) => `<option value="${i}">${getCategoryName(c)}</option>`).join('');
    }
}

/** فتح نموذج التعديل لعضو معين */
window.editMember = function(id) {
    const member = membersData.find(m => m.id === id);
    if (!member) { alert('العضو غير موجود.'); return; }
    
    _editingMemberId = id;
    _populateMemberFormDropdowns();
    
    // تعبئة الحقول النصية
    document.getElementById('new-member-name').value  = member.name || '';
    document.getElementById('new-member-phone').value = member.phone || '';
    const regionSel   = document.getElementById('new-member-region');
    const categorySel = document.getElementById('new-member-category');
    if (regionSel)   regionSel.value   = String(member.regionId);
    if (categorySel) categorySel.value = String(member.categoryId);
    
    // تغيير عنوان اللوحة وزر الحفظ
    const header = document.querySelector('#add-member-container .panel-header h3');
    if (header) header.innerHTML = `<i class="fa-solid fa-pen-to-square"></i> تعديل بيانات العضو: ${member.name}`;
    const submitBtn = document.querySelector('#add-member-form button[type="submit"]');
    if (submitBtn) submitBtn.innerHTML = '<i class="fa-solid fa-check"></i> تحديث البيانات';
    
    // إضافة ملاحظات للمرفقات الموجودة (لا يمكن تعبئة input[type=file] لأسباب أمنية)
    const fileFieldsInfo = [
        { id: 'new-member-photo',       label: 'صورة شخصية', has: !!(member.photo && !member.photo.includes('ui-avatars.com')) },
        { id: 'new-member-idcard',      label: 'بطاقة شخصية', has: !!member.attachments },
        { id: 'new-member-emirates-id', label: 'هوية إماراتية', has: !!member.attachments },
        { id: 'new-member-passport',    label: 'جواز سفر',    has: !!member.attachments }
    ];
    fileFieldsInfo.forEach(({id, label, has}) => {
        const input = document.getElementById(id);
        if (!input) return;
        const note = document.createElement('div');
        note.className = 'attachment-existing-note';
        note.style.cssText = 'font-size:0.78rem; margin-top:0.4rem; color:' + (has ? 'var(--gold)' : 'var(--text-muted)') + ';';
        note.innerHTML = has 
            ? `<i class="fa-solid fa-circle-check"></i> يوجد ${label} محفوظة — اترك الحقل فارغاً للإبقاء عليها أو ارفع ملفاً جديداً للاستبدال`
            : `<i class="fa-regular fa-circle"></i> لا يوجد ${label} محفوظة`;
        input.parentNode.appendChild(note);
    });
    
    // إظهار النموذج
    membersListContainer.classList.add('hidden');
    memberProfileContainer.classList.add('hidden');
    addMemberContainer.classList.remove('hidden');
    
    // تمرير لأعلى الصفحة
    document.querySelector('.views-container')?.scrollTo({ top: 0, behavior: 'smooth' });
};

// Navigation between member views
document.getElementById('btn-show-add-member')?.addEventListener('click', () => {
    _resetMemberForm();
    _populateMemberFormDropdowns();

    membersListContainer.classList.add('hidden');
    memberProfileContainer.classList.add('hidden');
    addMemberContainer.classList.remove('hidden');
});

document.getElementById('btn-back-to-members')?.addEventListener('click', () => {
    _resetMemberForm();
    addMemberContainer.classList.add('hidden');
    memberProfileContainer.classList.add('hidden');
    membersListContainer.classList.remove('hidden');
});

document.getElementById('btn-back-from-profile')?.addEventListener('click', () => {
    memberProfileContainer.classList.add('hidden');
    addMemberContainer.classList.add('hidden');
    membersListContainer.classList.remove('hidden');
});

// قراءة ملف كـ Data URL (لتخزين الصورة دائماً عبر الجلسات)
function _readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
        if (!file) return resolve(null);
        const r = new FileReader();
        r.onload = () => resolve(r.result);
        r.onerror = () => reject(r.error);
        r.readAsDataURL(file);
    });
}

// Handle Add/Edit Member Submit
document.getElementById('add-member-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const photoFile      = document.getElementById('new-member-photo').files[0];
    const idCardFile     = document.getElementById('new-member-idcard').files[0];
    const emiratesIdFile = document.getElementById('new-member-emirates-id').files[0];
    const passportFile   = document.getElementById('new-member-passport').files[0];
    
    const name = document.getElementById('new-member-name').value.trim();
    const phone = document.getElementById('new-member-phone').value.trim();
    const regionId   = parseInt(document.getElementById('new-member-region').value);
    const categoryId = parseInt(document.getElementById('new-member-category').value);
    
    const hasNewAttachment = !!(idCardFile || emiratesIdFile || passportFile);
    
    // قراءة الصورة كـ Data URL إن وُجدت (لكي تستمر بعد إعادة التشغيل)
    let photoDataUrl = null;
    if (photoFile) {
        try {
            photoDataUrl = await _readFileAsDataURL(photoFile);
        } catch (err) {
            console.error('فشل قراءة الصورة:', err);
            alert('تعذرت قراءة الصورة. حاول مرة أخرى.');
            return;
        }
    }
    
    if (_editingMemberId !== null) {
        // ─── وضع التعديل ───
        const member = membersData.find(m => m.id === _editingMemberId);
        if (!member) { alert('العضو غير موجود.'); _resetMemberForm(); return; }
        
        member.name      = name;
        member.phone     = phone;
        member.regionId  = regionId;
        // إذا تغيّرت الفئة وكان للعضو رقم تسلسلي قديم، نخبر المستخدم لكن لا نولّد رقماً جديداً (للحفاظ على سجل التدقيق)
        const categoryChanged = member.categoryId !== categoryId;
        member.categoryId = categoryId;
        
        if (photoDataUrl) member.photo = photoDataUrl;
        if (hasNewAttachment) member.attachments = true;
        
        logAction('member', 'تعديل بيانات عضو', `${member.name} (#${member.memberNumber || member.id})`);
        scheduleSave();
        renderMembers();
        updateDashboardStats();
        
        _resetMemberForm();
        document.getElementById('btn-back-to-members').click();
        
        let msg = '✓ تم تحديث بيانات العضو بنجاح.';
        if (categoryChanged) msg += '\n\nملاحظة: تم تغيير فئة العضو. الرقم التسلسلي القديم محفوظ كما هو لضمان استمرارية سجل التدقيق.';
        alert(msg);
    } else {
        // ─── وضع الإضافة ───
        let photoUrl = photoDataUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random&color=fff`;
        
        const newMember = {
            id: Date.now(),
            memberNumber: getNextMemberNumberForCategory(categoryId),
            name: name,
            phone: phone,
            regionId: regionId,
            categoryId: categoryId,
            joinDate: new Date().toISOString().split('T')[0],
            photo: photoUrl,
            attachments: hasNewAttachment
        };

        membersData.push(newMember);
        logAction('member', 'إضافة عضو جديد', `${newMember.name} (#${newMember.memberNumber})`);
        scheduleSave();
        renderMembers();
        updateDashboardStats();
        
        _resetMemberForm();
        document.getElementById('btn-back-to-members').click();
        
        alert('تم إضافة العضو بنجاح!');
    }
});

// Profile State
let currentProfileMemberId = null;

// View Member Profile
window.viewMemberProfile = function(id) {
    const member = membersData.find(m => m.id === id);
    if (!member) return;
    
    currentProfileMemberId = id;

    const category = getCategoryName(systemData.categories[member.categoryId]) || 'غير محدد';
    const region = systemData.regions.find(r => r.id === member.regionId);
    
    // Populate ID Card
    document.getElementById('profile-card-photo').src = member.photo;
    document.getElementById('profile-card-name').textContent = member.name;
    document.getElementById('profile-card-number').textContent = member.memberNumber 
        ? `ID: ${member.memberNumber}` 
        : `ID: MEM-${member.id.toString().slice(-4)}`;
    document.getElementById('profile-card-category').textContent = category;
    document.getElementById('profile-card-region').textContent = region ? region.name : 'غير محدد';
    
    // Populate Details
    document.getElementById('profile-phone').textContent = member.phone;
    document.getElementById('profile-amount').textContent = region ? `${region.amount} د.إ` : '0 د.إ';
    document.getElementById('profile-join-date').textContent = member.joinDate;
    
    const attachStatus = document.getElementById('profile-attachments-status');
    if (member.attachments) {
        attachStatus.textContent = 'مكتملة';
        attachStatus.className = 'badge in';
        attachStatus.style.background = '#20c997';
    } else {
        attachStatus.textContent = 'ناقصة';
        attachStatus.className = 'badge out';
        attachStatus.style.background = '#fa5252';
    }
    
    // Setup Date Filters (Default: start of current year -> today)
    const currentYear = new Date().getFullYear();
    document.getElementById('profile-filter-from').value = `${currentYear}-01-01`;
    document.getElementById('profile-filter-to').value = new Date().toISOString().split('T')[0];

    // Load Events
    renderMemberProfileEvents();

    // Switch Views Automatically if called from elsewhere (e.g. Reports)
    const membersNavItem = Array.from(document.querySelectorAll('.nav-item')).find(el => el.dataset.target === 'view-members');
    if (membersNavItem && !membersNavItem.classList.contains('active')) {
        switchView(membersNavItem);
    }

    // Switch Views
    membersListContainer.classList.add('hidden');
    addMemberContainer.classList.add('hidden');
    memberProfileContainer.classList.remove('hidden');
};

document.getElementById('btn-profile-filter')?.addEventListener('click', () => {
    renderMemberProfileEvents();
});

window.renderMemberProfileEvents = function() {
    if (!currentProfileMemberId) return;
    
    const memberId = currentProfileMemberId;
    const member = membersData.find(m => m.id === memberId);

    const fromDate = document.getElementById('profile-filter-from').value;
    const toDate = document.getElementById('profile-filter-to').value;
    
    // Filter events
    const memberEvents = eventsData.filter(event => {
        if (!event.selectedMembers.includes(memberId)) return false;
        
        let valid = true;
        if (fromDate && event.date < fromDate) valid = false;
        if (toDate && event.date > toDate) valid = false;
        return valid;
    });

    let totalPayout = 0;
    
    const tbody = document.getElementById('profile-events-table');
    if (!tbody) return;

    if (memberEvents.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding: 2rem;" class="text-muted">لا يوجد سجل حضور للمناسبات في هذه الفترة.</td></tr>';
        document.getElementById('profile-stat-count').textContent = '0';
        document.getElementById('profile-stat-amount').textContent = '0 د.إ';
        return;
    }

    tbody.innerHTML = memberEvents.map(event => {
        const typeName = systemData.eventTypes[event.typeId] || 'غير محدد';
        const evRegion = systemData.regions.find(r => r.id === event.regionId);
        const evRegionName = evRegion ? evRegion.name : 'غير محدد';
        // القسمة تُحسب من منطقة المناسبة (وليس منطقة العضو)
        const baseAmount = evRegion ? evRegion.amount : 0;

        let eventTotal = baseAmount;
        let deductionsAmount = 0;
        let bonusesAmount = 0;
        let isExcused = false;
        
        const mtxs = (event.auditTransactions || []).filter(t => t.memberId === memberId);
        mtxs.forEach(t => {
            if (t.type === 'خصم' || t.type === 'تأخير') {
                eventTotal -= t.amount;
                deductionsAmount += t.amount;
            } else if (t.type === 'علاوة') {
                eventTotal += t.amount;
                bonusesAmount += t.amount;
            } else if (t.type === 'اعتذار') {
                eventTotal = 0;
                isExcused = true;
            }
        });
        
        const finalEventAmount = Math.max(0, eventTotal);
        totalPayout += finalEventAmount;
        
        // بناء قائمة شارات البيان المالي بألوان واضحة
        let txHtml = `
            <div style="display:flex; flex-direction:column; gap:4px; min-width:200px;">
                <div style="display:flex; justify-content:space-between; align-items:center; padding:3px 8px; background:rgba(90,191,170,0.12); border:1px solid rgba(90,191,170,0.3); border-radius:4px; font-size:0.82rem;">
                    <span style="color:var(--text-main);">مبلغ القسمة</span>
                    <span style="color:var(--teal); font-weight:700;">+${baseAmount} د.إ</span>
                </div>`;
        if (bonusesAmount > 0) {
            txHtml += `
                <div style="display:flex; justify-content:space-between; align-items:center; padding:3px 8px; background:rgba(90,191,170,0.12); border:1px solid rgba(90,191,170,0.3); border-radius:4px; font-size:0.82rem;">
                    <span style="color:var(--text-main);">علاوات إضافية</span>
                    <span style="color:var(--teal); font-weight:700;">+${bonusesAmount} د.إ</span>
                </div>`;
        }
        if (deductionsAmount > 0) {
            txHtml += `
                <div style="display:flex; justify-content:space-between; align-items:center; padding:3px 8px; background:rgba(217,123,120,0.12); border:1px solid rgba(217,123,120,0.3); border-radius:4px; font-size:0.82rem;">
                    <span style="color:var(--text-main);">خصميات / تأخير</span>
                    <span style="color:var(--rose); font-weight:700;">-${deductionsAmount} د.إ</span>
                </div>`;
        }
        if (isExcused) {
            txHtml += `
                <div style="display:flex; justify-content:space-between; align-items:center; padding:3px 8px; background:rgba(168,152,120,0.12); border:1px solid var(--border); border-radius:4px; font-size:0.82rem;">
                    <span style="color:var(--text-main);"><i class="fa-solid fa-user-xmark"></i> اعتذار</span>
                    <span style="color:var(--text-muted); font-weight:600;">تم تصفير المستحقات</span>
                </div>`;
        }
        txHtml += `
                <div style="display:flex; justify-content:space-between; align-items:center; padding:5px 8px; background: linear-gradient(135deg, var(--gold-dim), rgba(201,168,76,0.05)); border:1px solid var(--gold-border); border-radius:4px; font-size:0.88rem; margin-top:2px;">
                    <strong style="color:var(--gold-light);">المحصلة النهائية</strong>
                    <strong style="color:var(--gold); font-size:0.95rem;">${finalEventAmount} د.إ</strong>
                </div>
            </div>`;

        // شارة الحالة (حضر / اعتذار)
        const statusBadge = isExcused
            ? `<span style="background:rgba(168,152,120,0.15); color:var(--text-muted); border:1px solid var(--border); padding:0.2rem 0.6rem; border-radius:20px; font-size:0.72rem; font-weight:600;"><i class="fa-solid fa-user-xmark"></i> اعتذار</span>`
            : `<span style="background:rgba(90,191,170,0.15); color:var(--teal); border:1px solid rgba(90,191,170,0.35); padding:0.2rem 0.6rem; border-radius:20px; font-size:0.72rem; font-weight:600;"><i class="fa-solid fa-check"></i> حضر</span>`;

        return `
            <tr>
                <td style="font-weight:700; color:var(--text-main);">
                    ${typeName}
                    <div style="margin-top:4px;">${statusBadge}</div>
                </td>
                <td>
                    <span style="background:var(--gold-dim); color:var(--gold); border:1px solid var(--gold-border); padding:0.3rem 0.7rem; border-radius:20px; font-size:0.8rem; font-weight:600;">
                        <i class="fa-solid fa-location-dot" style="font-size:0.7rem;"></i> ${evRegionName}
                    </span>
                </td>
                <td style="color:var(--text-main); font-weight:500;">${event.date}</td>
                <td style="min-width: 220px;">${txHtml}</td>
            </tr>
        `;
    }).join('');

    document.getElementById('profile-stat-count').textContent = memberEvents.length;
    document.getElementById('profile-stat-amount').textContent = `${totalPayout} د.إ`;
};

// ===== تصدير تقرير PDF احترافي للعضو =====
document.getElementById('btn-profile-export-pdf')?.addEventListener('click', () => {
    exportMemberReportPDF();
});

function exportMemberReportPDF() {
    if (!currentProfileMemberId) {
        alert('لم يتم تحديد عضو.');
        return;
    }
    const member = membersData.find(m => m.id === currentProfileMemberId);
    if (!member) return;

    const category = getCategoryName(systemData.categories[member.categoryId]) || 'غير محدد';
    const memberHomeRegion = systemData.regions.find(r => r.id === member.regionId);
    const memberRegionName = memberHomeRegion ? memberHomeRegion.name : 'غير محدد';
    const memberIdDisplay = member.memberNumber ? String(member.memberNumber) : `MEM-${member.id.toString().slice(-4)}`;

    const fromDate = document.getElementById('profile-filter-from').value;
    const toDate = document.getElementById('profile-filter-to').value;

    const memberEvents = eventsData.filter(ev => {
        if (!ev.selectedMembers.includes(member.id)) return false;
        if (fromDate && ev.date < fromDate) return false;
        if (toDate && ev.date > toDate) return false;
        return true;
    }).sort((a, b) => new Date(a.date) - new Date(b.date));

    let totalPayout = 0, totalDeductions = 0, totalBonuses = 0, totalBaseContrib = 0, excusedCount = 0;

    const rows = memberEvents.map((ev, idx) => {
        const typeName = systemData.eventTypes[ev.typeId] || 'غير محدد';
        const evRegion = systemData.regions.find(r => r.id === ev.regionId);
        const evRegionName = evRegion ? evRegion.name : 'غير محدد';
        const baseAmount = evRegion ? evRegion.amount : 0;
        totalBaseContrib += baseAmount;

        let eventTotal = baseAmount;
        let ded = 0, bon = 0;
        let status = 'حضر';
        const mtxs = (ev.auditTransactions || []).filter(t => t.memberId === member.id);
        mtxs.forEach(t => {
            if (t.type === 'خصم' || t.type === 'تأخير') { eventTotal -= t.amount; ded += t.amount; }
            else if (t.type === 'علاوة') { eventTotal += t.amount; bon += t.amount; }
            else if (t.type === 'اعتذار') { eventTotal = 0; status = 'اعتذار'; }
        });
        const finalAmount = Math.max(0, eventTotal);
        totalPayout += finalAmount;
        totalDeductions += ded;
        totalBonuses += bon;
        if (status === 'اعتذار') excusedCount++;

        const statusBg = status === 'اعتذار' ? '#eeeeee' : '#e8f5f0';
        const statusColor = status === 'اعتذار' ? '#666' : '#2e7d5b';
        
        return `
            <tr>
                <td style="padding:7px; border:1px solid #ddd; text-align:center;">${idx + 1}</td>
                <td style="padding:7px; border:1px solid #ddd; text-align:center;">${ev.date}</td>
                <td style="padding:7px; border:1px solid #ddd;">${typeName}</td>
                <td style="padding:7px; border:1px solid #ddd; text-align:center;">${evRegionName}</td>
                <td style="padding:7px; border:1px solid #ddd; text-align:center;">${baseAmount}</td>
                <td style="padding:7px; border:1px solid #ddd; text-align:center; color:#c25550;">${ded || '-'}</td>
                <td style="padding:7px; border:1px solid #ddd; text-align:center; color:#2e7d5b;">${bon || '-'}</td>
                <td style="padding:7px; border:1px solid #ddd; text-align:center;">
                    <span style="background:${statusBg}; color:${statusColor}; padding:2px 8px; border-radius:10px; font-size:10px; font-weight:700;">${status}</span>
                </td>
                <td style="padding:7px; border:1px solid #ddd; text-align:center; font-weight:800; color:#9A7828;">${finalAmount}</td>
            </tr>
        `;
    }).join('');

    const today = new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
    const periodLabel = (fromDate && toDate) ? `من ${fromDate} إلى ${toDate}` :
                        (fromDate ? `من ${fromDate}` : (toDate ? `حتى ${toDate}` : 'كل الفترات'));

    const photoImg = member.photo ? `<img src="${member.photo}" style="width:100%; height:100%; object-fit:cover;" crossorigin="anonymous" onerror="this.style.display='none'">` : '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:#9A7828;font-size:40px;">\u{1F464}</div>';

    const html = `
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <title>تقرير العضو - ${member.name}</title>
    <link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap" rel="stylesheet">
    <style>
        @page { size: A4; margin: 12mm; }
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Tajawal', Arial, sans-serif; direction: rtl; color: #1a1a1a; background: white; }
        .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px double #9A7828; padding-bottom: 12px; margin-bottom: 18px; }
        .header h1 { font-size: 22px; color: #9A7828; font-weight: 800; }
        .header .subtitle { font-size: 12px; color: #666; margin-top: 3px; }
        .header-left { text-align: left; font-size: 12px; color: #555; }
        .title-box { text-align: center; padding: 10px; background: linear-gradient(135deg, #f5ecd4, #fbf6e6); border: 1px solid #e2c46e; border-radius: 8px; margin-bottom: 16px; }
        .title-box h2 { font-size: 17px; color: #333; margin: 0; }
        .title-box .period { font-size: 12px; color: #9A7828; margin-top: 3px; font-weight: 600; }
        .member-card { display: flex; gap: 18px; margin-bottom: 16px; background: #fdfaf1; border: 1px solid #e2c46e; border-radius: 10px; padding: 15px; }
        .photo-circle { width: 95px; height: 95px; border-radius: 50%; border: 3px solid #9A7828; overflow: hidden; background: #fff; flex-shrink: 0; }
        .member-details { flex: 1; display: grid; grid-template-columns: 1fr 1fr; gap: 6px 16px; font-size: 12px; }
        .member-details .row { display: flex; gap: 5px; }
        .member-details .label { color: #888; }
        .member-details .value { font-weight: 700; color: #1a1a1a; }
        .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 14px; }
        .stat { padding: 10px; border-radius: 8px; text-align: center; }
        .stat .label { font-size: 10px; color: #666; margin-bottom: 3px; }
        .stat .value { font-size: 17px; font-weight: 800; }
        .stat-gold { background: #f5ecd4; border: 1px solid #e2c46e; }
        .stat-gold .value { color: #9A7828; }
        .stat-green { background: #e8f5f0; border: 1px solid #90c7b3; }
        .stat-green .value { color: #2e7d5b; }
        .stat-red { background: #fbebea; border: 1px solid #e6a8a6; }
        .stat-red .value { color: #c25550; }
        .stat-net { background: linear-gradient(135deg, #9A7828, #C9A84C); color: white; }
        .stat-net .label { color: rgba(255,255,255,0.9); }
        .stat-net .value { color: white; }
        h3.section { font-size: 14px; color: #9A7828; margin: 16px 0 8px 0; padding-bottom: 5px; border-bottom: 2px solid #e2c46e; }
        table { width: 100%; border-collapse: collapse; font-size: 11px; }
        thead tr { background: #9A7828; color: white; }
        thead th { padding: 8px; border: 1px solid #7a5f1f; font-weight: 700; }
        tbody tr:nth-child(even) { background: #fdfaf1; }
        tfoot tr { background: #f5ecd4; font-weight: 700; }
        .no-data { text-align: center; padding: 25px; background: #fafafa; border: 1px dashed #ccc; border-radius: 8px; color: #888; font-size: 13px; }
        .footer { margin-top: 25px; padding-top: 10px; border-top: 1px solid #ccc; display: flex; justify-content: space-between; font-size: 10px; color: #777; }
    </style>
</head>
<body>
    <div class="header">
        <div>
            <h1>فرقة دبا الحربية</h1>
            <div class="subtitle">نظام إدارة المناسبات والأعضاء</div>
        </div>
        <div class="header-left">
            <div><strong>تاريخ التقرير:</strong> ${today}</div>
            <div><strong>الفترة:</strong> ${periodLabel}</div>
        </div>
    </div>

    <div class="title-box">
        <h2>تقرير حضور المناسبات للعضو</h2>
        <div class="period">${periodLabel}</div>
    </div>

    <div class="member-card">
        <div class="photo-circle">${photoImg}</div>
        <div class="member-details">
            <div class="row"><span class="label">الاسم:</span> <span class="value">${member.name}</span></div>
            <div class="row"><span class="label">رقم العضوية:</span> <span class="value" style="color:#9A7828; font-family:monospace;">${memberIdDisplay}</span></div>
            <div class="row"><span class="label">الفئة:</span> <span class="value">${category}</span></div>
            <div class="row"><span class="label">المنطقة:</span> <span class="value">${memberRegionName}</span></div>
            <div class="row"><span class="label">رقم الهاتف:</span> <span class="value" style="direction:ltr;">${member.phone}</span></div>
            <div class="row"><span class="label">تاريخ الانضمام:</span> <span class="value">${member.joinDate || '-'}</span></div>
            <div class="row"><span class="label">حالة المرفقات:</span> <span class="value" style="color:${member.attachments ? '#2e7d5b' : '#c25550'};">${member.attachments ? 'مكتملة' : 'ناقصة'}</span></div>
            <div class="row"><span class="label">عدد المناسبات:</span> <span class="value" style="color:#9A7828;">${memberEvents.length}</span></div>
        </div>
    </div>

    <div class="stats">
        <div class="stat stat-gold">
            <div class="label">عدد المناسبات</div>
            <div class="value">${memberEvents.length}</div>
        </div>
        <div class="stat stat-green">
            <div class="label">إجمالي العلاوات</div>
            <div class="value">${totalBonuses}</div>
        </div>
        <div class="stat stat-red">
            <div class="label">إجمالي الخصومات</div>
            <div class="value">${totalDeductions}</div>
        </div>
        <div class="stat stat-net">
            <div class="label">صافي المستحق</div>
            <div class="value">${totalPayout} د.إ</div>
        </div>
    </div>

    <h3 class="section">جدول المناسبات المُشارَك بها</h3>
    ${memberEvents.length === 0 ? '<div class="no-data">لا توجد مناسبات مسجلة خلال هذه الفترة</div>' : `
    <table>
        <thead>
            <tr>
                <th style="width:35px;">#</th>
                <th style="width:85px;">التاريخ</th>
                <th>المناسبة</th>
                <th style="width:80px;">المنطقة</th>
                <th style="width:60px;">القسمة</th>
                <th style="width:60px;">خصومات</th>
                <th style="width:60px;">علاوات</th>
                <th style="width:65px;">الحالة</th>
                <th style="width:70px;">المحصلة</th>
            </tr>
        </thead>
        <tbody>${rows}</tbody>
        <tfoot>
            <tr>
                <td colspan="4" style="padding:9px; border:1px solid #ddd; text-align:left;">الإجمالي</td>
                <td style="padding:9px; border:1px solid #ddd; text-align:center;">${totalBaseContrib}</td>
                <td style="padding:9px; border:1px solid #ddd; text-align:center; color:#c25550;">${totalDeductions}</td>
                <td style="padding:9px; border:1px solid #ddd; text-align:center; color:#2e7d5b;">${totalBonuses}</td>
                <td style="padding:9px; border:1px solid #ddd; text-align:center;">${excusedCount > 0 ? 'اعتذر ' + excusedCount : '-'}</td>
                <td style="padding:9px; border:1px solid #ddd; text-align:center; background:#9A7828; color:white; font-size:13px;">${totalPayout} د.إ</td>
            </tr>
        </tfoot>
    </table>
    `}

    <div class="footer">
        <div>© ${new Date().getFullYear()} فرقة دبا الحربية — جميع الحقوق محفوظة</div>
        <div>التوقيع المعتمد: ________________</div>
    </div>

    <script>
        window.addEventListener('load', function() {
            // انتظار تحميل الخط قبل الطباعة لضمان النص العربي النقي
            if (document.fonts && document.fonts.ready) {
                document.fonts.ready.then(function() {
                    setTimeout(function() {
                        window.print();
                        setTimeout(function(){ window.close(); }, 500);
                    }, 300);
                });
            } else {
                setTimeout(function() {
                    window.print();
                    setTimeout(function(){ window.close(); }, 500);
                }, 700);
            }
        });
    </script>
</body>
</html>`;

    const w = window.open('', '_blank', 'width=900,height=700');
    if (!w) { alert('يرجى السماح بفتح النوافذ المنبثقة لطباعة التقرير.'); return; }
    w.document.open();
    w.document.write(html);
    w.document.close();
}
// ===== نهاية دالة تصدير PDF =====

window.deleteMember = function(id) {
    if (confirm('هل أنت متأكد من حذف هذا العضو بالكامل؟')) {
        const member = membersData.find(m => m.id === id);
        membersData = membersData.filter(m => m.id !== id);
        logAction('member', 'حذف عضو', member ? `${member.name} (#${member.memberNumber || member.id})` : `id=${id}`);
        scheduleSave();
        renderMembers();
    }
};

// ═══════════════════════════════════════════════════════
// طباعة بطاقة العضو (كبطاقة فعلية بحجم ID card قياسي)
// ═══════════════════════════════════════════════════════
window.printMembershipCard = function() {
    if (!currentProfileMemberId) {
        alert('لم يتم تحديد عضو.');
        return;
    }
    const member = membersData.find(m => m.id === currentProfileMemberId);
    if (!member) return;

    const category = getCategoryName(systemData.categories[member.categoryId]) || 'غير محدد';
    const memberRegion = systemData.regions.find(r => r.id === member.regionId);
    const memberRegionName = memberRegion ? memberRegion.name : '-';
    const memberIdShort = member.memberNumber ? String(member.memberNumber) : `MEM-${member.id.toString().slice(-4)}`;
    const photoSrc = member.photo || '';

    // حجم بطاقة ID قياسي: 85.6mm × 53.98mm (CR80)
    const cardHtml = `
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <title>بطاقة عضوية - ${member.name}</title>
    <link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap" rel="stylesheet">
    <style>
        @page {
            size: 90mm 56mm;
            margin: 0;
        }
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: 'Tajawal', sans-serif;
            direction: rtl;
            background: #e8e8e8;
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            padding: 20px;
        }
        .card {
            width: 85.6mm;
            height: 53.98mm;
            background: linear-gradient(135deg, #9A7828 0%, #C9A84C 50%, #E2C46E 100%);
            border-radius: 3mm;
            position: relative;
            overflow: hidden;
            color: #1a1a1a;
            box-shadow: 0 8px 20px rgba(0,0,0,0.25);
            padding: 4mm;
            display: flex;
            gap: 3mm;
        }
        /* زخارف دائرية خفيفة */
        .card::before {
            content: '';
            position: absolute;
            top: -10mm; right: -10mm;
            width: 25mm; height: 25mm;
            background: rgba(255,255,255,0.15);
            border-radius: 50%;
        }
        .card::after {
            content: '';
            position: absolute;
            bottom: -8mm; left: -8mm;
            width: 18mm; height: 18mm;
            background: rgba(0,0,0,0.08);
            border-radius: 50%;
        }
        .card-left {
            width: 22mm;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 1.5mm;
            z-index: 2;
        }
        .photo-circle {
            width: 20mm; height: 20mm;
            border-radius: 50%;
            border: 1.2mm solid rgba(26,26,26,0.25);
            overflow: hidden;
            background: #fff;
        }
        .photo-circle img {
            width: 100%; height: 100%;
            object-fit: cover;
        }
        .photo-placeholder {
            width:100%; height:100%;
            display:flex;
            align-items:center;
            justify-content:center;
            font-size:8mm;
            color:#9A7828;
        }
        .member-id {
            font-family: 'Courier New', monospace;
            font-size: 2.2mm;
            font-weight: 700;
            letter-spacing: 0.5mm;
            background: rgba(0,0,0,0.15);
            padding: 0.5mm 1.5mm;
            border-radius: 1mm;
        }
        .card-right {
            flex: 1;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            z-index: 2;
            padding: 0.5mm 0;
        }
        .card-header {
            border-bottom: 0.3mm solid rgba(26,26,26,0.3);
            padding-bottom: 1mm;
            margin-bottom: 1.5mm;
        }
        .card-header .title {
            font-size: 3.2mm;
            font-weight: 800;
            line-height: 1.1;
        }
        .card-header .subtitle {
            font-size: 2mm;
            opacity: 0.75;
            margin-top: 0.3mm;
        }
        .member-name {
            font-size: 3.8mm;
            font-weight: 800;
            line-height: 1.1;
            margin-bottom: 1mm;
        }
        .info-row {
            font-size: 2.2mm;
            display: flex;
            gap: 1.5mm;
            margin-bottom: 0.6mm;
        }
        .info-row .label {
            opacity: 0.7;
            min-width: 11mm;
        }
        .info-row .value {
            font-weight: 600;
        }
        .award-icon {
            position: absolute;
            left: 4mm;
            bottom: 3mm;
            font-size: 4mm;
            opacity: 0.25;
            z-index: 1;
        }
        @media print {
            body {
                background: white;
                padding: 0;
            }
            .card {
                box-shadow: none;
                margin: 2mm auto;
            }
        }
    </style>
</head>
<body>
    <div class="card">
        <div class="card-left">
            <div class="photo-circle">
                ${photoSrc ? `<img src="${photoSrc}" alt="${member.name}">` : '<div class="photo-placeholder">👤</div>'}
            </div>
            <div class="member-id">${memberIdShort}</div>
        </div>
        <div class="card-right">
            <div class="card-header">
                <div class="title">فرقة دبا الحربية</div>
                <div class="subtitle">بطاقة عضوية معتمدة</div>
            </div>
            <div>
                <div class="member-name">${member.name}</div>
                <div class="info-row"><span class="label">الفئة:</span> <span class="value">${category}</span></div>
                <div class="info-row"><span class="label">المنطقة:</span> <span class="value">${memberRegionName}</span></div>
                <div class="info-row"><span class="label">الانضمام:</span> <span class="value">${member.joinDate || '-'}</span></div>
            </div>
        </div>
        <div class="award-icon">★</div>
    </div>
    <script>
        // طباعة تلقائية بعد تحميل الصور
        window.addEventListener('load', function() {
            setTimeout(function() {
                window.print();
                // إغلاق النافذة بعد الطباعة (أو الإلغاء)
                setTimeout(function() { window.close(); }, 500);
            }, 300);
        });
    </script>
</body>
</html>
    `;

    // فتح نافذة جديدة للبطاقة فقط
    const printWin = window.open('', '_blank', 'width=500,height=350');
    if (!printWin) {
        alert('يرجى السماح بفتح النوافذ المنبثقة لطباعة البطاقة.');
        return;
    }
    printWin.document.open();
    printWin.document.write(cardHtml);
    printWin.document.close();
};

// Initial Render for Members
renderMembers();

// --- Event Management Logic ---

// DOM Elements
const eventsListContainer = document.getElementById('events-list-container');
const addEventContainer = document.getElementById('add-event-container');
const eventsGridView = document.getElementById('events-grid-view');

// Temporary Event State
let tempEventExpenses = [];
let tempSelectedCategoryIds = new Set();
let tempSelectedMemberIds = new Set();

function renderEvents() {
    if (!eventsGridView) return;

    if (eventsData.length === 0) {
        eventsGridView.innerHTML = '<p class="text-muted" style="text-align:center; grid-column: 1/-1;">لا توجد مناسبات مسجلة بعد.</p>';
        return;
    }

    eventsGridView.innerHTML = eventsData.map(event => {
        const typeName = systemData.eventTypes[event.typeId] || 'غير محدد';
        const regionName = systemData.regions.find(r => r.id === event.regionId)?.name || 'غير محدد';
        
        // Format Date for UI
        const [year, month, day] = event.date.split('-');
        const monthsAr = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
        const monthName = monthsAr[parseInt(month) - 1];

        // Calc
        const totalExpenses = event.expenses.reduce((sum, exp) => sum + exp.amount, 0);
        
        // Setup audit transactions fallback
        if (!event.auditTransactions) event.auditTransactions = [];
        
        const deductions = event.auditTransactions.filter(t => t.type === 'خصم' || t.type === 'تأخير').reduce((sum, t) => sum + t.amount, 0);
        const bonuses = event.auditTransactions.filter(t => t.type === 'علاوة').reduce((sum, t) => sum + t.amount, 0);

        // Calc contributions (In a real app, this might be a static sum based on members region amount at time of creation. We'll simply lookup current region amount for simplicity)
        let totalContributions = 0;
        event.selectedMembers.forEach(mId => {
            const member = membersData.find(m => m.id === mId);
            if(member) {
               const r = systemData.regions.find(rg => rg.id === member.regionId);
               if(r) totalContributions += r.amount;
            }
        });

        const balance = totalContributions - totalExpenses + deductions - bonuses;

        // زر الحذف يظهر فقط لمدير النظام
        const isAdmin = currentUser && currentUser.role === 'system_admin';
        const deleteBtnHtml = isAdmin
            ? `<button class="action-btn delete btn-sm" onclick="deleteEvent(${event.id})" title="حذف المناسبة" style="margin-right:0.4rem;"><i class="fa-solid fa-trash"></i></button>`
            : '';

        return `
            <div class="event-card" style="align-items: flex-start;">
                <div class="event-date">
                    <span class="day">${day}</span>
                    <span class="month">${monthName}</span>
                </div>
                <div class="event-details">
                    <div style="display:flex; justify-content:space-between;">
                        <h4 style="color:var(--primary); font-size:1.2rem;">${typeName}${event.verified ? ' <i class="fa-solid fa-circle-check" style="color:#4ade80; font-size:0.9rem;" title="مناسبة معتمدة"></i>' : ''}</h4>
                        <span class="badge" style="background:var(--text-muted)">${regionName}</span>
                    </div>
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <p style="margin-top:0.5rem;"><i class="fa-solid fa-users text-muted"></i> أعضاء مشاركين: <strong>${event.selectedMembers.length}</strong> (حضور مخصص: ${event.attendeesCount || event.selectedMembers.length})</p>
                        <div style="display:flex; align-items:center; gap:0.4rem;">
                            <button class="btn-outline btn-sm action-audit-btn" onclick="openEventAudit(${event.id})"><i class="fa-solid fa-clipboard-check"></i> التفاصيل والتدقيق</button>
                            ${deleteBtnHtml}
                        </div>
                    </div>
                    <div style="margin-top:0.8rem; padding-top:0.8rem; border-top:1px dashed var(--border-color); display:flex; justify-content:space-between; font-size:0.9rem;">
                        <span style="color:#20c997;" title="القسمة"><i class="fa-solid fa-arrow-down"></i> ${totalContributions} د.إ</span>
                        <span style="color:#fa5252;" title="المصاريف"><i class="fa-solid fa-arrow-up"></i> ${totalExpenses} د.إ</span>
                        <span style="color:var(--primary); font-weight:bold;" title="الرصيد المتبقي"><i class="fa-solid fa-vault"></i> ${balance} د.إ</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// ═══════════════════════════════════════════════════════════════════
// 🗑 حذف المناسبة (مدير النظام فقط) — مع آثار جانبية كاملة
// ═══════════════════════════════════════════════════════════════════
window.deleteEvent = function(eventId) {
    // 1) التحقق من الصلاحية
    if (!currentUser || currentUser.role !== 'system_admin') {
        alert('غير مصرح. هذه الصلاحية لمدير النظام فقط.');
        return;
    }

    const event = eventsData.find(e => e.id === eventId);
    if (!event) { alert('المناسبة غير موجودة.'); return; }

    const eventName = systemData.eventTypes[event.typeId] || 'مناسبة';
    const regionName = systemData.regions.find(r => r.id === event.regionId)?.name || '';
    const memberCount = (event.selectedMembers || []).length;
    const expenseCount = (event.expenses || []).length;
    const auditTxnCount = (event.auditTransactions || []).length;

    // 2) حساب آثار الحذف على الصندوق
    const linkedFundTxns = fundTransactions.filter(tx => tx.sourceEventId === eventId);
    const fundIn  = linkedFundTxns.filter(t => t.type === 'in').reduce((s, t) => s + t.amount, 0);
    const fundOut = linkedFundTxns.filter(t => t.type === 'out').reduce((s, t) => s + t.amount, 0);

    // 3) رسالة تحذير شاملة
    let warning = `⚠ تحذير: حذف نهائي للمناسبة!\n\n`;
    warning += `المناسبة: ${eventName}${regionName ? ' — ' + regionName : ''}\n`;
    warning += `التاريخ: ${event.date}\n`;
    warning += `مبلغ الاتفاق: ${event.totalBudget || 0} د.إ\n\n`;
    warning += `سيتم حذف:\n`;
    warning += `• ${memberCount} عضو مشارك في هذه المناسبة\n`;
    if (auditTxnCount > 0) warning += `• ${auditTxnCount} حركة تدقيق (خصم/علاوة/تأخير/اعتذار)\n`;
    if (expenseCount > 0)  warning += `• ${expenseCount} مصروف مرتبط بالمناسبة\n`;
    
    if (event.verified && linkedFundTxns.length > 0) {
        warning += `\n💰 سيتم عكس قيود الصندوق المرتبطة (${linkedFundTxns.length} قيد):\n`;
        if (fundIn > 0)  warning += `• استرداد ${fundIn} د.إ من الصندوق (وارد سابق)\n`;
        if (fundOut > 0) warning += `• إعادة ${fundOut} د.إ إلى الصندوق (صادر سابق)\n`;
    } else if (!event.verified) {
        warning += `\n• المناسبة غير معتمدة — لا توجد قيود في الصندوق لعكسها`;
    }
    warning += `\n\nهذا الإجراء لا يمكن التراجع عنه. هل أنت متأكد؟`;

    if (!confirm(warning)) return;
    if (!confirm('تأكيد ثانٍ: هل تريد فعلاً حذف هذه المناسبة وكل ما يرتبط بها؟')) return;

    // 4) تنفيذ الحذف الشامل
    // 4أ) عكس قيود الصندوق المرتبطة
    if (linkedFundTxns.length > 0) {
        fundTransactions = fundTransactions.filter(tx => tx.sourceEventId !== eventId);
    }

    // 4ب) حذف المناسبة (يحذف معها تلقائياً: selectedMembers, expenses, auditTransactions)
    eventsData = eventsData.filter(e => e.id !== eventId);

    // 5) تسجيل في سجل التدقيق
    let logDetails = `${eventName}${regionName ? ' — ' + regionName : ''} بتاريخ ${event.date}`;
    logDetails += ` (${memberCount} عضو، ${auditTxnCount} حركة، ${expenseCount} مصروف)`;
    if (linkedFundTxns.length > 0) {
        logDetails += ` — عُكس ${linkedFundTxns.length} قيد صندوق`;
    }
    logAction('event', 'حذف مناسبة نهائياً', logDetails);

    // 6) حفظ + إعادة عرض كامل
    scheduleSave();
    renderEvents();
    renderFund();
    updateDashboardStats();
    if (window.renderRecentEventsForReports) renderRecentEventsForReports();

    alert(`✓ تم حذف المناسبة بنجاح${linkedFundTxns.length > 0 ? '\nوتم عكس قيود الصندوق المرتبطة.' : '.'}`);
};

// Navigation
document.getElementById('btn-show-add-event')?.addEventListener('click', () => {
    // Reset Temporary State
    tempEventExpenses = [];
    tempSelectedCategoryIds.clear();
    tempSelectedMemberIds.clear();
    
    // Populate Selects
    const typeSelect = document.getElementById('event-type-select');
    const regionSelect = document.getElementById('event-region-select');
    
    if(typeSelect) typeSelect.innerHTML = systemData.eventTypes.map((t, i) => `<option value="${i}">${t}</option>`).join('');
    if(regionSelect) regionSelect.innerHTML = systemData.regions.map(r => `<option value="${r.id}">${r.name}</option>`).join('');
    
    // Set default date to today
    document.getElementById('event-date').value = new Date().toISOString().split('T')[0];
    
    // Render Filters
    const catFiltersContainer = document.getElementById('event-category-filters');
    if(catFiltersContainer) {
        catFiltersContainer.innerHTML = systemData.categories.map((c, i) => `
            <label style="display:flex; align-items:center; gap:0.3rem; background:var(--bg-card); color:var(--text-main); padding:0.3rem 0.6rem; border:1px solid var(--border); border-radius:20px; font-size:0.85rem; cursor:pointer;">
                <input type="checkbox" value="${i}" class="cat-filter-chk" checked>
                <span>${getCategoryName(c)}</span>
            </label>
        `).join('');
        
        // Default to all checked
        systemData.categories.forEach((_, i) => tempSelectedCategoryIds.add(i));
        
        // Add Listeners to filters
        document.querySelectorAll('.cat-filter-chk').forEach(chk => {
            chk.addEventListener('change', (e) => {
                const val = parseInt(e.target.value);
                e.target.checked ? tempSelectedCategoryIds.add(val) : tempSelectedCategoryIds.delete(val);
                renderEventMembersList();
            });
        });
    }

    renderEventMembersList();
    renderEventExpensesList();
    updateLiveSummary();

    eventsListContainer.classList.add('hidden');
    addEventContainer.classList.remove('hidden');
});

document.getElementById('btn-back-to-events')?.addEventListener('click', () => {
    addEventContainer.classList.add('hidden');
    eventsListContainer.classList.remove('hidden');
});

// Member Checklist Logic
function renderEventMembersList() {
    const listContainer = document.getElementById('event-members-list');
    if(!listContainer) return;

    // منطقة المناسبة تحدد قسمة كل عضو (وليس منطقة العضو)
    const eventRegionId = parseInt(document.getElementById('event-region-select').value);
    const eventRegion = systemData.regions.find(r => r.id === eventRegionId);
    const perMemberAmount = eventRegion ? eventRegion.amount : 0;
    const eventRegionName = eventRegion ? eventRegion.name : '';

    // Filter members based on checked categories
    const filteredMembers = membersData.filter(m => tempSelectedCategoryIds.has(m.categoryId));
    
    if(filteredMembers.length === 0){
        listContainer.innerHTML = '<li class="text-muted" style="text-align:center;">لا يوجد أعضاء في الفئات المحددة.</li>';
        return;
    }

    listContainer.innerHTML = filteredMembers.map(member => {
        // منطقة العضو (معلومة تعريفية فقط)
        const memberRegion = systemData.regions.find(r => r.id === member.regionId);
        const memberRegionName = memberRegion ? memberRegion.name : 'غير محدد';
        const isChecked = tempSelectedMemberIds.has(member.id);
        
        // إذا لم تُحدد منطقة المناسبة بعد، نُنبّه
        const hasValidEventRegion = eventRegion && perMemberAmount > 0;
        
        // تنسيق العنصر حسب حالة التحديد
        const liBorder = isChecked ? 'var(--gold)' : 'var(--border)';
        const liBg = isChecked ? 'var(--gold-dim)' : 'var(--bg-card)';
        const liShadow = isChecked ? '0 0 0 1px var(--gold-border)' : 'none';
        
        return `
            <li style="display:flex; justify-content:space-between; align-items:center; padding:0.6rem 0.8rem; background:${liBg}; color:var(--text-main); border:1px solid ${liBorder}; box-shadow:${liShadow}; border-radius:6px; cursor:pointer; transition: all 0.2s;" onclick="toggleMemberSelection(${member.id}, this)">
                <div style="display:flex; align-items:center; gap:0.8rem; flex:1;">
                    <input type="checkbox" ${isChecked ? 'checked' : ''} style="pointer-events:none; accent-color: var(--gold);">
                    <img src="${member.photo}" style="width:32px; height:32px; border-radius:50%; border:1px solid var(--gold-border);">
                    <div style="display:flex; flex-direction:column;">
                        <span style="font-weight:600;">${member.name}</span>
                        <span style="font-size:0.75rem; color:var(--text-muted);"><i class="fa-solid fa-location-dot" style="font-size:0.7rem;"></i> ${memberRegionName}</span>
                    </div>
                </div>
                ${hasValidEventRegion ? `
                    <div style="display:flex; flex-direction:column; align-items:flex-end; gap:2px;">
                        <span style="font-size:0.7rem; color:var(--text-muted);">قسمة ${eventRegionName}</span>
                        <span style="background: linear-gradient(135deg, var(--gold-dark), var(--gold)); color:#0C0B09; font-weight:700; padding:0.25rem 0.7rem; border-radius:20px; font-size:0.85rem; min-width:70px; text-align:center;">${perMemberAmount} د.إ</span>
                    </div>
                ` : `
                    <span style="background:rgba(217,123,120,0.15); color:var(--rose); border:1px solid rgba(217,123,120,0.35); padding:0.25rem 0.7rem; border-radius:20px; font-size:0.75rem;" title="حدد منطقة المناسبة أولاً"><i class="fa-solid fa-triangle-exclamation"></i> اختر منطقة المناسبة</span>
                `}
            </li>
        `;
    }).join('');
    
    // Auto-select all filtered members if their state hasn't been deliberately unchecked? 
    // To keep it clean, let's just default to selecting everyone that is visible initially, or require manual selection.
    // Let's require manual selection or select all visible. Let's auto-select everyone when rendering for the first time.
    // Actually, user wants to Check who contributes. Let's just track selection accurately.
}

window.toggleMemberSelection = function(id, liElement) {
    const chk = liElement.querySelector('input[type="checkbox"]');
    if (tempSelectedMemberIds.has(id)) {
        tempSelectedMemberIds.delete(id);
        chk.checked = false;
        liElement.style.borderColor = 'var(--border)';
        liElement.style.background = 'var(--bg-card)';
        liElement.style.boxShadow = 'none';
    } else {
        tempSelectedMemberIds.add(id);
        chk.checked = true;
        liElement.style.borderColor = 'var(--gold)';
        liElement.style.background = 'var(--gold-dim)';
        liElement.style.boxShadow = '0 0 0 1px var(--gold-border)';
    }
    updateLiveSummary();
};

// Select All Button? We can rely on individual clicks.
// Optional: Pre-select all members when the modal opens.
const defaultSelectAll = () => {
    membersData.forEach(m => tempSelectedMemberIds.add(m.id));
}

// Ensure defaultSelectAll runs when modal opens
document.getElementById('btn-show-add-event')?.addEventListener('click', () => {
   defaultSelectAll();
   renderEventMembersList();
   updateLiveSummary();
});

// Expense Logic
document.getElementById('btn-add-expense')?.addEventListener('click', () => {
    const descInput = document.getElementById('expense-desc');
    const amountInput = document.getElementById('expense-amount');
    
    if (descInput.value.trim() && amountInput.value) {
        tempEventExpenses.push({
            id: Date.now(),
            desc: descInput.value.trim(),
            amount: parseFloat(amountInput.value)
        });
        descInput.value = '';
        amountInput.value = '';
        renderEventExpensesList();
    }
});

function renderEventExpensesList() {
    const listContainer = document.getElementById('event-expenses-list');
    if(!listContainer) return;

    if (tempEventExpenses.length === 0) {
        listContainer.innerHTML = '<li class="text-muted" style="text-align:center; padding:1rem;">لا توجد مصاريف مضافة.</li>';
    } else {
        listContainer.innerHTML = tempEventExpenses.map((exp, index) => `
            <li style="display:flex; justify-content:space-between; align-items:center; padding:0.5rem 1rem; background:var(--bg-card); color:var(--text-main); border:1px solid rgba(217,123,120,0.3); border-radius:6px; border-right: 4px solid var(--rose);">
                <span>${exp.desc}</span>
                <div style="display:flex; align-items:center; gap:1rem;">
                    <span style="font-weight:bold; color:var(--rose);">${exp.amount} د.إ</span>
                    <button type="button" class="btn-plain text-muted" onclick="removeTempExpense(${index})" title="حذف"><i class="fa-solid fa-xmark"></i></button>
                </div>
            </li>
        `).join('');
    }
    updateLiveSummary();
}

window.removeTempExpense = function(index) {
    tempEventExpenses.splice(index, 1);
    renderEventExpensesList();
};

// Validation logic
const eventAttendeesCountInput = document.getElementById('event-attendees-count');
const validationMsg = document.getElementById('event-validation-msg');
const btnSubmitEvent = document.getElementById('btn-submit-event');
const btnRevertMembers = document.getElementById('btn-revert-members');

function validateEventAttendees() {
    if(!eventAttendeesCountInput || !validationMsg || !btnSubmitEvent) return;
    const requiredCount = parseInt(eventAttendeesCountInput.value) || 0;
    const actualCount = tempSelectedMemberIds.size;
    
    if (requiredCount > 0 && requiredCount === actualCount) {
        validationMsg.innerHTML = '<i class="fa-solid fa-check-circle"></i> العدد مطابق للاختيار.';
        validationMsg.style.color = '#20c997';
        btnSubmitEvent.disabled = false;
        btnRevertMembers.classList.add('hidden');
    } else {
        validationMsg.innerHTML = '<i class="fa-solid fa-circle-exclamation"></i> يرجى مطابقة عدد الأعضاء المحدد مع عدد الحضور.';
        validationMsg.style.color = '#fa5252';
        btnSubmitEvent.disabled = true;
        
        if (actualCount > 0) {
            btnRevertMembers.classList.remove('hidden');
        } else {
            btnRevertMembers.classList.add('hidden');
        }
    }
}

eventAttendeesCountInput?.addEventListener('input', validateEventAttendees);

btnRevertMembers?.addEventListener('click', () => {
    tempSelectedMemberIds.clear();
    document.querySelectorAll('#event-members-list input[type="checkbox"]').forEach(chk => {
        chk.checked = false;
        chk.closest('li').style.borderColor = 'var(--border-color)';
    });
    updateLiveSummary();
});

// Summary Logic
function updateLiveSummary() {
    // مبلغ الاتفاق
    const agreementAmount = parseFloat(document.getElementById('event-total-amount').value) || 0;

    // منطقة المناسبة هي التي تحدد قسمة كل عضو (وليس منطقة العضو)
    const eventRegionId = parseInt(document.getElementById('event-region-select').value);
    const eventRegion = systemData.regions.find(r => r.id === eventRegionId);
    const perMemberAmount = eventRegion ? eventRegion.amount : 0;

    // قسمة الأعضاء المشاركين = عدد الأعضاء × قسمة منطقة المناسبة
    const totalContrib = tempSelectedMemberIds.size * perMemberAmount;

    // المصاريف الإضافية
    const totalExp = tempEventExpenses.reduce((sum, item) => sum + item.amount, 0);

    // المتبقي = مبلغ الاتفاق - قسمة الأعضاء - المصاريف
    const balance = agreementAmount - totalContrib - totalExp;

    const agreementEl = document.getElementById('live-agreement-amount');
    if (agreementEl) agreementEl.textContent = `${agreementAmount} د.إ`;
    document.getElementById('live-total-contributions').textContent = `${totalContrib} د.إ`;
    document.getElementById('live-total-expenses').textContent = `${totalExp} د.إ`;
    const balanceEl = document.getElementById('live-final-balance');
    balanceEl.textContent = `${balance} د.إ`;
    // لون تحذيري لو صار الرصيد سالب
    balanceEl.style.color = balance < 0 ? 'var(--rose)' : 'var(--gold)';
    
    validateEventAttendees();
}

// تحديث فوري عند تغيير مبلغ الاتفاق أو منطقة المناسبة
document.getElementById('event-total-amount')?.addEventListener('input', updateLiveSummary);
document.getElementById('event-region-select')?.addEventListener('change', () => {
    updateLiveSummary();
    // إعادة رسم قائمة الأعضاء لتحديث مبلغ القسمة الظاهر لكل عضو
    if (typeof renderEventMembersList === 'function') renderEventMembersList();
});

// Handle Add Event Submit
document.getElementById('add-event-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    
    if (tempSelectedMemberIds.size === 0) {
        alert('يجب اختيار عضو مشارك واحد على الأقل.');
        return;
    }

    const newEvent = {
        id: Date.now(),
        typeId: parseInt(document.getElementById('event-type-select').value),
        regionId: parseInt(document.getElementById('event-region-select').value),
        date: document.getElementById('event-date').value,
        totalBudget: parseFloat(document.getElementById('event-total-amount').value),
        attendeesCount: parseInt(document.getElementById('event-attendees-count').value),
        selectedMembers: Array.from(tempSelectedMemberIds),
        expenses: [...tempEventExpenses],
        auditTransactions: []
    };

    eventsData.unshift(newEvent); // Add to beginning
    const evTypeName = systemData.eventTypes[newEvent.typeId] || 'مناسبة';
    const evRegName = systemData.regions.find(r => r.id === newEvent.regionId)?.name || '';
    logAction('event', 'إضافة مناسبة جديدة', `${evTypeName}${evRegName ? ' — ' + evRegName : ''} بتاريخ ${newEvent.date} (مبلغ ${newEvent.totalBudget} د.إ، ${newEvent.selectedMembers.length} عضو)`);
    scheduleSave();
    renderEvents();
    updateDashboardStats();
    
    // Go back
    document.getElementById('add-event-form').reset();
    document.getElementById('btn-back-to-events').click();
    
    alert('تم تسجيل المناسبة بنجاح.\nسيتم إيداع المبلغ المتبقي في الصندوق عند اعتماد المناسبة نهائياً.');
});

// Initial Render
renderEvents();

// --- Event Auditing Logic ---
const eventAuditContainer = document.getElementById('event-audit-container');

document.getElementById('btn-back-to-events-from-audit')?.addEventListener('click', () => {
    if(eventAuditContainer) eventAuditContainer.classList.add('hidden');
    eventsListContainer.classList.remove('hidden');
});

window.openEventAudit = function(eventId) {
    const event = eventsData.find(e => e.id === eventId);
    if (!event) return;

    if (!event.auditTransactions) event.auditTransactions = [];
    
    // Header details
    const typeName = systemData.eventTypes[event.typeId] || 'غير محدد';
    const regionName = systemData.regions.find(r => r.id === event.regionId)?.name || 'غير محدد';
    
    document.getElementById('audit-event-type').textContent = typeName;
    document.getElementById('audit-event-region').textContent = regionName;
    document.getElementById('audit-event-date').textContent = event.date;
    document.getElementById('audit-event-budget').textContent = `${event.totalBudget || 0} د.إ`;

    // قسمة الأعضاء = عدد المشاركين × قسمة منطقة المناسبة
    const eventRegionForAudit = systemData.regions.find(r => r.id === event.regionId);
    const perMemberAmount = eventRegionForAudit ? eventRegionForAudit.amount : 0;
    const totalContrib = event.selectedMembers.length * perMemberAmount;
    // المصاريف الإضافية
    const totalExp = event.expenses.reduce((s, e) => s + e.amount, 0);

    // الخصومات/التأخير/الاعتذار ترجع للاتفاق (وارد)
    const deductions = event.auditTransactions.filter(t => t.type === 'خصم' || t.type === 'تأخير' || t.type === 'اعتذار').reduce((sum, t) => sum + t.amount, 0);
    // العلاوات تُصرف من الاتفاق (خصم)
    const bonuses = event.auditTransactions.filter(t => t.type === 'علاوة').reduce((sum, t) => sum + t.amount, 0);

    // المتبقي النهائي للصندوق:
    //   مبلغ الاتفاق - قسمة الأعضاء - المصاريف + الخصومات المستردة - العلاوات
    const agreementAmount = event.totalBudget || 0;
    const balance = agreementAmount - totalContrib - totalExp + deductions - bonuses;

    document.getElementById('audit-event-deductions').textContent = `${deductions} د.إ`;
    document.getElementById('audit-event-bonuses').textContent = `${bonuses} د.إ`;
    // الحقول الجديدة
    const contribEl = document.getElementById('audit-event-contrib');
    const expensesEl = document.getElementById('audit-event-expenses');
    if (contribEl) contribEl.textContent = `${totalContrib} د.إ`;
    if (expensesEl) expensesEl.textContent = `${totalExp} د.إ`;
    const finalEl = document.getElementById('audit-event-final-balance');
    finalEl.textContent = `${balance} د.إ`;
    finalEl.style.color = balance < 0 ? 'var(--rose)' : 'var(--gold)';

    // Members list
    const tbody = document.getElementById('audit-members-table-body');
    if(tbody) {
        tbody.innerHTML = event.selectedMembers.map(mId => {
            const member = membersData.find(m => m.id === mId);
            if (!member) return '';
            const catName = getCategoryName(systemData.categories[member.categoryId]) || 'عضو';
            const memberRegion = systemData.regions.find(rg => rg.id === member.regionId);
            const memberRegionName = memberRegion ? memberRegion.name : '-';
            // القسمة تُحسب من منطقة المناسبة (وليس منطقة العضو)
            const baseAmount = perMemberAmount;
            
            // Find transactions for this member
            const mtxs = event.auditTransactions.filter(t => t.memberId === member.id);
            const txHtml = mtxs.map(t => {
                let color = '#20c997';
                if(t.type === 'علاوة') color = '#fa5252';
                else if(t.type === 'اعتذار') color = '#adb5bd';
                return `<span class="badge" style="margin:2px; font-size:0.75rem; background:${color}">${t.type}: ${t.amount}</span>`;
            }).join('');

            return `
                <tr>
                    <td>
                        <div style="display:flex; align-items:center; gap:0.5rem;">
                            <img src="${member.photo}" style="width:24px; height:24px; border-radius:50%;">
                            <span>${member.name}</span>
                        </div>
                    </td>
                    <td style="direction:ltr;">${member.phone}</td>
                    <td><span class="badge in">${catName}</span></td>
                    <td><strong style="color:var(--primary);">${baseAmount} د.إ</strong></td>
                    <td>
                        <button class="action-btn" title="تأخير" onclick="addAuditTransaction(${eventId}, ${mId}, 'تأخير')" style="background:rgba(255,193,7,0.15); color:#FFC107; border:1px solid rgba(255,193,7,0.35); width:30px;" ${event.verified ? 'disabled' : ''}><i class="fa-solid fa-clock"></i></button>
                        <button class="action-btn" title="خصم" onclick="addAuditTransaction(${eventId}, ${mId}, 'خصم')" style="background:rgba(217,123,120,0.15); color:var(--rose); border:1px solid rgba(217,123,120,0.35); width:30px;" ${event.verified ? 'disabled' : ''}><i class="fa-solid fa-minus-circle"></i></button>
                        <button class="action-btn" title="علاوة ${catName}" onclick="addAuditTransaction(${eventId}, ${mId}, 'علاوة')" style="background:rgba(90,191,170,0.15); color:var(--teal); border:1px solid rgba(90,191,170,0.35); width:30px;" ${event.verified ? 'disabled' : ''}><i class="fa-solid fa-plus-circle"></i></button>
                        <button class="action-btn" title="اعتذار" onclick="addAuditTransaction(${eventId}, ${mId}, 'اعتذار')" style="background:rgba(168,152,120,0.15); color:var(--text-muted); border:1px solid var(--border); width:30px;" ${event.verified ? 'disabled' : ''}><i class="fa-solid fa-user-xmark"></i></button>
                    </td>
                    <td>${txHtml || '<span class="text-muted" style="font-size:0.8rem;">لا يوجد</span>'}</td>
                    <td>
                        <button class="action-btn delete" title="حذف العضو نهائياً" onclick="removeMemberFromEventAudit(${eventId}, ${mId})" ${event.verified ? 'disabled' : ''}><i class="fa-solid fa-trash"></i></button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    // Populate Add Member select
    const addSelect = document.getElementById('audit-add-member-select');
    if(addSelect) {
        addSelect.innerHTML = '<option value="">-- اختر العضو للإضافة --</option>' + 
            membersData.filter(m => !event.selectedMembers.includes(m.id))
            .map(m => `<option value="${m.id}">${m.name} (${getCategoryName(systemData.categories[m.categoryId]) || ''})</option>`).join('');
    }

    // Verification Save Button
    const saveBtn = document.getElementById('btn-save-audit');
    if(saveBtn) {
        saveBtn.onclick = () => window.verifyEvent(eventId);
        if(event.verified) {
             saveBtn.disabled = true;
             document.getElementById('audit-event-type').innerHTML = typeName + ' <span class="badge in" style="background:#12b886; margin-right:0.5rem;"><i class="fa-solid fa-check"></i> تم الاعتماد</span>';
             saveBtn.innerHTML = '<i class="fa-solid fa-lock"></i> تم الاعتماد نهائياً';
             saveBtn.style.opacity = '0.5';
             saveBtn.style.cursor = 'not-allowed';
        } else {
             saveBtn.disabled = false;
             saveBtn.innerHTML = '<i class="fa-solid fa-check-double"></i> حفظ بعد التحقق';
             saveBtn.style.opacity = '1';
             saveBtn.style.cursor = 'pointer';
        }
    }

    // زر "فك الاعتماد" — يظهر للمدير فقط (system_admin) عند اعتماد المناسبة
    const unverifyBtn = document.getElementById('btn-unverify-audit');
    if (unverifyBtn) {
        const isAdmin = currentUser && currentUser.role === 'system_admin';
        if (event.verified && isAdmin) {
            unverifyBtn.classList.remove('hidden');
            unverifyBtn.onclick = () => window.unverifyEvent(eventId);
        } else {
            unverifyBtn.classList.add('hidden');
        }
    }
    
    // إخفاء/إظهار خيار إضافة عضو حسب حالة الاعتماد
    const addMemberRow = document.getElementById('audit-add-member-row');
    if (addMemberRow) {
        // نترك الصف ظاهراً دائماً (لأنه يحوي زر الحفظ) لكن نعطل الـ select والزر إن كانت معتمدة
        const addMemSelect = document.getElementById('audit-add-member-select');
        const addMemBtn = addMemberRow.querySelector('button[onclick*="addMemberToEventAuditCurrent"]');
        if (addMemSelect) addMemSelect.disabled = !!event.verified;
        if (addMemBtn) addMemBtn.disabled = !!event.verified;
    }

    // عرض المصاريف الإضافية مع إمكانية الحذف (قبل الاعتماد)
    renderAuditExpenses(event);

    // Store globally for currently viewing
    window.currentAuditEventId = eventId;

    // Switch Views Automatically if called from elsewhere (e.g. Reports)
    const eventsNavItem = Array.from(document.querySelectorAll('.nav-item')).find(el => el.dataset.target === 'view-events');
    if (eventsNavItem && !eventsNavItem.classList.contains('active')) {
        switchView(eventsNavItem);
    }

    // Show View
    eventsListContainer.classList.add('hidden');
    addEventContainer.classList.add('hidden');
    if(eventAuditContainer) eventAuditContainer.classList.remove('hidden');
};

window.addAuditTransaction = function(eventId, memberId, type) {
    const event = eventsData.find(e => e.id === eventId);
    if (!event) return;
    
    // Identify member for customized prompt message
    const member = membersData.find(m => m.id === memberId);
    let title = type;
    if (type === 'علاوة' && member) {
        title = `علاوة ${getCategoryName(systemData.categories[member.categoryId]) || ''}`;
    }

    // Handle Excuse case silently filling amount
    if (type === 'اعتذار') {
        if(confirm(`تأكيد اعتذار العضو ${member?.name}؟ سيتم تصفير مستحقاته في هذه المناسبة وإرجاع مبلغه إلى مبلغ الاتفاق.`)) {
            // مبلغ الاعتذار = قسمة منطقة المناسبة (وليس منطقة العضو)
            const excuseRegion = systemData.regions.find(r => r.id === event.regionId);
            const baseAmount = excuseRegion ? excuseRegion.amount : 0;
            if (!event.auditTransactions) event.auditTransactions = [];
            event.auditTransactions.push({
                memberId: memberId,
                type: 'اعتذار',
                amount: baseAmount, // المبلغ الذي يرجع لمبلغ الاتفاق
                timestamp: new Date().toISOString()
            });
            const evTypeName2 = systemData.eventTypes[event.typeId] || 'مناسبة';
            logAction('event', 'تسجيل اعتذار عضو', `${member?.name || ''} في ${evTypeName2} (مبلغ ${baseAmount} د.إ)`);
            scheduleSave();

            // ملاحظة: التحويل للصندوق يتم فقط عند اعتماد المناسبة (verifyEvent)
            openEventAudit(eventId);
            if(window.renderRecentEventsForReports) renderRecentEventsForReports();
        }
        return;
    }

    const val = prompt(`الرجاء إدخال مبلغ الـ (${title}) للعضو ${member?.name}:`, "50");
    if (val !== null && val.trim() !== '') {
        const amount = parseFloat(val);
        if (!isNaN(amount) && amount > 0) {
            if (!event.auditTransactions) event.auditTransactions = [];
            event.auditTransactions.push({
                memberId: memberId,
                type: type,
                amount: amount,
                timestamp: new Date().toISOString()
            });
            const evTypeName3 = systemData.eventTypes[event.typeId] || 'مناسبة';
            logAction('event', `تسجيل ${type}`, `${member?.name || ''} في ${evTypeName3} (مبلغ ${amount} د.إ)`);
            scheduleSave();

            // ملاحظة: التحويل للصندوق يتم فقط عند اعتماد المناسبة (verifyEvent)
            openEventAudit(eventId);
            if(window.renderRecentEventsForReports) renderRecentEventsForReports();
        } else {
            alert("يرجى إدخال مبلغ صحيح أكبر من الصفر.");
        }
    }
};

// Remove member from event
window.removeMemberFromEventAudit = function(eventId, memberId) {
    const event = eventsData.find(e => e.id === eventId);
    if (!event) return;
    if(confirm('هل أنت متأكد من حذف هذا العضو من المناسبة؟ سيعود مبلغه بالكامل للصندوق ولن يُسجل له حضور.')) {
        const member = membersData.find(m => m.id === memberId);
        const evTypeName4 = systemData.eventTypes[event.typeId] || 'مناسبة';
        event.selectedMembers = event.selectedMembers.filter(id => id !== memberId);
        // Clear their audit history in this event
        if(event.auditTransactions) {
            event.auditTransactions = event.auditTransactions.filter(t => t.memberId !== memberId);
        }
        logAction('event', 'إزالة عضو من مناسبة', `${member?.name || ''} من ${evTypeName4}`);
        scheduleSave();
        openEventAudit(eventId);
    }
};

// Add new member to event from audit
window.addMemberToEventAuditCurrent = function() {
    if(!window.currentAuditEventId) return;
    const select = document.getElementById('audit-add-member-select');
    if(!select || !select.value) {
        alert('الرجاء اختيار اسم العضو أولاً من القائمة المنسدلة.');
        return;
    }
    const memberId = parseInt(select.value);
    const member = membersData.find(m => m.id === memberId);
    
    const event = eventsData.find(e => e.id === window.currentAuditEventId);
    if(event && !event.selectedMembers.includes(memberId)) {
        // مبلغ القسمة = من منطقة المناسبة (وليس منطقة العضو)
        const evRegion = systemData.regions.find(r => r.id === event.regionId);
        const amount = evRegion ? evRegion.amount : 0;
        
        if (confirm(`سيتم إضافة العضو "${member?.name}" إلى المناسبة واستقطاع مبلغ القسمة (${amount} د.إ) من مبلغ الاتفاق.\n\nهل تريد المتابعة؟`)) {
            event.selectedMembers.push(memberId);
            const evTypeName5 = systemData.eventTypes[event.typeId] || 'مناسبة';
            logAction('event', 'إضافة عضو إلى مناسبة', `${member?.name || ''} إلى ${evTypeName5}`);
            scheduleSave();
            openEventAudit(window.currentAuditEventId);
        }
    }
};

// ═══════════════════════════════════════════════════════
// إدارة المصاريف الإضافية في شاشة التدقيق
// ═══════════════════════════════════════════════════════
function renderAuditExpenses(event) {
    const listEl = document.getElementById('audit-expenses-list');
    const totalEl = document.getElementById('audit-expenses-total');
    const addWrapper = document.getElementById('audit-add-expense-wrapper');
    if (!listEl || !totalEl) return;

    const expenses = event.expenses || [];
    const total = expenses.reduce((s, e) => s + e.amount, 0);
    totalEl.textContent = `${total} د.إ`;

    // إخفاء نموذج الإضافة إذا كانت المناسبة معتمدة
    if (addWrapper) {
        addWrapper.style.display = event.verified ? 'none' : 'flex';
    }

    if (expenses.length === 0) {
        listEl.innerHTML = '<li class="text-muted" style="text-align:center; padding:0.5rem;">لا توجد مصاريف إضافية مسجلة.</li>';
        return;
    }

    listEl.innerHTML = expenses.map((exp, idx) => `
        <li style="display:flex; justify-content:space-between; align-items:center; padding:0.6rem 1rem; background:var(--bg-card); color:var(--text-main); border:1px solid rgba(217,123,120,0.3); border-radius:6px; border-right: 4px solid var(--rose);">
            <span style="flex:1;">${exp.desc}</span>
            <div style="display:flex; align-items:center; gap:1rem;">
                <span style="font-weight:bold; color:var(--rose);">${exp.amount} د.إ</span>
                ${!event.verified ? `
                    <button type="button" class="action-btn" title="تعديل" onclick="editExpenseFromCurrentEvent(${idx})" style="background:rgba(201,168,76,0.15); color:var(--gold); border:1px solid var(--gold-border); width:28px; height:28px;"><i class="fa-solid fa-pen"></i></button>
                    <button type="button" class="action-btn delete" title="حذف" onclick="deleteExpenseFromCurrentEvent(${idx})" style="width:28px; height:28px;"><i class="fa-solid fa-xmark"></i></button>
                ` : '<span style="color:var(--text-muted); font-size:0.75rem;"><i class="fa-solid fa-lock"></i> مقفل</span>'}
            </div>
        </li>
    `).join('');
}

window.addExpenseToCurrentEvent = function() {
    if (!window.currentAuditEventId) return;
    const event = eventsData.find(e => e.id === window.currentAuditEventId);
    if (!event) return;
    if (event.verified) {
        alert('لا يمكن إضافة مصاريف بعد اعتماد المناسبة.');
        return;
    }

    const descEl = document.getElementById('audit-new-expense-desc');
    const amtEl = document.getElementById('audit-new-expense-amount');
    const desc = descEl.value.trim();
    const amount = parseFloat(amtEl.value);

    if (!desc) { alert('يرجى إدخال بيان المصروف.'); return; }
    if (isNaN(amount) || amount <= 0) { alert('يرجى إدخال مبلغ صحيح أكبر من الصفر.'); return; }

    if (!event.expenses) event.expenses = [];
    event.expenses.push({ desc: desc, amount: amount });
    logAction('event', 'إضافة مصروف لمناسبة', `${desc} (${amount} د.إ)`);
    scheduleSave();

    descEl.value = '';
    amtEl.value = '';

    openEventAudit(event.id);
};

window.deleteExpenseFromCurrentEvent = function(idx) {
    if (!window.currentAuditEventId) return;
    const event = eventsData.find(e => e.id === window.currentAuditEventId);
    if (!event || event.verified) return;
    const exp = event.expenses[idx];
    if (!exp) return;
    if (confirm(`هل تريد حذف المصروف "${exp.desc}" بقيمة ${exp.amount} د.إ؟`)) {
        event.expenses.splice(idx, 1);
        logAction('event', 'حذف مصروف من مناسبة', `${exp.desc} (${exp.amount} د.إ)`);
        scheduleSave();
        openEventAudit(event.id);
    }
};

window.editExpenseFromCurrentEvent = function(idx) {
    if (!window.currentAuditEventId) return;
    const event = eventsData.find(e => e.id === window.currentAuditEventId);
    if (!event || event.verified) return;
    const exp = event.expenses[idx];
    if (!exp) return;

    const newDesc = prompt('تعديل بيان المصروف:', exp.desc);
    if (newDesc === null) return;
    const newAmtStr = prompt('تعديل المبلغ:', exp.amount);
    if (newAmtStr === null) return;
    const newAmt = parseFloat(newAmtStr);
    if (!newDesc.trim() || isNaN(newAmt) || newAmt <= 0) {
        alert('بيانات غير صحيحة.');
        return;
    }
    const oldDesc = exp.desc, oldAmt = exp.amount;
    event.expenses[idx] = { desc: newDesc.trim(), amount: newAmt };
    logAction('event', 'تعديل مصروف لمناسبة', `${oldDesc} (${oldAmt}) → ${newDesc.trim()} (${newAmt})`);
    scheduleSave();
    openEventAudit(event.id);
};

// ═══════════════════════════════════════════════════════
// فك اعتماد المناسبة (للمدير فقط)
// ═══════════════════════════════════════════════════════
window.unverifyEvent = function(eventId) {
    if (!currentUser || currentUser.role !== 'system_admin') {
        alert('هذه العملية متاحة لمدير النظام فقط.');
        return;
    }
    const event = eventsData.find(e => e.id === eventId);
    if (!event || !event.verified) return;

    const eventName = systemData.eventTypes[event.typeId] || 'مناسبة';
    const regName = systemData.regions.find(r => r.id === event.regionId)?.name || '';
    
    const confirmMsg = `تحذير: فك اعتماد المناسبة!\n\n` +
        `مناسبة: ${eventName}${regName ? ' - ' + regName : ''}\n` +
        `التاريخ: ${event.date}\n\n` +
        `سيتم:\n` +
        `• إلغاء المعاملة المرتبطة في الصندوق (سترد القيد)\n` +
        `• فتح المناسبة للتعديل من جديد\n\n` +
        `هل تريد المتابعة؟`;

    if (!confirm(confirmMsg)) return;

    // حذف قيد الصندوق المرتبط بهذه المناسبة (إن وُجد)
    if (Array.isArray(fundTransactions)) {
        fundTransactions = fundTransactions.filter(tx => tx.sourceEventId !== event.id);
    }

    // إلغاء حالة الاعتماد
    delete event.verified;
    delete event.finalBalance;
    delete event.verifiedAt;
    logAction('event', 'فك اعتماد مناسبة', `${eventName}${regName ? ' — ' + regName : ''} بتاريخ ${event.date}`);
    scheduleSave();

    // إعادة الرسم
    openEventAudit(eventId);
    renderFund();
    renderEvents();
    updateDashboardStats();
    if (window.renderRecentEventsForReports) renderRecentEventsForReports();

    alert('تم فك اعتماد المناسبة بنجاح. يمكنك الآن التعديل عليها.');
};

// Finalize and Verify Event — يرسل المتبقي من مبلغ الاتفاق إلى الصندوق
window.verifyEvent = function(eventId) {
    const event = eventsData.find(e => e.id === eventId);
    if (!event) return;
    
    // حساب المتبقي النهائي
    // قسمة الأعضاء = عدد المشاركين × قسمة منطقة المناسبة
    const verifyRegion = systemData.regions.find(r => r.id === event.regionId);
    const verifyPerMember = verifyRegion ? verifyRegion.amount : 0;
    const totalContrib = event.selectedMembers.length * verifyPerMember;
    const totalExp = event.expenses.reduce((s, e) => s + e.amount, 0);
    const deductions = (event.auditTransactions || []).filter(t => t.type === 'خصم' || t.type === 'تأخير' || t.type === 'اعتذار').reduce((sum, t) => sum + t.amount, 0);
    const bonuses = (event.auditTransactions || []).filter(t => t.type === 'علاوة').reduce((sum, t) => sum + t.amount, 0);
    const agreementAmount = event.totalBudget || 0;
    const finalBalance = agreementAmount - totalContrib - totalExp + deductions - bonuses;

    const eventName = systemData.eventTypes[event.typeId] || 'مناسبة';
    const regName = systemData.regions.find(r => r.id === event.regionId)?.name || '';
    
    let confirmMsg = `هل أنت متأكد من اعتماد هذه المناسبة بشكل نهائي؟\n\n`;
    confirmMsg += `• مبلغ الاتفاق: ${agreementAmount} د.إ\n`;
    confirmMsg += `• قسمة الأعضاء: ${totalContrib} د.إ\n`;
    confirmMsg += `• المصاريف الإضافية: ${totalExp} د.إ\n`;
    if (deductions > 0) confirmMsg += `• خصومات/اعتذارات مستردة: +${deductions} د.إ\n`;
    if (bonuses > 0) confirmMsg += `• علاوات مصروفة: -${bonuses} د.إ\n`;
    if (finalBalance >= 0) {
        confirmMsg += `\n◄ سيتم إيداع المتبقي (${finalBalance} د.إ) في الصندوق كوارد.\n`;
    } else {
        confirmMsg += `\n⚠ يوجد عجز بقيمة (${Math.abs(finalBalance)} د.إ) سيُستقطع من الصندوق لتغطية المناسبة.\n`;
    }
    confirmMsg += `\nلا يمكن التعديل بعد الاعتماد.`;

    if(confirm(confirmMsg)) {
        event.verified = true;
        event.finalBalance = finalBalance;
        event.verifiedAt = new Date().toISOString();

        // إيداع المتبقي في الصندوق (وارد) — فقط إن كان موجباً
        if (finalBalance > 0) {
            fundTransactions.unshift({
                id: Date.now(),
                date: new Date().toISOString().split('T')[0],
                desc: `وارد من مناسبة: ${eventName}${regName ? ' - ' + regName : ''} بتاريخ ${event.date}`,
                type: 'in',
                amount: finalBalance,
                sourceEventId: event.id
            });
        } else if (finalBalance < 0) {
            // عجز: يُستقطع من الصندوق لتغطية المناسبة
            fundTransactions.unshift({
                id: Date.now(),
                date: new Date().toISOString().split('T')[0],
                desc: `مستقطع من الصندوق لتغطية عجز مناسبة: ${eventName}${regName ? ' - ' + regName : ''} بتاريخ ${event.date}`,
                type: 'out',
                amount: Math.abs(finalBalance),
                sourceEventId: event.id
            });
        }
        const balanceMsg = finalBalance >= 0 ? `إيداع ${finalBalance} د.إ` : `استقطاع ${Math.abs(finalBalance)} د.إ`;
        logAction('event', 'اعتماد مناسبة نهائياً', `${eventName}${regName ? ' — ' + regName : ''} بتاريخ ${event.date} (${balanceMsg})`);
        scheduleSave();

        openEventAudit(eventId);
        renderEvents();
        renderFund();
        updateDashboardStats();
        if(window.renderRecentEventsForReports) renderRecentEventsForReports();

        if (finalBalance >= 0) {
            alert(`تم اعتماد المناسبة بنجاح.\nتم إيداع ${finalBalance} د.إ في الصندوق كوارد.`);
        } else {
            alert(`تم اعتماد المناسبة بنجاح.\nتم استقطاع ${Math.abs(finalBalance)} د.إ من الصندوق لتغطية عجز المناسبة.`);
        }
    }
};

// --- Reports Hub Unified Search Logic ---
const globalSearchInput = document.getElementById('global-search-input');
const reportsRecentContainer = document.getElementById('reports-recent-container');
const reportsResultsContainer = document.getElementById('reports-results-container');
const recentEventsList = document.getElementById('recent-events-list');
const searchMembersResults = document.getElementById('search-members-results');
const searchEventsResults = document.getElementById('search-events-results');
const memberSearchInput = document.getElementById('member-search-input');
const memberRegionFilter = document.getElementById('member-region-filter');
const memberCategoryFilter = document.getElementById('member-category-filter');

// 1. Member View Search
memberSearchInput?.addEventListener('input', (e) => {
    renderMembers(e.target.value.trim());
});

// فلاتر المنطقة والفئة
memberRegionFilter?.addEventListener('change', () => {
    renderMembers(memberSearchInput?.value?.trim() || '');
});
memberCategoryFilter?.addEventListener('change', () => {
    renderMembers(memberSearchInput?.value?.trim() || '');
});

// تعبئة قوائم الفلاتر من بيانات النظام
window.populateMemberFilters = function() {
    if (memberRegionFilter) {
        const currentVal = memberRegionFilter.value;
        memberRegionFilter.innerHTML = '<option value="">كل المناطق</option>' +
            systemData.regions.map(r => `<option value="${r.id}">${r.name}</option>`).join('');
        // استعادة القيمة إن كانت لا تزال موجودة
        if (currentVal && systemData.regions.some(r => String(r.id) === currentVal)) {
            memberRegionFilter.value = currentVal;
        }
    }
    if (memberCategoryFilter) {
        const currentVal = memberCategoryFilter.value;
        memberCategoryFilter.innerHTML = '<option value="">كل الفئات</option>' +
            systemData.categories.map((c, i) => `<option value="${i}">${getCategoryName(c)}</option>`).join('');
        if (currentVal && systemData.categories[parseInt(currentVal)]) {
            memberCategoryFilter.value = currentVal;
        }
    }
};

// تعبئة أولية وتحديث عند فتح الشاشة
populateMemberFilters();

// تحديث الفلاتر عند تغيير المناطق/الفئات من إعدادات النظام
document.addEventListener('click', (e) => {
    const navItem = e.target.closest('.nav-item');
    if (navItem && navItem.dataset.target === 'view-members') {
        setTimeout(populateMemberFilters, 50);
    }
});

// 2. Initial Setup for Reports View
window.renderRecentEventsForReports = function() {
    if (!recentEventsList) return;
    
    // Get last 5 events
    const sorted = [...eventsData].sort((a,b) => new Date(b.date) - new Date(a.date));
    const recent = sorted.slice(0, 5);
    
    if (recent.length === 0) {
        recentEventsList.innerHTML = '<p class="text-muted" style="text-align:center;">لا توجد مناسبات مسجلة.</p>';
        return;
    }
    
    recentEventsList.innerHTML = recent.map(event => {
        const typeName = systemData.eventTypes[event.typeId] || 'غير محدد';
        const regionName = systemData.regions.find(r => r.id === event.regionId)?.name || 'غير محدد';
        
        return `
            <div style="background: var(--bg-card); border: 1px solid var(--border); border-radius: 8px; padding: 1.2rem; display: flex; justify-content: space-between; align-items: center; box-shadow: var(--shadow-sm);">
                <div>
                    <h4 style="margin: 0 0 0.5rem 0; color: var(--text-main);">${typeName} (${regionName})</h4>
                    <span style="font-size: 0.85rem; color: var(--text-muted);"><i class="fa-regular fa-calendar"></i> ${event.date}</span>
                </div>
                <button class="btn-outline btn-sm" onclick="openEventAudit(${event.id})">التفاصيل والتدقيق <i class="fa-solid fa-arrow-left" style="margin-right:0.5rem;"></i></button>
            </div>
        `;
    }).join('');
};

// Initialize
renderRecentEventsForReports();

// 3. Global Search Logic
globalSearchInput?.addEventListener('input', (e) => {
    const term = e.target.value.trim().toLowerCase();
    
    if (term.length === 0) {
        reportsRecentContainer.classList.remove('hidden');
        reportsResultsContainer.classList.add('hidden');
        return;
    }
    
    reportsRecentContainer.classList.add('hidden');
    reportsResultsContainer.classList.remove('hidden');
    
    // Search Members
    const matchedMembers = membersData.filter(m => 
        m.name.toLowerCase().includes(term) || 
        m.phone.includes(term) ||
        (getCategoryName(systemData.categories[m.categoryId]) || '').toLowerCase().includes(term) ||
        (systemData.regions.find(r=>r.id===m.regionId)?.name || '').toLowerCase().includes(term)
    );
    
    // Search Events
    const matchedEvents = eventsData.filter(ev => {
        const typeName = (systemData.eventTypes[ev.typeId] || '').toLowerCase();
        const regionName = (systemData.regions.find(r => r.id === ev.regionId)?.name || '').toLowerCase();
        return ev.date.includes(term) || typeName.includes(term) || regionName.includes(term);
    });
    
    // Render Matched Members
    if (matchedMembers.length === 0) {
        searchMembersResults.innerHTML = '<p class="text-muted" style="text-align:center;">لا يوجد نتائج مشابهة</p>';
    } else {
        searchMembersResults.innerHTML = matchedMembers.map(m => `
            <div style="display:flex; justify-content:space-between; align-items:center; padding:1rem; border:1px solid var(--border); border-radius:6px; background:var(--bg-card); color:var(--text-main);">
                <div style="display:flex; align-items:center; gap:0.8rem;">
                    <img src="${m.photo}" style="width:36px; height:36px; border-radius:50%; object-fit:cover;">
                    <div>
                        <div style="font-weight:600; color:var(--text-main);">${m.name}</div>
                        <div style="font-size:0.8rem; color:var(--text-muted);">${getCategoryName(systemData.categories[m.categoryId]) || 'غير محدد'}</div>
                    </div>
                </div>
                <button class="btn-primary btn-sm" onclick="viewMemberProfile(${m.id})">الملف <i class="fa-solid fa-file-invoice" style="margin-right:0.3rem;"></i></button>
            </div>
        `).join('');
    }
    
    // Render Matched Events
    if (matchedEvents.length === 0) {
        searchEventsResults.innerHTML = '<p class="text-muted" style="text-align:center;">لا يوجد نتائج مشابهة</p>';
    } else {
        searchEventsResults.innerHTML = matchedEvents.map(ev => {
             const typeName = systemData.eventTypes[ev.typeId] || 'غير محدد';
             const regionName = systemData.regions.find(r => r.id === ev.regionId)?.name || 'غير محدد';
             return `
                <div style="display:flex; justify-content:space-between; align-items:center; padding:1rem; border:1px solid var(--border); border-radius:6px; background:var(--bg-card); color:var(--text-main);">
                    <div>
                        <div style="font-weight:600; color:var(--text-main);">${typeName} (${regionName})</div>
                        <div style="font-size:0.8rem; color:var(--text-muted);"><i class="fa-regular fa-calendar"></i> ${ev.date}</div>
                    </div>
                    <button class="btn-outline btn-sm" onclick="openEventAudit(${ev.id})">التفاصيل <i class="fa-solid fa-arrow-left" style="margin-right:0.3rem;"></i></button>
                </div>
             `;
        }).join('');
    }
});

// --- Fund Management Logic ---

// Change listener for Pay member selection
document.getElementById('fund-type')?.addEventListener('change', (e) => {
    const wrapper = document.getElementById('fund-member-select-wrapper');
    const select = document.getElementById('fund-member-select');
    if (e.target.value === 'pay') {
        wrapper.classList.remove('hidden');
        // Populate members
        select.innerHTML = '<option value="">-- اختر عضو --</option>' + 
            membersData.map(m => `<option value="${m.id}">${m.name}</option>`).join('');
    } else {
        wrapper.classList.add('hidden');
    }
});

window.addManualFundTransaction = function() {
    const desc = document.getElementById('fund-desc').value.trim();
    const type = document.getElementById('fund-type').value;
    const amount = parseFloat(document.getElementById('fund-amount').value);
    const memberId = document.getElementById('fund-member-select').value;
    
    if (!desc || isNaN(amount) || amount <= 0) {
        alert('يرجى إكمال جميع الحقول وإدخال مبلغ صحيح.');
        return;
    }

    let finalDesc = desc;
    if (type === 'pay' && memberId) {
        const member = membersData.find(m => m.id == memberId);
        if (member) finalDesc = `${desc} (${member.name})`;
    }

    fundTransactions.unshift({
        id: Date.now(),
        date: new Date().toISOString().split('T')[0],
        desc: finalDesc,
        type: (type === 'in') ? 'in' : 'out',
        amount: amount
    });
    const txKind = (type === 'in') ? 'وارد' : (type === 'pay' ? 'صرف لعضو' : 'صادر');
    logAction('fund', `معاملة صندوق يدوية (${txKind})`, `${finalDesc} — ${amount} د.إ`);
    scheduleSave();

    // Reset Form
    document.getElementById('fund-desc').value = '';
    document.getElementById('fund-amount').value = '';
    document.getElementById('fund-type').value = 'in';
    document.getElementById('fund-member-select-wrapper').classList.add('hidden');

    // إخفاء النموذج بعد التسجيل
    document.getElementById('fund-manual-form')?.classList.add('hidden');

    renderFund();
    alert('تم تسجيل المعاملة بنجاح.');
};

// زر فتح نموذج معاملة جديدة
document.getElementById('btn-toggle-fund-form')?.addEventListener('click', () => {
    const form = document.getElementById('fund-manual-form');
    if (form) {
        form.classList.toggle('hidden');
        if (!form.classList.contains('hidden')) {
            // تركيز تلقائي على حقل البيان
            setTimeout(() => document.getElementById('fund-desc')?.focus(), 50);
            form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    }
});

// زر إلغاء/إغلاق النموذج
document.getElementById('btn-close-fund-form')?.addEventListener('click', () => {
    document.getElementById('fund-manual-form')?.classList.add('hidden');
    document.getElementById('fund-desc').value = '';
    document.getElementById('fund-amount').value = '';
});

// حالة الفلتر الحالية في الصندوق
let fundFilterState = {
    type: 'all',  // all | in | out
    from: '',
    to: ''
};

function getFilteredFundTransactions() {
    return fundTransactions.filter(tx => {
        if (fundFilterState.type !== 'all' && tx.type !== fundFilterState.type) return false;
        if (fundFilterState.from && tx.date < fundFilterState.from) return false;
        if (fundFilterState.to && tx.date > fundFilterState.to) return false;
        return true;
    });
}

window.renderFund = function() {
    const tbody = document.getElementById('fund-transactions-body');
    const totalInEl = document.getElementById('fund-total-in');
    const totalOutEl = document.getElementById('fund-total-out');
    const balanceEl = document.getElementById('fund-total-balance');
    
    if (!tbody) return;
    
    // مزامنة قيمة حقل الرصيد الافتتاحي مع البيانات المخزنة
    const initInput = document.getElementById('initial-fund-input');
    if (initInput && document.activeElement !== initInput) {
        initInput.value = initialFundBalance;
    }

    // الإحصائيات الكلية (لا تتأثر بالفلتر — تعرض الرصيد الحقيقي)
    let grandIn = 0, grandOut = 0;
    fundTransactions.forEach(tx => {
        if (tx.type === 'in') grandIn += tx.amount;
        else grandOut += tx.amount;
    });

    // المعاملات المفلترة (هذه تعرض في الجدول)
    const filtered = getFilteredFundTransactions();
    let filteredIn = 0, filteredOut = 0;

    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding: 2rem; color: var(--text-muted);"><i class="fa-solid fa-inbox"></i> لا توجد معاملات تطابق الفلتر المحدد.</td></tr>';
    } else {
        tbody.innerHTML = filtered.map(tx => {
            if (tx.type === 'in') filteredIn += tx.amount;
            else filteredOut += tx.amount;

            const typeLabel = tx.type === 'in' ? 'وارد' : 'منصرف';
            const typeClass = tx.type === 'in' ? 'in' : 'out';
            const amountSign = tx.type === 'in' ? '+' : '-';
            const amountColor = tx.type === 'in' ? 'var(--teal)' : 'var(--rose)';

            return `
                <tr>
                    <td>${tx.date}</td>
                    <td>${tx.desc}</td>
                    <td><span class="badge ${typeClass}">${typeLabel}</span></td>
                    <td style="color: ${amountColor}; font-weight: bold;">${amountSign}${tx.amount} د.إ</td>
                </tr>
            `;
        }).join('');
    }

    // الإحصائيات الكلية (دائماً من كل المعاملات)
    const grandBalance = grandIn - grandOut;
    if(totalInEl) totalInEl.textContent = `${grandIn} د.إ`;
    if(totalOutEl) totalOutEl.textContent = `${grandOut} د.إ`;
    if(balanceEl) balanceEl.textContent = `${grandBalance} د.إ`;

    // ملخص الفلتر (يظهر فقط لو الفلتر نشط)
    const isFilterActive = fundFilterState.type !== 'all' || fundFilterState.from || fundFilterState.to;
    const filterSummary = document.getElementById('fund-filter-summary');
    if (filterSummary) {
        if (isFilterActive) {
            filterSummary.classList.remove('hidden');
            const typeText = fundFilterState.type === 'all' ? 'الكل' : (fundFilterState.type === 'in' ? 'وارد فقط' : 'صادر فقط');
            let periodText = 'كل الفترات';
            if (fundFilterState.from && fundFilterState.to) periodText = `من ${fundFilterState.from} إلى ${fundFilterState.to}`;
            else if (fundFilterState.from) periodText = `من ${fundFilterState.from}`;
            else if (fundFilterState.to) periodText = `حتى ${fundFilterState.to}`;
            const info = document.getElementById('fund-filter-info');
            if (info) info.textContent = `${typeText} — ${periodText} — ${filtered.length} معاملة`;
            const inEl = document.getElementById('fund-filter-in');
            const outEl = document.getElementById('fund-filter-out');
            const netEl = document.getElementById('fund-filter-net');
            if (inEl) inEl.textContent = `${filteredIn} د.إ`;
            if (outEl) outEl.textContent = `${filteredOut} د.إ`;
            if (netEl) netEl.textContent = `${filteredIn - filteredOut} د.إ`;
        } else {
            filterSummary.classList.add('hidden');
        }
    }

    // Sync Dashboard Stats
    updateDashboardStats();
};

// ─── ربط فلاتر الصندوق ───
document.getElementById('btn-fund-apply-filter')?.addEventListener('click', () => {
    fundFilterState.type = document.getElementById('fund-filter-type').value;
    fundFilterState.from = document.getElementById('fund-filter-from').value;
    fundFilterState.to = document.getElementById('fund-filter-to').value;
    renderFund();
});

document.getElementById('btn-fund-reset-filters')?.addEventListener('click', () => {
    fundFilterState = { type: 'all', from: '', to: '' };
    document.getElementById('fund-filter-type').value = 'all';
    document.getElementById('fund-filter-from').value = '';
    document.getElementById('fund-filter-to').value = '';
    renderFund();
});

// ─── طباعة تقرير الصندوق ───
document.getElementById('btn-fund-print-report')?.addEventListener('click', () => {
    printFundReport();
});

function printFundReport() {
    const filtered = getFilteredFundTransactions();
    if (filtered.length === 0) {
        if (!confirm('لا توجد معاملات تطابق الفلتر الحالي. هل تريد طباعة تقرير فارغ؟')) return;
    }

    let totalIn = 0, totalOut = 0;
    filtered.forEach(tx => {
        if (tx.type === 'in') totalIn += tx.amount;
        else totalOut += tx.amount;
    });
    const net = totalIn - totalOut;

    const typeText = fundFilterState.type === 'all' ? 'كل المعاملات' : (fundFilterState.type === 'in' ? 'الواردات فقط' : 'المصروفات فقط');
    let periodText = 'كل الفترات';
    if (fundFilterState.from && fundFilterState.to) periodText = `من ${fundFilterState.from} إلى ${fundFilterState.to}`;
    else if (fundFilterState.from) periodText = `من ${fundFilterState.from}`;
    else if (fundFilterState.to) periodText = `حتى ${fundFilterState.to}`;

    const today = new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });

    const rows = filtered.map((tx, idx) => {
        const typeLabel = tx.type === 'in' ? 'وارد' : 'منصرف';
        const color = tx.type === 'in' ? '#2e7d5b' : '#c25550';
        const bg = tx.type === 'in' ? '#e8f5f0' : '#fbebea';
        return `
            <tr>
                <td style="padding:8px; border:1px solid #ddd; text-align:center;">${idx + 1}</td>
                <td style="padding:8px; border:1px solid #ddd;">${tx.date}</td>
                <td style="padding:8px; border:1px solid #ddd;">${tx.desc}</td>
                <td style="padding:8px; border:1px solid #ddd; text-align:center;">
                    <span style="background:${bg}; color:${color}; padding:3px 10px; border-radius:12px; font-size:11px; font-weight:700;">${typeLabel}</span>
                </td>
                <td style="padding:8px; border:1px solid #ddd; text-align:center; color:${color}; font-weight:700;">${tx.type === 'in' ? '+' : '-'}${tx.amount}</td>
            </tr>
        `;
    }).join('');

    const html = `
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <title>تقرير الصندوق - فرقة دبا الحربية</title>
    <link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap" rel="stylesheet">
    <style>
        @page { size: A4; margin: 15mm; }
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Tajawal', Arial, sans-serif; direction: rtl; color: #1a1a1a; background: white; padding: 10px; }
        .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px double #9A7828; padding-bottom: 12px; margin-bottom: 20px; }
        .header h1 { font-size: 22px; color: #9A7828; font-weight: 800; }
        .header .subtitle { font-size: 13px; color: #666; margin-top: 4px; }
        .header-left { text-align: left; font-size: 12px; color: #555; }
        .title-box { text-align: center; padding: 12px; background: linear-gradient(135deg, #f5ecd4, #fbf6e6); border: 1px solid #e2c46e; border-radius: 8px; margin-bottom: 18px; }
        .title-box h2 { font-size: 18px; color: #333; margin: 0; }
        .title-box .period { font-size: 13px; color: #9A7828; margin-top: 4px; font-weight: 600; }
        .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 18px; }
        .stat { padding: 12px; border-radius: 8px; text-align: center; }
        .stat-in { background: #e8f5f0; border: 1px solid #90c7b3; }
        .stat-out { background: #fbebea; border: 1px solid #e6a8a6; }
        .stat-net { background: linear-gradient(135deg, #9A7828, #C9A84C); color: white; }
        .stat .label { font-size: 11px; opacity: 0.85; margin-bottom: 4px; }
        .stat .value { font-size: 18px; font-weight: 800; }
        .stat-in .value { color: #2e7d5b; }
        .stat-out .value { color: #c25550; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; }
        thead tr { background: #9A7828; color: white; }
        thead th { padding: 10px 8px; border: 1px solid #7a5f1f; font-weight: 700; }
        tbody tr:nth-child(even) { background: #fdfaf1; }
        tfoot tr { background: #f5ecd4; font-weight: 700; }
        .footer { margin-top: 30px; padding-top: 12px; border-top: 1px solid #ccc; display: flex; justify-content: space-between; font-size: 11px; color: #777; }
        .no-data { text-align: center; padding: 30px; background: #fafafa; border: 1px dashed #ccc; border-radius: 8px; color: #888; }
    </style>
</head>
<body>
    <div class="header">
        <div>
            <h1>فرقة دبا الحربية</h1>
            <div class="subtitle">نظام إدارة المناسبات والأعضاء — تقرير الصندوق المالي</div>
        </div>
        <div class="header-left">
            <div><strong>تاريخ الإصدار:</strong> ${today}</div>
        </div>
    </div>

    <div class="title-box">
        <h2>تقرير معاملات الصندوق</h2>
        <div class="period">${typeText} — ${periodText}</div>
    </div>

    <div class="stats">
        <div class="stat stat-in">
            <div class="label">إجمالي الواردات</div>
            <div class="value">${totalIn} د.إ</div>
        </div>
        <div class="stat stat-out">
            <div class="label">إجمالي المصروفات</div>
            <div class="value">${totalOut} د.إ</div>
        </div>
        <div class="stat stat-net">
            <div class="label">الصافي</div>
            <div class="value">${net} د.إ</div>
        </div>
    </div>

    ${filtered.length === 0 ? '<div class="no-data">لا توجد معاملات تطابق الفلتر المحدد.</div>' : `
    <table>
        <thead>
            <tr>
                <th style="width:40px;">#</th>
                <th>التاريخ</th>
                <th>البيان</th>
                <th style="width:80px;">النوع</th>
                <th style="width:100px;">المبلغ (د.إ)</th>
            </tr>
        </thead>
        <tbody>${rows}</tbody>
        <tfoot>
            <tr>
                <td colspan="3" style="padding:10px; border:1px solid #ddd; text-align:left;">الإجمالي</td>
                <td style="padding:10px; border:1px solid #ddd; text-align:center; color:#2e7d5b;">+${totalIn}</td>
                <td style="padding:10px; border:1px solid #ddd; text-align:center; color:#c25550;">-${totalOut}</td>
            </tr>
            <tr style="background: #9A7828; color: white;">
                <td colspan="4" style="padding:10px; border:1px solid #7a5f1f; text-align:left;">صافي الفترة</td>
                <td style="padding:10px; border:1px solid #7a5f1f; text-align:center; font-size:14px;">${net} د.إ</td>
            </tr>
        </tfoot>
    </table>
    `}

    <div class="footer">
        <div>© ${new Date().getFullYear()} فرقة دبا الحربية</div>
        <div>التوقيع المعتمد: ________________</div>
    </div>

    <script>
        window.addEventListener('load', function() {
            setTimeout(function() {
                window.print();
                setTimeout(function(){ window.close(); }, 500);
            }, 300);
        });
    </script>
</body>
</html>`;

    const w = window.open('', '_blank', 'width=900,height=700');
    if (!w) { alert('يرجى السماح بفتح النوافذ المنبثقة لطباعة التقرير.'); return; }
    w.document.open();
    w.document.write(html);
    w.document.close();
}

window.updateDashboardStats = function() {
    const dashMembers = document.getElementById('stat-total-members');
    const dashEvents = document.getElementById('stat-total-events');
    const dashFund = document.getElementById('stat-fund-balance');
    
    if(dashMembers) dashMembers.textContent = membersData.length;
    if(dashEvents) dashEvents.textContent = eventsData.length;
    
    // Calculate fund balance for dashboard from transactions
    if(dashFund) {
        const balance = fundTransactions.reduce((acc, tx) => 
            tx.type === 'in' ? acc + tx.amount : acc - tx.amount, 0);
        dashFund.textContent = `${balance} د.إ`;
    }
};

// Ensure Fund is rendered when navigating to it
document.addEventListener('click', (e) => {
    const navItem = e.target.closest('.nav-item');
    if (navItem && navItem.dataset.target === 'view-fund') {
        setTimeout(renderFund, 50);
    }
});

// --- User Management Logic ---

window.renderUsers = function() {
    const tbody = document.getElementById('users-table-body');
    if (!tbody) return;

    tbody.innerHTML = usersData.map(user => {
        const roleName = {
            system_admin: 'مدير نظام',
            admin: 'إداري',
            data_entry: 'مدخل بيانات'
        }[user.role] || user.role;

        const roleColor = {
            system_admin: '#20c997',
            admin: '#0d8abc',
            data_entry: '#adb5bd'
        }[user.role] || '#adb5bd';

        return `
            <tr>
                <td>
                    <div style="display:flex; align-items:center; gap:0.5rem;">
                        <div style="width:32px; height:32px; background:${roleColor}; color:white; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:0.8rem;">
                            <i class="fa-solid fa-user"></i>
                        </div>
                        <span style="font-weight:600;">${user.title}</span>
                    </div>
                </td>
                <td><code style="background:#f1f3f5; padding:2px 4px; border-radius:4px;">${user.username}</code></td>
                <td><span class="badge" style="background:${roleColor}">${roleName}</span></td>
                <td>
                    ${user.username === 'admin' ? 
                        '<span class="text-muted" style="font-size:0.8rem;">أساسي</span>' : 
                        `<button class="action-btn delete" onclick="deleteUser(${user.id})" title="حذف الحساب"><i class="fa-solid fa-user-minus"></i></button>`
                    }
                </td>
            </tr>
        `;
    }).join('');
};

document.getElementById('add-user-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = document.getElementById('new-user-username').value.trim();
    const password = document.getElementById('new-user-password').value.trim();
    const role = document.getElementById('new-user-role').value;

    if (usersData.some(u => u.username === username)) {
        alert('اسم المستخدم موجود بالفعل. يرجى اختيار اسم آخر.');
        return;
    }

    const roleTitles = {
        system_admin: 'مدير النظام',
        admin: 'إداري',
        data_entry: 'مدخل بيانات'
    };

    const newUser = {
        id: Date.now(),
        title: roleTitles[role],
        username: username,
        password: password,
        role: role
    };

    usersData.push(newUser);
    logAction('user', 'إنشاء مستخدم جديد', `${newUser.username} — ${newUser.title}`);
    scheduleSave();
    renderUsers();
    e.target.reset();
    alert('تم إنشاء حساب المستخدم بنجاح.');
});

window.deleteUser = function(id) {
    if (confirm('هل أنت متأكد من حذف هذا المستخدم؟ لن يتمكن من دخول النظام مرة أخرى.')) {
        const u = usersData.find(x => x.id === id);
        usersData = usersData.filter(u => u.id !== id);
        logAction('user', 'حذف مستخدم', u ? `${u.username} — ${u.title}` : `id=${id}`);
        scheduleSave();
        renderUsers();
    }
};

// Ensure Users list is rendered when navigating to it
document.addEventListener('click', (e) => {
    const navItem = e.target.closest('.nav-item');
    if (navItem && navItem.dataset.target === 'view-users') {
        setTimeout(renderUsers, 50);
    }
});

// Initial call
renderUsers();

// ═══════════════════════════════════════════════════════════════════
// 📋 سجل التدقيق — العرض، الفلاتر، التصدير، المسح
// ═══════════════════════════════════════════════════════════════════

/** التحقق من صلاحية مدير النظام لإظهار قسم السجل */
function _canViewAuditLog() {
    return currentUser && currentUser.role === 'system_admin';
}

/** إخفاء/إظهار قسم السجل حسب الصلاحية */
function _toggleAuditLogVisibility() {
    const section = document.getElementById('audit-log-section');
    if (!section) return;
    section.style.display = _canViewAuditLog() ? '' : 'none';
}

/** تنسيق الطابع الزمني بشكل عربي مقروء */
function _formatTimestamp(iso) {
    try {
        const d = new Date(iso);
        const date = d.toLocaleDateString('en-GB'); // dd/mm/yyyy
        const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        return { date, time, full: `${date} - ${time}` };
    } catch (_) {
        return { date: iso, time: '', full: iso };
    }
}

/** ألوان وأيقونات حسب التصنيف */
const _AUDIT_CATEGORIES = {
    auth:     { label: 'دخول/خروج',  icon: 'fa-right-to-bracket', color: '#5f9ea0' },
    member:   { label: 'الأعضاء',     icon: 'fa-user',             color: '#c9a84c' },
    event:    { label: 'المناسبات',  icon: 'fa-calendar-days',    color: '#4ade80' },
    fund:     { label: 'الصندوق',    icon: 'fa-vault',            color: '#60a5fa' },
    user:     { label: 'المستخدمون', icon: 'fa-users-cog',        color: '#a78bfa' },
    settings: { label: 'الإعدادات',  icon: 'fa-cog',              color: '#fb923c' },
    system:   { label: 'النظام',     icon: 'fa-microchip',        color: '#94a3b8' }
};

/** تعبئة قائمة المستخدمين في الفلتر */
function _populateAuditUsersFilter() {
    const sel = document.getElementById('audit-filter-user');
    if (!sel) return;
    const seen = new Set();
    const opts = ['<option value="">كل المستخدمين</option>'];
    auditLog.forEach(entry => {
        if (entry.username && !seen.has(entry.username)) {
            seen.add(entry.username);
            opts.push(`<option value="${entry.username}">${entry.userTitle || entry.username} (${entry.username})</option>`);
        }
    });
    const currentVal = sel.value;
    sel.innerHTML = opts.join('');
    if (currentVal) sel.value = currentVal;
}

/** الفلاتر المُطبَّقة الحالية */
function _getCurrentAuditFilters() {
    return {
        category: document.getElementById('audit-filter-category')?.value || '',
        username: document.getElementById('audit-filter-user')?.value || '',
        fromDate: document.getElementById('audit-filter-from')?.value || '',
        toDate:   document.getElementById('audit-filter-to')?.value || '',
        search:   (document.getElementById('audit-filter-search')?.value || '').trim().toLowerCase()
    };
}

/** فلترة السجل */
function _filterAuditLog(entries, filters) {
    return entries.filter(e => {
        if (filters.category && e.category !== filters.category) return false;
        if (filters.username && e.username !== filters.username) return false;
        if (filters.fromDate || filters.toDate) {
            const entryDate = (e.timestamp || '').slice(0, 10); // YYYY-MM-DD
            if (filters.fromDate && entryDate < filters.fromDate) return false;
            if (filters.toDate && entryDate > filters.toDate) return false;
        }
        if (filters.search) {
            const s = filters.search;
            const haystack = `${e.action} ${e.details} ${e.username} ${e.userTitle}`.toLowerCase();
            if (!haystack.includes(s)) return false;
        }
        return true;
    });
}

/** عرض السجل في الجدول */
function renderAuditLog() {
    if (!_canViewAuditLog()) { _toggleAuditLogVisibility(); return; }
    _toggleAuditLogVisibility();
    _populateAuditUsersFilter();

    const tbody = document.getElementById('audit-log-tbody');
    const summary = document.getElementById('audit-log-summary');
    if (!tbody) return;

    const filters = _getCurrentAuditFilters();
    const filtered = _filterAuditLog(auditLog, filters);

    if (summary) {
        summary.innerHTML = filtered.length === auditLog.length
            ? `<i class="fa-solid fa-info-circle"></i> إجمالي ${auditLog.length} إدخال`
            : `<i class="fa-solid fa-filter"></i> عرض ${filtered.length} من إجمالي ${auditLog.length} إدخال`;
    }

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:2rem; color:var(--text-muted);"><i class="fa-solid fa-inbox" style="font-size:2rem; display:block; margin-bottom:0.5rem; opacity:0.5;"></i>لا توجد إدخالات مطابقة</td></tr>`;
        return;
    }

    const escapeHtml = (s) => String(s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

    tbody.innerHTML = filtered.map(entry => {
        const ts = _formatTimestamp(entry.timestamp);
        const cat = _AUDIT_CATEGORIES[entry.category] || _AUDIT_CATEGORIES.system;
        return `
            <tr>
                <td style="white-space:nowrap;">
                    <div style="font-weight:600; color:var(--text-main);">${ts.date}</div>
                    <div style="color:var(--text-muted); font-size:0.8rem; direction:ltr; text-align:right;">${ts.time}</div>
                </td>
                <td>
                    <div style="font-weight:600;">${escapeHtml(entry.userTitle || entry.username)}</div>
                    <div style="color:var(--text-muted); font-size:0.78rem;">${escapeHtml(entry.username)}</div>
                </td>
                <td>
                    <span class="badge" style="background:${cat.color}26; color:${cat.color}; border:1px solid ${cat.color}55;">
                        <i class="fa-solid ${cat.icon}"></i> ${cat.label}
                    </span>
                </td>
                <td style="font-weight:500;">${escapeHtml(entry.action)}</td>
                <td style="color:var(--text-muted); font-size:0.88rem;">${escapeHtml(entry.details) || '—'}</td>
            </tr>
        `;
    }).join('');
}

/** تصدير السجل كملف CSV */
window.exportAuditLog = function() {
    if (!_canViewAuditLog()) { alert('غير مصرح.'); return; }
    if (auditLog.length === 0) { alert('السجل فارغ، لا شيء للتصدير.'); return; }

    const filters = _getCurrentAuditFilters();
    const data = _filterAuditLog(auditLog, filters);

    // CSV مع BOM لدعم العربية في Excel
    const headers = ['التاريخ', 'الوقت', 'المستخدم (الاسم)', 'اسم الدخول', 'الصلاحية', 'التصنيف', 'الإجراء', 'التفاصيل'];
    const rows = data.map(e => {
        const ts = _formatTimestamp(e.timestamp);
        const cat = (_AUDIT_CATEGORIES[e.category] || _AUDIT_CATEGORIES.system).label;
        return [ts.date, ts.time, e.userTitle, e.username, e.role, cat, e.action, e.details];
    });
    const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = '\ufeff' + [headers, ...rows].map(r => r.map(escape).join(',')).join('\r\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    a.href = url;
    a.download = `audit_log_${stamp}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    logAction('system', 'تصدير سجل التدقيق', `${data.length} إدخال`);
};

/** مسح السجل (مدير النظام فقط) */
window.clearAuditLog = function() {
    if (!_canViewAuditLog()) { alert('غير مصرح.'); return; }
    if (!confirm(`⚠ تحذير!\n\nسيتم حذف جميع إدخالات سجل التدقيق (${auditLog.length} إدخال) بشكل نهائي.\nهذا الإجراء لا يمكن التراجع عنه.\n\nهل أنت متأكد؟`)) return;
    if (!confirm('تأكيد ثانٍ: هل تريد فعلاً مسح كامل السجل؟')) return;
    
    const oldCount = auditLog.length;
    auditLog = [];
    // تسجيل عملية المسح ذاتها (سجل جديد بعد المسح)
    logAction('system', 'مسح سجل التدقيق', `حُذف ${oldCount} إدخال`);
    scheduleSave();
    renderAuditLog();
    alert(`✓ تم مسح ${oldCount} إدخال من السجل.`);
};

// ربط أحداث الفلاتر
['audit-filter-category', 'audit-filter-user', 'audit-filter-from', 'audit-filter-to'].forEach(id => {
    document.getElementById(id)?.addEventListener('change', renderAuditLog);
});
// البحث النصي بـ debounce خفيف
let _auditSearchTimer;
document.getElementById('audit-filter-search')?.addEventListener('input', () => {
    clearTimeout(_auditSearchTimer);
    _auditSearchTimer = setTimeout(renderAuditLog, 200);
});

// عرض السجل عند فتح صفحة المستخدمين
document.addEventListener('click', (e) => {
    const navItem = e.target.closest('.nav-item');
    if (navItem && navItem.dataset.target === 'view-users') {
        setTimeout(() => {
            _toggleAuditLogVisibility();
            if (_canViewAuditLog()) renderAuditLog();
        }, 60);
    }
});

// إخفاء قسم السجل افتراضياً حتى يتم تسجيل دخول مدير النظام
_toggleAuditLogVisibility();

// --- Home / Dashboard Leaderboard Logic ---

window.calculateMemberRating = function(memberId) {
    if (eventsData.length === 0) return 5; // Default for new system

    // Participations where they were actually checked (not necessarily just 'selected' if we want to be strict, but let's use selected)
    const participations = eventsData.filter(ev => ev.selectedMembers.includes(memberId));
    const attendedCount = participations.length;
    
    let totalDeductions = 0;
    let totalExcuses = 0;
    
    participations.forEach(ev => {
        const mtxs = (ev.auditTransactions || []).filter(t => t.memberId === memberId);
        mtxs.forEach(t => {
            if (t.type === 'اعتذار') totalExcuses++;
            if (t.type === 'خصم' || t.type === 'تأخير') totalDeductions++;
        });
    });

    /**
     * Rating formula (0-5 stars):
     * Ideal member: Attends all events (AttendRate = 1), zero excuses, zero deductions.
     * Penalty: -1.5 per excuse, -1 per deduction.
     * AttendFactor: (AttendedCount / TotalEvents_Recorded) * 5.
     */
    const totalEventsCount = Math.max(eventsData.length, 1);
    const attendanceFactor = (attendedCount / totalEventsCount) * 5;
    const excusePenalty = totalExcuses * 1.5;
    const deductionPenalty = totalDeductions * 1.0;
    
    const finalScore = attendanceFactor - excusePenalty - deductionPenalty;
    return Math.max(0, Math.min(5, finalScore)); // Clamp between 0 and 5
};

window.renderLeaderboard = function() {
    const tbody = document.getElementById('leaderboard-body');
    if (!tbody) return;

    // Calculate rating for each member
    const scoredMembers = membersData.map(m => {
        const rating = calculateMemberRating(m.id);
        const attended = eventsData.filter(ev => ev.selectedMembers.includes(m.id)).length;
        return { ...m, rating, attended };
    });

    // Sort by rating desc
    scoredMembers.sort((a, b) => b.rating - a.rating);

    tbody.innerHTML = scoredMembers.slice(0, 10).map((m, index) => {
        const stars = Math.round(m.rating);
        let starsHtml = '';
        for (let i = 1; i <= 5; i++) {
            if (i <= stars) {
                starsHtml += '<i class="fa-solid fa-star" style="color:#fcc419;"></i>';
            } else {
                starsHtml += '<i class="fa-regular fa-star" style="color:#dee2e6;"></i>';
            }
        }

        const rankBadge = index === 0 ? '<i class="fa-solid fa-crown" style="color:#fcc419;"></i>' : 
                          index === 1 ? '<i class="fa-solid fa-medal" style="color:#adb5bd;"></i>' :
                          index === 2 ? '<i class="fa-solid fa-medal" style="color:#cd7f32;"></i>' :
                          `#${index + 1}`;

        return `
            <tr>
                <td style="font-weight:bold; font-size:1.1rem; color:var(--primary); text-align:center;">${rankBadge}</td>
                <td>
                    <div style="display:flex; align-items:center; gap:0.5rem;">
                        <img src="${m.photo}" style="width:28px; height:28px; border-radius:50%;">
                        <span>${m.name}</span>
                    </div>
                </td>
                <td><span class="badge" style="background:#f1f3f5; color:var(--text-muted);">${getCategoryName(systemData.categories[m.categoryId]) || ''}</span></td>
                <td><strong style="color:#20c997;">${m.attended}</strong> مناسبات</td>
                <td>${starsHtml} <span style="font-size:0.8rem; color:#adb5bd; margin-right:5px;">(${m.rating.toFixed(1)})</span></td>
            </tr>
        `;
    }).join('');
};

// Initial call for first view
setTimeout(renderLeaderboard, 100);

// Ensure Leaderboard is rendered when navigating to dashboard
document.addEventListener('click', (e) => {
    const navItem = e.target.closest('.nav-item');
    if (navItem && navItem.dataset.target === 'view-dashboard') {
        setTimeout(renderLeaderboard, 50);
    }
});
