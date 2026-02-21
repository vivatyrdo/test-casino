let recording = false;
let currentLabel = 0; // 0 = Calm (Спокойно), 1 = Tilt (Тильт/Агрессия)
let logs = [];
let mouseDistance = 0;
let clickCount = 0;
let betChanges = 0;
let lastMouseX = 0;
let lastMouseY = 0;
let intervalId = null;

// UI Логгера
const loggerUI = document.createElement('div');
loggerUI.style.cssText = `
    position: fixed; bottom: 10px; left: 10px; background: rgba(0,0,0,0.9); 
    padding: 15px; border: 2px solid #00f0ff; color: #fff; z-index: 9999;
    font-family: monospace; border-radius: 10px; display: flex; flex-direction: column; gap: 10px;
`;
loggerUI.innerHTML = `
    <h3 style="margin:0; color: #00f0ff;">DATA LOGGER</h3>
    <div>Status: <span id="recStatus" style="color:red">STOPPED</span></div>
    <div>Samples: <span id="sampleCount">0</span></div>
    <div style="display:flex; gap:5px;">
        <button id="btnNormal" style="background:#00ff00; padding:5px; cursor:pointer;">REC NORMAL (0)</button>
        <button id="btnTilt" style="background:#ff0000; color:white; padding:5px; cursor:pointer;">REC TILT (1)</button>
    </div>
    <button id="btnDownload" style="background:#ffff00; padding:5px; cursor:pointer;">DOWNLOAD CSV</button>
`;
document.body.appendChild(loggerUI);

// Отслеживание событий
document.addEventListener('mousemove', (e) => {
    if (!recording) return;
    if (lastMouseX !== 0 && lastMouseY !== 0) {
        const dist = Math.sqrt(Math.pow(e.clientX - lastMouseX, 2) + Math.pow(e.clientY - lastMouseY, 2));
        mouseDistance += dist;
    }
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
});

document.addEventListener('mousedown', () => {
    if (recording) clickCount++;
});

// Отслеживание изменения ставок (добавь ID к своим кнопкам ставок если нужно, или лови глобально)
document.getElementById('increaseBet').addEventListener('click', () => { if(recording) betChanges++; });
document.getElementById('decreaseBet').addEventListener('click', () => { if(recording) betChanges++; });

// Функция записи среза данных (каждые 3 секунды)
function captureSnapshot() {
    // Вектор признаков (Features)
    const snapshot = {
        timestamp: Date.now(),
        mouse_distance: Math.round(mouseDistance),
        click_count: clickCount,
        bet_changes: betChanges,
        label: currentLabel
    };
    
    logs.push(snapshot);
    document.getElementById('sampleCount').innerText = logs.length;

    // Сброс счетчиков
    mouseDistance = 0;
    clickCount = 0;
    betChanges = 0;
    
    // Мигание интерфейса для визуализации записи
    loggerUI.style.borderColor = currentLabel === 0 ? '#00ff00' : '#ff0000';
    setTimeout(() => loggerUI.style.borderColor = '#00f0ff', 200);
}

// Управление кнопками
document.getElementById('btnNormal').addEventListener('click', () => startRecording(0));
document.getElementById('btnTilt').addEventListener('click', () => startRecording(1));

document.getElementById('btnDownload').addEventListener('click', () => {
    stopRecording();
    let csvContent = "data:text/csv;charset=utf-8,timestamp,mouse_distance,click_count,bet_changes,label\n";
    logs.forEach(row => {
        csvContent += `${row.timestamp},${row.mouse_distance},${row.click_count},${row.bet_changes},${row.label}\n`;
    });
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "casino_dataset.csv");
    document.body.appendChild(link);
    link.click();
});

function startRecording(label) {
    if (recording) stopRecording();
    recording = true;
    currentLabel = label;
    document.getElementById('recStatus').innerText = label === 0 ? "RECORDING (NORMAL)" : "RECORDING (TILT)";
    document.getElementById('recStatus').style.color = label === 0 ? "#00ff00" : "#ff0000";
    
    // Интервал сбора данных: каждые 3 секунды
    intervalId = setInterval(captureSnapshot, 3000);
}

function stopRecording() {
    recording = false;
    clearInterval(intervalId);
    document.getElementById('recStatus').innerText = "STOPPED";
    document.getElementById('recStatus').style.color = "red";
    mouseDistance = 0;
    clickCount = 0;
    betChanges = 0;
}