// script.js – полностью автономная версия (без сервера)

// ==================== СОСТОЯНИЕ ====================
let balance = 0;
let energy = 1000;
let maxEnergy = 3000;
let energyRecoveryPerSec = 2;
let profitPerClick = 0.00001;
let passiveIncomePerSec = 0;

let totalClicks = 0;
let currentLeague = 'bronze'; // bronze, silver, gold

// Улучшения
const upgrades = [
    {
        name: '💪 Сила клика',
        emoji: '💪',
        basePrice: 10,
        priceMultiplier: 1.8,
        level: 0,
        effectPerLevel: 0.00002,
        getCurrentEffect() { return this.level * this.effectPerLevel; },
        getDescription() { return `+${this.effectPerLevel.toFixed(5)} за клик`; }
    },
    {
        name: '⚡ Регенерация',
        emoji: '🔋',
        basePrice: 15,
        priceMultiplier: 1.6,
        level: 0,
        effectPerLevel: 0.5,
        getCurrentEffect() { return this.level * this.effectPerLevel; },
        getDescription() { return `+${this.effectPerLevel.toFixed(1)} эн/сек`; }
    },
    {
        name: '🔋 Запас энергии',
        emoji: '📈',
        basePrice: 20,
        priceMultiplier: 1.7,
        level: 0,
        effectPerLevel: 50,
        getCurrentEffect() { return this.level * this.effectPerLevel; },
        getDescription() { return `+${this.effectPerLevel} макс. энергии`; }
    },
    {
        name: '💰 Пассивный доход',
        emoji: '💸',
        basePrice: 25,
        priceMultiplier: 1.9,
        level: 0,
        effectPerLevel: 0.00001,
        getCurrentEffect() { return this.level * this.effectPerLevel; },
        getDescription() { return `+${this.effectPerLevel.toFixed(5)}/сек`; }
    }
];

// Друзья
let friends = [
    { id: 1, name: 'T34', avatar: '👩‍🦰', stars: 0.00234 },
    { id: 2, name: 'Орэшкi Бiг Боб', avatar: '👨‍🦰', stars: 0.00123 },
    { id: 3, name: 'Чарли xcx', avatar: '🧔', stars: 0.00098 },
    { id: 4, name: 'Диана Di', avatar: '👩‍🦳', stars: 0.00456 }
];

// Акции
let stocks = [
    { id: 'tsla', name: 'Tesla', price: 0.05, quantity: 0 },
    { id: 'aapl', name: 'Apple', price: 0.03, quantity: 0 },
    { id: 'goog', name: 'Google', price: 0.04, quantity: 0 },
    { id: 'mcrsft', name: 'Microsoft', price: 0.04, quantity: 0 }
];

// Таймеры предложений (в секундах)
let offer1Time = 15 * 60; // 15 минут
let offer2Time = 45 * 60; // 45 минут

// Ключи localStorage
const SAVE_KEY = 'hamster_stars_save';
const FRIENDS_KEY = 'hamster_friends';
const STOCKS_KEY = 'hamster_stocks';

// Telegram WebApp данные (для будущей интеграции)
const tg = window.Telegram?.WebApp;
const telegramUserId = tg?.initDataUnsafe?.user?.id;

// ==================== DOM ЭЛЕМЕНТЫ ====================
const balanceEl = document.getElementById('balanceDisplay');
const energyCurrentEl = document.getElementById('energyCurrent');
const energyMaxEl = document.getElementById('energyMax');
const energyBarEl = document.getElementById('energyBar');
const profitPerClickDisplay = document.getElementById('profitPerClickDisplay');
const totalProfitPerSec = document.getElementById('totalProfitPerSec');
const hamsterEl = document.getElementById('hamster');
const clickEffectEl = document.getElementById('clickEffect');
const upgradesGrid = document.getElementById('upgradesGrid');
const claimBonusBtn = document.getElementById('claimBonusBtn');
const ratingList = document.getElementById('ratingList');
const friendsContainer = document.getElementById('friendsContainer');
const stocksContainer = document.getElementById('stocksContainer');
const portfolioList = document.getElementById('portfolioList');
const totalPortfolioValueEl = document.getElementById('totalPortfolioValue');

