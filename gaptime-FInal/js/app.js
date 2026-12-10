// App State
const state = {
  data: null,
  breakMinutes: 15,
  nextClassId: 'eng',
  selectedCategory: 'All',
  selectedOption: null,
  history: ['screen-home'],
  qrTimer: null
};

const BUFFER_MIN = 2;

// Fallback data in case index.html is opened directly via file://
const FALLBACK_DATA = {
  buildings: [
    { id: 'eng', name: 'Engineering Hall', code: 'ENG 204' },
    { id: 'sci', name: 'Science Center', code: 'SCI 110' },
    { id: 'art', name: 'Arts & Design', code: 'ART 302' },
    { id: 'lib', name: 'Main Library', code: 'LIB 105' }
  ],
  lockers: [
    {
      id: 'locker-1',
      name: 'Quad Smart Locker A',
      location: 'Central Quad, Near Fountain',
      walkToLockerMin: 2,
      pickupMin: 1,
      walkToClassMin: { eng: 3, sci: 4, art: 5, lib: 2 },
      mapPos: { x: 42, y: 48 },
      items: [
        { id: 'bk-1', name: 'Bacon & Egg Brioche', category: 'Breakfast', price: 5.75, calories: '390 kcal', dietary: 'Hot Breakfast', lockerSlot: 'A-02', stock: 4, description: 'Fluffy scrambled egg, crispy bacon, and cheddar on a toasted brioche bun.' },
        { id: 'combo-tims', name: 'Tim Hortons Breakfast Combo', category: 'Combo', price: 7.99, calories: '520 kcal', dietary: 'Tim Hortons', lockerSlot: 'A-09', stock: 5, description: 'Sausage & Egg Farmer\'s Wrap paired with a medium Double-Double coffee and hashbrown.' },
        { id: 'lunch-1', name: 'Chicken Pesto Wrap', category: 'Lunch', price: 7.50, calories: '480 kcal', dietary: 'High Protein', lockerSlot: 'A-12', stock: 3, description: 'Grilled chicken, basil pesto, spinach, and mozzarella in a warm tortilla. Ready for instant grab-and-go.' },
        { id: 'snack-1', name: 'Berry Yogurt Parfait', category: 'Snack', price: 4.25, calories: '260 kcal', dietary: 'Vegetarian', lockerSlot: 'A-04', stock: 5, description: 'Greek yogurt layered with fresh strawberries, blueberries, and crunchy honey granola.' }
      ]
    },
    {
      id: 'locker-2',
      name: 'Barrett Centre Post',
      location: 'Barrett Centre Lobby, East Wing',
      walkToLockerMin: 3,
      pickupMin: 1,
      walkToClassMin: { eng: 1, sci: 5, art: 7, lib: 4 },
      mapPos: { x: 82, y: 30 },
      items: [
        { id: 'combo-sbux', name: 'Starbucks Morning Combo', category: 'Combo', price: 9.25, calories: '460 kcal', dietary: 'Starbucks', lockerSlot: 'E-03', stock: 4, description: 'Spinach, Feta & Egg White Wrap with a Grande Iced Caramel Macchiato.' },
        { id: 'combo-subway', name: 'Subway 6-Inch Meal Combo', category: 'Combo', price: 8.99, calories: '610 kcal', dietary: 'Subway', lockerSlot: 'K-05', stock: 3, description: '6-inch Oven-Roasted Turkey sub with lettuce, tomato, and cheddar, plus baked chips and a bottled drink.' },
        { id: 'dinner-1', name: 'Teriyaki Tofu Bowl', category: 'Dinner', price: 8.50, calories: '540 kcal', dietary: 'Vegan', lockerSlot: 'E-07', stock: 2, description: 'Steamed jasmine rice, glazed tofu, edamame, and sesame broccoli in a sealed warm container.' },
        { id: 'drink-1', name: 'Iced Matcha Latte', category: 'Drink', price: 4.50, calories: '140 kcal', dietary: 'Dairy-Free', lockerSlot: 'E-19', stock: 4, description: 'Ceremonial grade matcha whisked with oat milk over ice. Chilled in smart locker.' }
      ]
    }
  ]
};

