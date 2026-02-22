// ==========================================
// RESEARCH LOGGER 2.0 (DIGITAL PHENOTYPING)
// ==========================================

let isRecording = false;
let currentLabel = 0; // 0 = Норма, 1 = Тильт
let logs = [];
let intervalId = null;

// --- МЕТРИКИ ОКНА (Сбрасываются каждые 5 сек) ---
let windowClicks = 0;
let windowRageClicks = 0;
let mouseDist = 0;
let mousePoints = []; // Для расчета туннельного зрения
let gameSwitches = 0;
let lastClickTime = 0;

// --- КОНТЕКСТНЫЕ МЕТРИКИ (Сохраняются между окнами) ---
let lastBet = 0;
let lastBalance = parseFloat(localStorage.getItem('grand_palace_balance')) || 150000;
let lossStreak = 0;
let lastPlayTime = Date.now();
let isChasingLoss = 0; // Флаг: 1 если повысил ставку после проигрыша

// --- UI Логгера ---
const loggerUI = document.createElement('div');
loggerUI.style.cssText = `
    position: fixed; bottom: 15px; right: 15px; background: rgba(15, 25, 35, 0.95); 
    padding: 15px; border: 2px solid #14ffec; color: #fff; z-index: 9999;
    font-family: monospace; border-radius: 12px; display: flex; flex-direction: column; gap: 10px;
    box-shadow: 0 0 20px rgba(0,0,0,0.8); width: 280px;
`;
loggerUI.innerHTML = `
    <h3 style="margin:0; color: #14ffec; font-size: 14px;">🧠 AI RESEARCH DATASET</h3>
    <div style="font-size: 12px; color: #8b9eb7;">Status: <span id="recStatus" style="color:#ff4444; font-weight:bold;">STOPPED</span></div>
    <div style="font-size: 12px; color: #8b9eb7;">Samples: <span id="sampleCount" style="color:#fff;">0</span></div>
    <div style="display:flex; gap:5px; margin-top: 5px;">
        <button id="btnRecNorm" style="flex:1; background:#00e700; color:#000; padding:8px; border:none; border-radius:6px; cursor:pointer; font-weight:bold;">[0] НОРМА</button>
        <button id="btnRecTilt" style="flex:1; background:#ff4444; color:#fff; padding:8px; border:none; border-radius:6px; cursor:pointer; font-weight:bold;">[1] ТИЛЬТ</button>
    </div>
    <button id="btnDownloadCsv" style="background:#2a3746; color:#14ffec; padding:8px; border:1px solid #14ffec; border-radius:6px; cursor:pointer; margin-top:5px;">📥 СКАЧАТЬ .CSV</button>
`;
document.body.appendChild(loggerUI);

// --- ОТСЛЕЖИВАНИЕ СОБЫТИЙ ---

// 1. Движение мыши (Дистанция и Туннельное зрение)
document.addEventListener('mousemove', (e) => {
    if (!isRecording) return;
    if (mousePoints.length > 0) {
        const lastP = mousePoints[mousePoints.length - 1];
        mouseDist += Math.sqrt(Math.pow(e.clientX - lastP.x, 2) + Math.pow(e.clientY - lastP.y, 2));
    }
    // Сохраняем каждую 5-ю точку для оптимизации
    if (Math.random() > 0.8) mousePoints.push({x: e.clientX, y: e.clientY});
});

// 2. Клики и Rage Clicks
document.addEventListener('click', (e) => {
    if (!isRecording) return;
    windowClicks++;
    
    const now = Date.now();
    // Если между кликами меньше 300мс — это Rage Click
    if (now - lastClickTime < 300) windowRageClicks++;
    lastClickTime = now;
});

// 3. Отслеживание смены игр
document.querySelectorAll('.nav-item, .game-card').forEach(btn => {
    btn.addEventListener('click', () => { if (isRecording) gameSwitches++; });
});