const offer1TimerEl = document.getElementById('offer1Timer');
const offer2TimerEl = document.getElementById('offer2Timer');
const buyOffer1Btn = document.getElementById('buyOffer1Btn');
const buyOffer2Btn = document.getElementById('buyOffer2Btn');

const clickAchievEl = document.getElementById('clickAchiev');
const starAchievEl = document.getElementById('starAchiev');
const energyAchievEl = document.getElementById('energyAchiev');
const leagueFill = document.getElementById('leagueFill');
const leagueProgress = document.getElementById('leagueProgress');
const leagueNext = document.getElementById('leagueNext');

const subscribeBtn = document.getElementById('subscribeBtn');

// Элементы вкладок
const sections = {
    home: document.getElementById('homeSection'),
    stocks: document.getElementById('stocksSection'),
    friends: document.getElementById('friendsSection'),
    bonus: document.getElementById('bonusSection')
};
const navItems = document.querySelectorAll('.nav-item');

let lastUpdate = Date.now() / 1000;

// ==================== ЗАГРУЗКА / СОХРАНЕНИЕ ====================
function loadGame() {
    const saved = localStorage.getItem(SAVE_KEY);
    if (saved) {
        try {
            const data = JSON.parse(saved);
            balance = data.balance || 0;
            energy = data.energy || 1000;
            totalClicks = data.totalClicks || 0;
            if (data.upgradeLevels) {
                upgrades.forEach((up, idx) => { up.level = data.upgradeLevels[idx] || 0; });
            }
            lastUpdate = data.lastUpdate || (Date.now() / 1000);
        } catch (e) { console.warn('Ошибка загрузки', e); }
    }

    const savedFriends = localStorage.getItem(FRIENDS_KEY);
    if (savedFriends) {
        try { friends = JSON.parse(savedFriends); } catch (e) {}
    } else {
        saveFriends();
    }

    const savedStocks = localStorage.getItem(STOCKS_KEY);
    if (savedStocks) {
        try {
            const data = JSON.parse(savedStocks);
            stocks = data.stocks || stocks;
        } catch (e) {}
    } else {
        saveStocks();
    }

    recalcStats();
    recoverEnergy();
}