// Initialize App
document.addEventListener('DOMContentLoaded', async () => {
  try {
    const res = await fetch('data/campus-data.json');
    state.data = res.ok ? await res.json() : FALLBACK_DATA;
  } catch {
    state.data = FALLBACK_DATA;
  }

  populateBuildings();
  setupEventListeners();
});

function populateBuildings() {
  const select = document.getElementById('next-class-select');
  select.innerHTML = state.data.buildings
    .map(b => `<option value="${b.id}">${b.name} (${b.code})</option>`)
    .join('');
  state.nextClassId = state.data.buildings[0].id;
}

function setupEventListeners() {
  // Break length filter pills (max 45 min)
  document.querySelectorAll('#break-options .filter-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#break-options .filter-pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.breakMinutes = Math.min(45, Number(btn.dataset.minutes));
    });
  });

  // Next class select
  document.getElementById('next-class-select').addEventListener('change', (e) => {
    state.nextClassId = e.target.value;
  });

  // Find Food CTA
  document.getElementById('btn-find-food').addEventListener('click', () => {
    renderMapAndOptions();
    navigateTo('screen-map');
  });

  // Category filters
  document.querySelectorAll('#category-filters .filter-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('#category-filters .filter-pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      state.selectedCategory = pill.dataset.cat;
      renderOptionsList();
    });
  });

  // Back button
  document.getElementById('btn-back').addEventListener('click', goBack);

  // Reserve -> Confirm -> QR -> Route -> Finish
  document.getElementById('btn-reserve').addEventListener('click', () => {
    renderConfirmation();
    navigateTo('screen-confirm');
  });

  document.getElementById('btn-to-qr').addEventListener('click', () => {
    renderQRScreen();
    navigateTo('screen-qr');
  });

  document.getElementById('btn-picked-up').addEventListener('click', () => {
    clearInterval(state.qrTimer);
    renderRouteScreen();
    navigateTo('screen-route');
  });

  document.getElementById('btn-finish').addEventListener('click', () => {
    state.history = ['screen-home'];
    showScreen('screen-home');
  });
}

function navigateTo(screenId) {
  state.history.push(screenId);
  showScreen(screenId);
}

function goBack() {
  if (state.history.length > 1) {
    state.history.pop();
    const prev = state.history[state.history.length - 1];
    showScreen(prev);
  }
}

function showScreen(screenId) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(screenId).classList.add('active');

  const backBtn = document.getElementById('btn-back');
  const headerTimer = document.getElementById('header-timer');

  if (screenId === 'screen-home') {
    backBtn.classList.add('hidden');
    headerTimer.classList.add('hidden');
  } else {
    backBtn.classList.remove('hidden');
    headerTimer.classList.remove('hidden');
    headerTimer.textContent = `${state.breakMinutes}m break`;
  }
}

function getFittingOptions() {
  const options = [];
  state.data.lockers.forEach(locker => {
    const walkToClass = locker.walkToClassMin[state.nextClassId] || 4;
    const totalMin = locker.walkToLockerMin + locker.pickupMin + walkToClass + BUFFER_MIN;

    if (totalMin <= state.breakMinutes) {
      locker.items.forEach(item => {
        options.push({
          ...item,
          lockerName: locker.name,
          lockerLocation: locker.location,
          walkToLockerMin: locker.walkToLockerMin,
          pickupMin: locker.pickupMin,
          walkToClassMin: walkToClass,
          totalMin
        });
      });
    }
  });
  return options;
}

function renderMapAndOptions() {
  const mapEl = document.getElementById('campus-map');
  mapEl.querySelectorAll('.map-pin').forEach(p => p.remove());

  state.data.lockers.forEach((locker, idx) => {
    const pin = document.createElement('button');
    pin.className = 'map-pin';
    pin.style.left = `${locker.mapPos.x}%`;
    pin.style.top = `${locker.mapPos.y}%`;
    pin.textContent = `Locker ${idx + 1}`;
    pin.title = locker.name;
    mapEl.appendChild(pin);
  });

  renderOptionsList();
}