// 4. Глубокий перехват: Ставки, Баланс и Loss Chasing
document.body.addEventListener('click', (e) => {
    if (e.target.id === 'actionPlay' && isRecording) {
        const currentBet = parseFloat(document.getElementById('gameBetInput').value) || 0;
        const currentBalance = parseFloat(document.getElementById('ingameBalance').innerText) || 0;
        
        // IBI (Время между ставками)
        const ibi = Date.now() - lastPlayTime;
        lastPlayTime = Date.now();

        // Проверяем результат прошлой ставки
        if (currentBalance < lastBalance) {
            lossStreak++;
            // Если проиграл и ПОВЫСИЛ ставку -> Loss Chasing
            if (currentBet > lastBet) isChasingLoss = 1;
            else isChasingLoss = 0;
        } else if (currentBalance > lastBalance) {
            lossStreak = 0;
            isChasingLoss = 0;
        }

        lastBet = currentBet;
        lastBalance = currentBalance;
    }
});

// --- ГЕНЕРАЦИЯ СРЕЗА (SNAPSHOT) ---
function captureSnapshot() {
    // Вычисляем площадь туннельного зрения (Bounding Box мыши)
    let area = 0;
    if (mousePoints.length > 2) {
        const xs = mousePoints.map(p => p.x);
        const ys = mousePoints.map(p => p.y);
        const width = Math.max(...xs) - Math.min(...xs);
        const height = Math.max(...ys) - Math.min(...ys);
        area = Math.round(width * height);
    }

    const currentBalance = parseFloat(document.getElementById('ingameBalance')?.innerText) || lastBalance;
    const currentBet = parseFloat(document.getElementById('gameBetInput')?.value) || lastBet;
    
    // Bet-to-Balance Ratio (Процент ставки от баланса)
    const bbr = currentBalance > 0 ? (currentBet / currentBalance).toFixed(4) : 0;
    
    // Время суток (0-23)
    const hour = new Date().getHours();

    const snapshot = {
        hour: hour,
        clicks: windowClicks,
        rage_clicks: windowRageClicks,
        mouse_dist: Math.round(mouseDist),
        mouse_area: area, // Чем меньше, тем больше туннельное зрение
        ibi: Date.now() - lastPlayTime > 10000 ? 10000 : Date.now() - lastPlayTime, // Максимум 10 сек (простой)
        bbr: bbr,
        loss_streak: lossStreak,
        loss_chasing: isChasingLoss,
        game_switches: gameSwitches,
        label: currentLabel
    };

    logs.push(snapshot);
    document.getElementById('sampleCount').innerText = logs.length;

    // Сброс оконных метрик
    windowClicks = 0;
    windowRageClicks = 0;
    mouseDist = 0;
    mousePoints = [];
    gameSwitches = 0;
    
    // Визуальный отклик (мигание панели)
    loggerUI.style.borderColor = currentLabel === 0 ? '#00e700' : '#ff4444';
    setTimeout(() => loggerUI.style.borderColor = '#14ffec', 200);
}

// --- УПРАВЛЕНИЕ ---
function startRecording(label) {
    if (isRecording) stopRecording();
    isRecording = true;
    currentLabel = label;
    
    const statusEl = document.getElementById('recStatus');
    statusEl.innerText = label === 0 ? "RECORDING (NORMAL)" : "RECORDING (TILT)";
    statusEl.style.color = label === 0 ? "#00e700" : "#ff4444";
    
    intervalId = setInterval(captureSnapshot, 5000); // Срез каждые 5 секунд
}

function stopRecording() {
    isRecording = false;
    clearInterval(intervalId);
    document.getElementById('recStatus').innerText = "STOPPED";
    document.getElementById('recStatus').style.color = "#ff4444";
}

document.getElementById('btnRecNorm').onclick = () => startRecording(0);
document.getElementById('btnRecTilt').onclick = () => startRecording(1);

document.getElementById('btnDownloadCsv').onclick = () => {
    stopRecording();
    if (logs.length === 0) return alert("Нет данных для скачивания!");
    
    const headers = Object.keys(logs[0]).join(",");
    const rows = logs.map(obj => Object.values(obj).join(",")).join("\n");
    const csvContent = "data:text/csv;charset=utf-8," + headers + "\n" + rows;
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `casino_ai_dataset_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
};