function saveGame() {
    const data = {
        balance: balance,
        energy: energy,
        totalClicks: totalClicks,
        lastUpdate: lastUpdate,
        upgradeLevels: upgrades.map(u => u.level)
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
}

function saveFriends() {
    localStorage.setItem(FRIENDS_KEY, JSON.stringify(friends));
}

function saveStocks() {
    localStorage.setItem(STOCKS_KEY, JSON.stringify({ stocks }));
}

// ==================== УВЕДОМЛЕНИЯ (ЛОКАЛЬНАЯ ЗАГЛУШКА) ====================
function sendNotification(message) {
    // Пока просто логируем в консоль, чтобы не было ошибок
    console.log('🔔 Уведомление:', message);
    // Здесь можно добавить всплывающее сообщение внутри игры
    // Например, показать маленький тост
}

// ==================== ФУНКЦИИ ИГРЫ ====================
function formatMoney(value) {
    return value.toFixed(5);
}

function recoverEnergy() {
    const now = Date.now() / 1000;
    const elapsed = now - lastUpdate;
    if (elapsed > 0) {
        energy = Math.min(maxEnergy, energy + energyRecoveryPerSec * elapsed);
        if (passiveIncomePerSec > 0) {
            balance += passiveIncomePerSec * elapsed;
        }
        lastUpdate = now;
    }
    updateUI();
    saveGame();
}

function recalcStats() {
    profitPerClick = 0.00001 + upgrades[0].getCurrentEffect();
    energyRecoveryPerSec = 2 + upgrades[1].getCurrentEffect();
    maxEnergy = 1000 + upgrades[2].getCurrentEffect();
    passiveIncomePerSec = upgrades[3].getCurrentEffect();
    if (energy > maxEnergy) energy = maxEnergy;
    updateUI();
}

function updateUI() {
    if (balanceEl) balanceEl.textContent = formatMoney(balance);
    if (energyCurrentEl) energyCurrentEl.textContent = Math.floor(energy);
    if (energyMaxEl) energyMaxEl.textContent = '/' + Math.floor(maxEnergy);
    const percent = (energy / maxEnergy) * 100;
    if (energyBarEl) energyBarEl.style.width = percent + '%';
    if (profitPerClickDisplay) profitPerClickDisplay.textContent = formatMoney(profitPerClick);
    if (totalProfitPerSec) totalProfitPerSec.textContent = formatMoney(passiveIncomePerSec) + '/сек';

    // Лиги
    const leagueThreshold = 1000;
    const progress = Math.min(100, (balance / leagueThreshold) * 100);
    if (leagueFill) leagueFill.style.width = progress + '%';
    if (leagueProgress) leagueProgress.innerHTML = `⭐ ${formatMoney(balance)} / ${leagueThreshold}`;
    if (leagueNext) leagueNext.innerHTML = `До Серебряной лиги: ${(leagueThreshold - balance).toFixed(5)} ⭐`;

    // Достижения
    if (clickAchievEl) clickAchievEl.textContent = `${totalClicks}/1000`;
    if (starAchievEl) starAchievEl.textContent = `${formatMoney(balance)}/1.00`;
    if (energyAchievEl) energyAchievEl.textContent = `Ур. ${upgrades[2].level}`;

    // Проверка смены лиги (для уведомлений)
    const oldLeague = currentLeague;
    if (balance >= 1000) currentLeague = 'silver';
    else if (balance >= 500) currentLeague = 'gold';
    else currentLeague = 'bronze';
    if (oldLeague && oldLeague !== currentLeague) {
        const leagueNames = { bronze: 'Бронзовую', silver: 'Серебряную', gold: 'Золотую' };
        sendNotification(`🎉 Вы перешли в ${leagueNames[currentLeague]} лигу!`);
    }

    renderUpgrades();
    renderFriendsAndRating();
    renderStocks();
}

function buyUpgrade(index) {
    const up = upgrades[index];
    const price = Math.floor(up.basePrice * Math.pow(up.priceMultiplier, up.level));
    if (balance >= price) {
        balance -= price;
        up.level++;
        recalcStats();
        saveGame();
    }
}

function renderUpgrades() {
    if (!upgradesGrid) return;
    upgradesGrid.innerHTML = '';
    upgrades.forEach((up, idx) => {
        const price = Math.floor(up.basePrice * Math.pow(up.priceMultiplier, up.level));
        const canBuy = balance >= price;
        const card = document.createElement('div');
        card.className = 'upgrade-card' + (canBuy ? '' : ' disabled');
        card.innerHTML = `
            <span class="upgrade-emoji">${up.emoji}</span>
            <div class="upgrade-name">${up.name}</div>
            <div class="upgrade-level">Ур. ${up.level}</div>
            <div class="upgrade-effect">${up.getDescription()}</div>
            <div class="upgrade-price">⭐ ${price.toFixed(0)}</div>
        `;
        card.addEventListener('click', (e) => {
            e.stopPropagation();
            buyUpgrade(idx);
        });
        upgradesGrid.appendChild(card);
    });
}

function handleClick() {
    recoverEnergy();
    if (energy >= 1) {
        balance += profitPerClick;
        energy = Math.max(0, energy - 1);
        totalClicks++;

        if (clickEffectEl) {
            clickEffectEl.textContent = `+${formatMoney(profitPerClick)}`;
            clickEffectEl.style.opacity = '1';
            clickEffectEl.style.animation = 'none';
            clickEffectEl.offsetHeight;
            clickEffectEl.style.animation = 'floatUp 0.8s forwards';
        }

        updateUI();
        saveGame();
    }
}

// ==================== РЕЙТИНГ И ПОДАРКИ ====================
function renderFriendsAndRating() {
    if (!ratingList || !friendsContainer) return;
    const sorted = [...friends].sort((a, b) => b.stars - a.stars).slice(0, 3);
    ratingList.innerHTML = sorted.map(f => `
        <li class="rating-item">
            <span class="rating-name">${f.avatar} ${f.name}</span>
            <span class="rating-stars">⭐ ${formatMoney(f.stars)}</span>
        </li>
    `).join('');

    friendsContainer.innerHTML = friends.map(f => `
        <div class="friend-card">
            <div class="friend-info">
                <span class="friend-avatar">${f.avatar}</span>
                <span class="friend-name">${f.name}</span>
            </div>
            <div class="friend-stars">⭐ ${formatMoney(f.stars)}</div>
            <button class="gift-button" data-id="${f.id}" ${balance < 0.00001 ? 'disabled' : ''}>⭐ Подарить</button>
        </div>
    `).join('');

    document.querySelectorAll('.gift-button').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const friendId = parseInt(btn.dataset.id);
            giftStar(friendId);
        });
    });
}

