const themes = {
    neon: ['🍒', '🍋', '⭐', '🍉', '🔔', '💎'],
    egypt: ['👁️', '🐈', '☥', '🏺', '🐫', '🦂'],
    cyber: ['👾', '🤖', '🔋', '💾', '💿', '🕹️']
};

let currentTheme = 'neon';
let balance = localStorage.getItem('casinoBalance') ? parseInt(localStorage.getItem('casinoBalance')) : 50000;
let stats = localStorage.getItem('casinoStats') ? JSON.parse(localStorage.getItem('casinoStats')) : { neon: 0, egypt: 0, cyber: 0 };
let lossStreak = false;

const balanceEl = document.getElementById('balance');
const betInput = document.getElementById('betAmount');
const statusMsg = document.getElementById('statusMessage');
const spinBtn = document.getElementById('spinButton');
const decBetBtn = document.getElementById('decreaseBet');
const incBetBtn = document.getElementById('increaseBet');
const symEls = [document.getElementById('sym1'), document.getElementById('sym2'), document.getElementById('sym3')];
const slotMachine = document.getElementById('slotMachine');
const tabBtns = document.querySelectorAll('.tab-btn');
const depositBtn = document.getElementById('depositBtn');
const depositModal = document.getElementById('depositModal');
const closeModal = document.getElementById('closeModal');
const depAmts = document.querySelectorAll('.dep-amt');
const winLine = document.querySelector('.win-line');

balanceEl.textContent = balance;

function updateBalance() {
    balanceEl.textContent = balance;
    localStorage.setItem('casinoBalance', balance);
}

function saveStats() {
    localStorage.setItem('casinoStats', JSON.stringify(stats));
}

tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        tabBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentTheme = btn.getAttribute('data-game');
        document.body.setAttribute('data-theme', currentTheme);
        symEls.forEach(el => el.textContent = themes[currentTheme][0]);
        statusMsg.textContent = "СЛОТ ИЗМЕНЕН";
        winLine.style.display = 'none';
    });
});

depositBtn.addEventListener('click', () => {
    depositModal.style.display = 'flex';
});

closeModal.addEventListener('click', () => {
    depositModal.style.display = 'none';
});

depAmts.forEach(btn => {
    btn.addEventListener('click', () => {
        const amount = parseInt(btn.getAttribute('data-amount'));
        balance += amount;
        updateBalance();
        depositModal.style.display = 'none';
        statusMsg.textContent = `ПОПОЛНЕНО: ${amount} KZT`;
    });
});

decBetBtn.addEventListener('click', () => {
    let currentBet = parseInt(betInput.value);
    if (currentBet > 100) betInput.value = currentBet - 100;
});

incBetBtn.addEventListener('click', () => {
    let currentBet = parseInt(betInput.value);
    if (currentBet < balance) betInput.value = currentBet + 100;
});

document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.shiftKey && e.code === 'KeyL') {
        lossStreak = !lossStreak;
    }
});

spinBtn.addEventListener('click', () => {
    let bet = parseInt(betInput.value);
    if (bet > balance || bet <= 0) {
        statusMsg.textContent = "НЕДОСТАТОЧНО СРЕДСТВ";
        return;
    }

    balance -= bet;
    updateBalance();
    stats[currentTheme]++;
    saveStats();

    statusMsg.textContent = "КРУТИМ...";
    spinBtn.disabled = true;
    slotMachine.classList.remove('win-animation');
    winLine.style.display = 'none';

    symEls.forEach(el => {
        el.textContent = '🎰';
        el.classList.add('spinning');
    });

    setTimeout(() => {
        symEls.forEach(el => el.classList.remove('spinning'));

        const currentSymbols = themes[currentTheme];
        let resultSymbols = [];

        if (lossStreak) {
            resultSymbols = [
                currentSymbols[Math.floor(Math.random() * currentSymbols.length)],
                currentSymbols[Math.floor(Math.random() * currentSymbols.length)],
                currentSymbols[Math.floor(Math.random() * currentSymbols.length)]
            ];
            if (resultSymbols[0] === resultSymbols[1] && resultSymbols[1] === resultSymbols[2]) {
                resultSymbols[2] = currentSymbols[(currentSymbols.indexOf(resultSymbols[2]) + 1) % currentSymbols.length];
            }
        } else {
            const isWin = Math.random() > 0.8;
            if (isWin) {
                const winSym = currentSymbols[Math.floor(Math.random() * currentSymbols.length)];
                resultSymbols = [winSym, winSym, winSym];
            } else {
                resultSymbols = [
                    currentSymbols[Math.floor(Math.random() * currentSymbols.length)],
                    currentSymbols[Math.floor(Math.random() * currentSymbols.length)],
                    currentSymbols[Math.floor(Math.random() * currentSymbols.length)]
                ];
                if (resultSymbols[0] === resultSymbols[1] && resultSymbols[1] === resultSymbols[2]) {
                    resultSymbols[2] = currentSymbols[(currentSymbols.indexOf(resultSymbols[2]) + 1) % currentSymbols.length];
                }
            }
        }

        symEls.forEach((el, index) => el.textContent = resultSymbols[index]);

        if (resultSymbols[0] === resultSymbols[1] && resultSymbols[1] === resultSymbols[2]) {
            const winAmount = bet * 5;
            balance += winAmount;
            updateBalance();
            statusMsg.textContent = `ВЫИГРЫШ: ${winAmount} KZT!`;
            slotMachine.classList.add('win-animation');
            winLine.style.display = 'block';
        } else {
            statusMsg.textContent = "ПОПРОБУЙТЕ ЕЩЕ РАЗ";
        }

        spinBtn.disabled = false;
    }, 1500);
});