function renderOptionsList() {
  const listEl = document.getElementById('options-list');
  const allFitting = getFittingOptions();
  const filtered = state.selectedCategory === 'All'
    ? allFitting
    : allFitting.filter(o => o.category === state.selectedCategory);

  document.getElementById('fit-count').textContent = `${filtered.length} fit`;

  if (filtered.length === 0) {
    listEl.innerHTML = `<p class="muted-text">No ${state.selectedCategory.toLowerCase()} options fit a ${state.breakMinutes}-minute break. Try a longer break or another category.</p>`;
    return;
  }

  listEl.innerHTML = '';
  filtered.forEach(opt => {
    const card = document.createElement('div');
    card.className = 'option-card';
    card.innerHTML = `
      <div class="option-info">
        <h3>${opt.name}</h3>
        <p class="option-meta">${opt.lockerName} · ${opt.dietary}</p>
      </div>
      <div class="option-right">
        <span class="time-pill">${opt.totalMin} min total</span>
        <strong>$${opt.price.toFixed(2)}</strong>
      </div>
    `;
    card.addEventListener('click', () => {
      state.selectedOption = opt;
      renderItemDetails();
      navigateTo('screen-details');
    });
    listEl.appendChild(card);
  });
}

function renderItemDetails() {
  const opt = state.selectedOption;
  const emojiMap = {
    Breakfast: '🥐',
    Lunch: '🥪',
    Dinner: '🍝',
    Combo: '🍔',
    Snack: '🍓',
    Drink: '🍵',
    Dessert: '🧁'
  };

  document.getElementById('detail-emoji').textContent = emojiMap[opt.category] || '🍽️';
  document.getElementById('detail-category').textContent = opt.category;
  document.getElementById('detail-name').textContent = opt.name;
  document.getElementById('detail-meta').textContent = `${opt.calories} · ${opt.dietary}`;
  document.getElementById('detail-price').textContent = `$${opt.price.toFixed(2)}`;
  document.getElementById('detail-desc').textContent = opt.description;

  document.getElementById('tb-walk-locker').textContent = `${opt.walkToLockerMin} min`;
  document.getElementById('tb-pickup').textContent = `${opt.pickupMin} min`;
  document.getElementById('tb-walk-class').textContent = `${opt.walkToClassMin} min`;
  document.getElementById('tb-total').textContent = `${opt.totalMin} min`;

  document.getElementById('detail-locker-name').textContent = opt.lockerName;
  document.getElementById('detail-locker-loc').textContent = opt.lockerLocation;
}

function renderConfirmation() {
  const opt = state.selectedOption;
  document.getElementById('conf-item-name').textContent = opt.name;
  document.getElementById('conf-locker-name').textContent = opt.lockerName;
  document.getElementById('conf-slot').textContent = opt.lockerSlot;
}

function renderQRScreen() {
  const opt = state.selectedOption;
  document.getElementById('qr-slot-badge').textContent = `Locker ${opt.lockerSlot}`;

  let secondsLeft = 598;
  const countdownEl = document.getElementById('qr-countdown');
  clearInterval(state.qrTimer);

  state.qrTimer = setInterval(() => {
    secondsLeft = Math.max(0, secondsLeft - 1);
    const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
    const secs = String(secondsLeft % 60).padStart(2, '0');
    countdownEl.textContent = `${mins}:${secs}`;
  }, 1000);
}

function renderRouteScreen() {
  const opt = state.selectedOption;
  const building = state.data.buildings.find(b => b.id === state.nextClassId);
  document.getElementById('route-dest-name').textContent = building.name;
  document.getElementById('route-eta').textContent = `Estimated walk: ${opt.walkToClassMin} min · Plenty of time`;
  document.getElementById('route-start-label').textContent = opt.lockerName;
  document.getElementById('route-end-label').textContent = building.code;
}