function giftStar(friendId) {
    const giftAmount = 0.00001;
    if (balance < giftAmount) {
        alert('Недостаточно звёзд для подарка!');
        return;
    }

    const friend = friends.find(f => f.id === friendId);
    if (!friend) return;

    balance -= giftAmount;
    friend.stars += giftAmount;

    sendNotification(`🎁 Вы подарили ${friend.name} ${formatMoney(giftAmount)} ⭐`);

    saveGame();
    saveFriends();
    updateUI();
}

// ==================== АКЦИИ ====================
function renderStocks() {
    if (!stocksContainer || !portfolioList || !totalPortfolioValueEl) return;
    // Обновление цен
    stocks.forEach(s => {
        const change = (Math.random() * 0.2 - 0.1) * s.price;
        s.price = Math.max(0.01, s.price + change);
        s.price = Math.round(s.price * 100000) / 100000;
    });

    stocksContainer.innerHTML = stocks.map(s => `
        <div class="stock-card">
            <div class="stock-info">
                <h4>${s.name}</h4>
                <p class="stock-price">⭐ ${formatMoney(s.price)}</p>
            </div>
            <button class="buy-stock-button" data-id="${s.id}">Купить 1</button>
        </div>
    `).join('');

    let totalValue = 0;
    portfolioList.innerHTML = stocks.map(s => {
        if (s.quantity > 0) {
            const value = s.quantity * s.price;
            totalValue += value;
            return `<div class="portfolio-item"><span>${s.name}</span><span>${s.quantity} шт. = ⭐ ${formatMoney(value)}</span></div>`;
        }
        return '';
    }).join('') || '<div class="portfolio-item">Нет акций</div>';
    totalPortfolioValueEl.textContent = `Общая стоимость: ⭐ ${formatMoney(totalValue)}`;

    document.querySelectorAll('.buy-stock-button').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const stockId = btn.dataset.id;
            buyStock(stockId);
        });
    });
}

function buyStock(stockId) {
    const stock = stocks.find(s => s.id === stockId);
    if (!stock) return;
    if (balance >= stock.price) {
        balance -= stock.price;
        stock.quantity++;
        sendNotification(`📈 Вы купили акцию ${stock.name} по цене ${formatMoney(stock.price)} ⭐`);
        saveGame();
        saveStocks();
        updateUI();
    } else {
        alert('Недостаточно звёзд!');
    }
}

// ==================== ПРЕДЛОЖЕНИЯ (ОФФЕРЫ) ====================
function updateOffersTimer() {
    if (!offer1TimerEl || !offer2TimerEl || !buyOffer1Btn || !buyOffer2Btn) return;
    if (offer1Time > 0) offer1Time--;
    if (offer2Time > 0) offer2Time--;

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    };

    offer1TimerEl.textContent = `Осталось: ${formatTime(offer1Time)}`;
    offer2TimerEl.textContent = `Осталось: ${formatTime(offer2Time)}`;

    if (offer1Time <= 0) {
        offer1TimerEl.textContent = 'Истекло';
        buyOffer1Btn.disabled = true;
    }
    if (offer2Time <= 0) {
        offer2TimerEl.textContent = 'Истекло';
        buyOffer2Btn.disabled = true;
    }
}

// Покупка предложений
if (buyOffer1Btn) {
    buyOffer1Btn.addEventListener('click', () => {
        if (balance >= 100) {
            balance -= 100;
            profitPerClick *= 2;
            sendNotification('⚡ Вы активировали "Удвоенную силу" на 1 час!');
            setTimeout(() => {
                profitPerClick /= 2;
                updateUI();
                sendNotification('⚡ Действие "Удвоенная сила" закончилось.');
            }, 60 * 60 * 1000);
            updateUI();
            saveGame();
        } else {
            alert('Недостаточно звёзд!');
        }
    });
}

if (buyOffer2Btn) {
    buyOffer2Btn.addEventListener('click', () => {
        if (balance >= 200) {
            balance -= 200;
            balance += 0.05;
            sendNotification('💫 Вы получили "Звёздный дождь" +0.05 ⭐');
            updateUI();
            saveGame();
        } else {
            alert('Недостаточно звёзд!');
        }
    });
}

// ==================== ЕЖЕДНЕВНЫЙ БОНУС ====================
if (claimBonusBtn) {
    claimBonusBtn.addEventListener('click', function() {
        const today = new Date().toDateString();
        if (localStorage.getItem('lastBonus') !== today) {
            balance += 0.001;
            localStorage.setItem('lastBonus', today);
            this.classList.add('collected');
            this.textContent = 'Получено';
            sendNotification('⭐ Вы получили ежедневный бонус +0.001 ⭐');
            updateUI();
            saveGame();
        }
    });

    if (localStorage.getItem('lastBonus') === new Date().toDateString()) {
        claimBonusBtn.classList.add('collected');
        claimBonusBtn.textContent = 'Получено';
    }
}

// ==================== КНОПКА ПОДПИСКИ ====================
if (subscribeBtn) {
    subscribeBtn.addEventListener('click', () => {
        // Просто открываем ссылку на бота (можно заменить на вашего)
        const botUsername = 'your_bot'; // замените на имя вашего бота
        if (tg) {
            tg.openTelegramLink(`https://t.me/${botUsername}?start=from_app`);
        } else {
            window.open(`https://t.me/${botUsername}?start=from_app`, '_blank');
        }
    });
}

// ==================== ПЕРЕКЛЮЧЕНИЕ ВКЛАДОК ====================
navItems.forEach(item => {
    item.addEventListener('click', () => {
        const tab = item.dataset.tab;
        if (!tab) return;
        navItems.forEach(n => n.classList.remove('active'));
        Object.values(sections).forEach(s => s?.classList.remove('active'));
        item.classList.add('active');
        const section = sections[tab];
        if (section) section.classList.add('active');
    });
});

// ==================== ИНИЦИАЛИЗАЦИЯ ====================
setInterval(() => { recoverEnergy(); }, 1000);
setInterval(() => { updateOffersTimer(); }, 1000);
setInterval(() => { renderStocks(); }, 10000); // обновление цен акций

if (hamsterEl) {
    hamsterEl.addEventListener('click', handleClick);
}

loadGame();

window.addEventListener('beforeunload', () => {
    saveGame();
    saveFriends();
    saveStocks();
});