import React, { useMemo, useState } from 'react';

const initialPantry = [
  { name: 'Avocados', amount: '3 units', category: 'Produce', days: 2, color: 'lime', icon: '🥑' },
  { name: 'Baby spinach', amount: '120 g', category: 'Produce', days: 1, color: 'green', icon: '🥬' },
  { name: 'Chicken breast', amount: '450 g', category: 'Protein', days: 5, color: 'peach', icon: '🍗' },
  { name: 'Greek yogurt', amount: '1 tub', category: 'Dairy', days: 9, color: 'lavender', icon: '🥣' },
  { name: 'Cherry tomatoes', amount: '1 punnet', category: 'Produce', days: 4, color: 'pink', icon: '🍅' },
];

const initialMeals = [
  { day: 'MON', date: '21', breakfast: ['Greek yogurt bowl', '🥣', '10 min'], lunch: ['Avocado chickpea salad', '🥑', '20 min'], dinner: ['One-pan lemon chicken', '🍗', '35 min'] },
  { day: 'TUE', date: '22', breakfast: ['Berry overnight oats', '🫐', '5 min'], lunch: ['Green goddess wrap', '🌯', '15 min'], dinner: ['Tomato spinach pasta', '🍝', '25 min'] },
  { day: 'WED', date: '23', breakfast: ['Avocado toast', '🥑', '10 min'], lunch: ['Harvest grain bowl', '🥗', '20 min'], dinner: ['Crispy tofu stir-fry', '🥢', '25 min'] },
  { day: 'THU', date: '24', breakfast: ['Banana oat pancakes', '🥞', '20 min'], lunch: ['Leftover chicken bowl', '🍚', '10 min'], dinner: ['Creamy tomato soup', '🍲', '30 min'] },
  { day: 'FRI', date: '25', breakfast: ['Yogurt & honey toast', '🍯', '10 min'], lunch: ['Spinach pesto pasta', '🌿', '20 min'], dinner: ['Sheet-pan salmon', '🐟', '30 min'] },
];

const initialGroceries = [
  { name: 'Rolled oats', amount: '1 bag', category: 'Pantry', checked: false },
  { name: 'Fresh blueberries', amount: '1 punnet', category: 'Produce', checked: false },
  { name: 'Salmon fillets', amount: '2 pieces', category: 'Protein', checked: true },
  { name: 'Wholegrain bread', amount: '1 loaf', category: 'Bakery', checked: false },
];

const money = (amount) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(amount);
const readList = (key, fallback) => {
  try { const saved = localStorage.getItem(key); return saved ? JSON.parse(saved) : fallback; } catch { return fallback; }
};
const shiftWeek = (date, amount) => { const next = new Date(date); next.setDate(next.getDate() + amount * 7); return next; };
const weekLabel = (date) => {
  const monday = new Date(date); monday.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  const sunday = new Date(monday); sunday.setDate(monday.getDate() + 6);
  const month = new Intl.DateTimeFormat('en-US', { month: 'short' });
  return `${month.format(monday)} ${monday.getDate()} – ${month.format(sunday)} ${sunday.getDate()}`;
};
const dateNumber = (date, offset) => { const day = new Date(date); day.setDate(date.getDate() + offset); return day.getDate(); };
const weekDays = ['MON', 'TUE', 'WED', 'THU', 'FRI'];
const mealTypes = ['breakfast', 'lunch', 'dinner'];
const mealIdeas = [
  ['Spinach & egg scramble', '🍳', '15 min'], ['Avocado chickpea toast', '🥑', '10 min'], ['Tomato yogurt bowl', '🍅', '10 min'],
  ['Chicken & greens bowl', '🥗', '20 min'], ['Quick pantry pasta', '🍝', '20 min'], ['Crispy chickpea wraps', '🌯', '25 min'],
  ['Lemon chicken skillet', '🍗', '30 min'], ['Tomato spinach soup', '🍲', '25 min'], ['Roasted veggie grain bowl', '🥙', '30 min'],
];

export default function Home() {
  const [pantry, setPantry] = useState(() => readList('mealmap-pantry', initialPantry));
  const [groceries, setGroceries] = useState(() => readList('mealmap-groceries', initialGroceries));
  const [plannedMeals, setPlannedMeals] = useState(() => readList('mealmap-meals', initialMeals));
  const [activeTab, setActiveTab] = useState('Week');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const [newItem, setNewItem] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [weekStart, setWeekStart] = useState(() => { const now = new Date(); now.setDate(now.getDate() - ((now.getDay() + 6) % 7)); now.setHours(0, 0, 0, 0); return now; });
  const [selectedMeal, setSelectedMeal] = useState(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [groceryDraft, setGroceryDraft] = useState('');
  const [addingGrocery, setAddingGrocery] = useState(false);
  const [favorites, setFavorites] = useState(() => readList('mealmap-favorites', []));
  const [toastTimer, setToastTimer] = useState(null);
  const checked = groceries.filter((item) => item.checked).length;
  const filteredPantry = useMemo(() => pantry.filter((item) => item.name.toLowerCase().includes(search.toLowerCase())), [pantry, search]);
  const visibleMeals = activeTab === 'Favorites'
    ? plannedMeals.map((day) => ({ ...day, ...Object.fromEntries(mealTypes.map((type) => [type, favorites.includes(day[type][0]) ? day[type] : null])) }))
    : plannedMeals;
  const plannedCount = plannedMeals.reduce((count, day) => count + mealTypes.filter((type) => Boolean(day[type])).length, 0);
  const showNotice = (message) => { setNotice(message); if (toastTimer) window.clearTimeout(toastTimer); setToastTimer(window.setTimeout(() => setNotice(''), 3500)); };
  const persistPantry = (items) => { setPantry(items); localStorage.setItem('mealmap-pantry', JSON.stringify(items)); };
  const persistGroceries = (items) => { setGroceries(items); localStorage.setItem('mealmap-groceries', JSON.stringify(items)); };
  const persistMeals = (items) => { setPlannedMeals(items); localStorage.setItem('mealmap-meals', JSON.stringify(items)); };
  const addToGroceries = (name, amount = '1 item', category = 'Pantry') => {
    const existing = groceries.find((item) => item.name.toLowerCase() === name.toLowerCase());
    const updated = existing ? groceries.map((item) => item.name === existing.name ? { ...item, checked: false } : item) : [...groceries, { name, amount, category, checked: false }];
    persistGroceries(updated);
  };

  const addPantryItem = (event) => {
    event.preventDefault();
    const name = newItem.trim();
    if (!name) return;
    persistPantry([{ name, amount: '1 item', category: 'Pantry', days: 7, color: 'lavender', icon: '🫙' }, ...pantry]);
    setNewItem('');
    setAdding(false);
  };

  const generateGroceries = () => {
    const plannedNames = plannedMeals.flatMap((day) => mealTypes.flatMap((type) => day[type] ? day[type][0].toLowerCase() : []));
    const needed = pantry.filter((item) => !plannedNames.some((meal) => meal.includes(item.name.toLowerCase())));
    const updated = [...groceries.map((item) => ({ ...item, checked: false }))];
    needed.slice(0, 3).forEach((item) => { if (!updated.some((row) => row.name.toLowerCase() === item.name.toLowerCase())) updated.push({ name: item.name, amount: item.amount, category: item.category, checked: false }); });
    persistGroceries(updated);
    showNotice(`Shopping list refreshed with ${updated.length} items. Check off what you already have.`);
  };

  const toggleGrocery = (name) => persistGroceries(groceries.map((item) => item.name === name ? { ...item, checked: !item.checked } : item));
  const updateMeal = (dayIndex, type, meal) => {
    const updated = plannedMeals.map((day, index) => index === dayIndex ? { ...day, [type]: meal } : day);
    persistMeals(updated);
    setSelectedMeal(null);
    showNotice(`${meal[0]} added to your meal plan.`);
  };
  const toggleFavorite = (name) => {
    const next = favorites.includes(name) ? favorites.filter((item) => item !== name) : [...favorites, name];
    setFavorites(next); localStorage.setItem('mealmap-favorites', JSON.stringify(next));
  };
  const addGrocery = (event) => { event.preventDefault(); const name = groceryDraft.trim(); if (!name) return; addToGroceries(name); setGroceryDraft(''); setAddingGrocery(false); showNotice(`${name} added to your shopping list.`); };
  const suggestMeal = () => {
    const ingredientWords = pantry.map((item) => item.name.toLowerCase().split(' ')[0]);
    const matching = mealIdeas.find((meal) => ingredientWords.some((ingredient) => meal[0].toLowerCase().includes(ingredient))) || mealIdeas[0];
    const dayIndex = plannedMeals.findIndex((day) => mealTypes.some((type) => !day[type]));
    if (dayIndex < 0) { showNotice('Your week is full. Choose a meal card to replace it.'); return; }
    const type = mealTypes.find((mealType) => !plannedMeals[dayIndex][mealType]);
    updateMeal(dayIndex, type, matching);
  };

  return (
    <div className="dashboard-shell">
      <aside className="sidebar">
        <div className="sidebar-brand"><span className="brand-mark">m</span><span>mealmap</span><span className="brand-period">.</span></div>
        <div className="workspace-label">YOUR KITCHEN</div>
        <nav className="side-nav" aria-label="Main navigation">
          <a className="side-link active" href="#overview"><span>▦</span> Overview</a>
          <a className="side-link" href="#pantry"><span>◉</span> My pantry <b>{pantry.length}</b></a>
          <a className="side-link" href="#week" onClick={() => setActiveTab('Week')}><span>▣</span> Meal planner</a>
          <a className="side-link" href="#groceries"><span>☷</span> Shopping list <b>{groceries.length}</b></a>
        </nav>
        <div className="sidebar-bottom"><div className="sidebar-tip-icon">✳</div><strong>A little less waste,<br />a lot more good.</strong><p>Small plans make a big difference.</p><a className="tip-link" href="#impact">Your impact ↗</a></div>
        <button className="side-profile" onClick={() => showNotice('You’re planning in Sarah’s personal kitchen.')}><span className="avatar">S</span><span><strong>Sarah Chen</strong><small>Personal kitchen</small></span><span className="profile-dots">···</span></button>
      </aside>

      <main className="main-content" id="overview">
        <header className="topbar"><div className="breadcrumb">My kitchen <span>/</span> <strong>Overview</strong></div><div className="topbar-actions"><span className="today-pill"><span className="status-dot" /> {new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date())}</span><button className="icon-button" aria-label="Notifications" aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen((value) => !value)}>♧<i /></button><span className="top-avatar">S</span></div>
          {notificationsOpen && <div className="notification-popover"><strong>Kitchen reminders</strong><p>{pantry.filter((item) => item.days <= 2).length ? `${pantry.filter((item) => item.days <= 2).length} pantry items expire soon.` : 'Nothing is expiring soon.'}</p><button onClick={() => { setNotificationsOpen(false); document.getElementById('pantry')?.scrollIntoView({ behavior: 'smooth' }); }}>Review pantry →</button></div>}
        </header>
        <div className="page-content">
          <section className="welcome-row"><div><div className="eyebrow"><span className="sparkle">✳</span> YOUR WEEK, AT A GLANCE</div><h1>A fresh week starts here<span className="heading-period">.</span></h1><p className="welcome-copy">A little planning goes a long way. Here’s what’s cooking.</p></div><button className="primary-button" onClick={generateGroceries}><span>↗</span> Build my shopping list</button></section>

          {notice && <div className="notice-banner">✓ &nbsp;{notice}</div>}

          <section className="stats-grid" aria-label="Weekly summary" id="impact">
            <article className="stat-card"><div className="stat-label">PLANNED THIS WEEK <span className="stat-icon lavender-icon">▦</span></div><div className="stat-value">{plannedCount} <small>/ 15 meals</small></div><div className="progress-track"><span style={{ width: `${Math.min(100, plannedCount / 15 * 100)}%` }} /></div><div className="stat-foot">{Math.max(0, 15 - plannedCount)} spots left to fill</div></article>
            <article className="stat-card"><div className="stat-label">GROCERY ESTIMATE <span className="stat-icon peach-icon">$</span></div><div className="stat-value">{money(groceries.length * 12 + 20)}<small> <span className="budget-copy">of {money(90)} budget</span></small></div><div className="progress-track budget-track"><span style={{ width: `${Math.min(100, (groceries.length * 12 + 20) / 90 * 100)}%` }} /></div><div className="stat-foot">{money(Math.max(0, 90 - groceries.length * 12 - 20))} left in your weekly budget</div></article>
            <article className="stat-card waste-card"><div className="stat-label">FOOD SAVED <span className="stat-icon green-icon">✳</span></div><div className="stat-value">{pantry.filter((item) => item.days <= 2).length} <small>ingredients to use soon</small></div><div className="stat-foot waste-foot"><span>↗</span> Your plan is making a difference</div></article>
          </section>

          <div className="dashboard-columns">
            <section className="panel meal-panel" id="week"><div className="panel-heading"><div><div className="section-kicker">MAKE ROOM FOR GOOD</div><h2>Your meal plan</h2></div><div className="week-controls"><button className="arrow-button" aria-label="Previous week" onClick={() => setWeekStart((date) => shiftWeek(date, -1))}>‹</button><span>{weekLabel(weekStart)}</span><button className="arrow-button" aria-label="Next week" onClick={() => setWeekStart((date) => shiftWeek(date, 1))}>›</button><button className="text-button" onClick={() => setActiveTab('Week')}>Full plan <span>↗</span></button></div></div>
              <div className="meal-tabs">{['Week', 'Recipes', 'Favorites'].map((tab) => <button key={tab} className={activeTab === tab ? 'meal-tab selected' : 'meal-tab'} onClick={() => setActiveTab(tab)}>{tab}{tab === 'Favorites' && favorites.length > 0 ? ` (${favorites.length})` : ''}</button>)}</div>
              {activeTab === 'Recipes' && <div className="recipe-ideas"><strong>Quick ideas from your pantry</strong><div>{mealIdeas.slice(0, 3).map((idea) => <button key={idea[0]} onClick={() => { setSelectedMeal({ dayIndex: 0, type: 'dinner' }); }}>{idea[1]} &nbsp;{idea[0]} <span>＋</span></button>)}</div><small>Choose an idea to add it to your plan.</small></div>}
              {activeTab === 'Favorites' && favorites.length === 0 && <div className="empty-state">Save a meal with the ☆ on any meal card. Your favorites will show here.</div>}
              <div className="week-grid">{visibleMeals.map((day, dayIndex) => <article className={day.day === new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(new Date()).slice(0, 3).toUpperCase() ? 'day-column today-column' : 'day-column'} key={day.day}><div className="day-heading"><span>{day.day}</span><strong>{dateNumber(weekStart, dayIndex)}</strong></div>{mealTypes.map((type, index) => { const meal = day[type]; return <button className={`meal-card ${!meal ? 'empty-meal' : ''}`} key={`${day.day}-${type}`} onClick={() => setSelectedMeal({ dayIndex, type })}><span className="meal-type">{['BREAKFAST', 'LUNCH', 'DINNER'][index]}</span>{meal ? <><span className="meal-emoji">{meal[1]}</span><strong>{meal[0]}</strong><span className="meal-time">◷ &nbsp;{meal[2]}</span><span className="favorite-star" role="button" tabIndex={0} aria-label={favorites.includes(meal[0]) ? 'Remove favorite' : 'Save favorite'} onClick={(event) => { event.stopPropagation(); toggleFavorite(meal[0]); }} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.stopPropagation(); toggleFavorite(meal[0]); } }}>{favorites.includes(meal[0]) ? '★' : '☆'}</span></> : <span className="empty-slot">＋ Add meal</span>}</button>; })}</article>)}</div>
              <div className="meal-footer"><span><span className="footer-dot" /> {plannedCount} meals planned <span className="footer-separator">·</span> {Math.max(0, 15 - plannedCount)} open spots</span><button className="suggest-button" onClick={suggestMeal}>✦ &nbsp;Suggest a meal</button></div>
            </section>

            <section className="panel pantry-panel" id="pantry"><div className="panel-heading"><div><div className="section-kicker">WHAT YOU HAVE</div><h2>Pantry <span className="count-badge">{pantry.length}</span></h2></div><button className="add-button" onClick={() => setAdding((value) => !value)}>＋ Add item</button></div>
              <label className="search-box"><span>⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find an ingredient..." /></label>
              {adding && <form className="add-item-form" onSubmit={addPantryItem}><input autoFocus value={newItem} onChange={(event) => setNewItem(event.target.value)} placeholder="Ingredient name" aria-label="Ingredient name" /><button type="submit">Add</button></form>}
              <div className="pantry-list">{filteredPantry.slice(0, showAll ? filteredPantry.length : 4).map((item) => <div className="pantry-item" key={item.name}><div className={`ingredient-icon ${item.color}`}>{item.icon}</div><div className="ingredient-info"><strong>{item.name}</strong><span>{item.amount} <i>·</i> {item.category}</span></div><div className={item.days <= 2 ? 'expiry urgent' : 'expiry'}><span>◷</span>{item.days === 1 ? 'Tomorrow' : `${item.days} days`}</div><button className="pantry-more" aria-label={`Add ${item.name} to shopping list`} title="Add to shopping list" onClick={() => { addToGroceries(item.name, item.amount, item.category); showNotice(`${item.name} added to your shopping list.`); }}>＋</button></div>)}</div>
              <div className="pantry-footer"><span><span className="expiry-dot" /> {pantry.filter((item) => item.days <= 2).length} items expiring soon</span><button onClick={() => setShowAll((value) => !value)}>{showAll ? 'Show less' : 'View pantry'} <span>→</span></button></div>
            </section>
          </div>

          <section className="panel grocery-panel" id="groceries"><div className="panel-heading"><div><div className="section-kicker">READY WHEN YOU ARE</div><h2>This week’s shopping <span className="grocery-subtitle">· &nbsp;{checked} of {groceries.length} picked up</span></h2></div><div className="grocery-actions"><button className="view-list-button" onClick={() => persistGroceries(groceries.map((item) => ({ ...item, checked: true })))}>Mark all picked up <span>✓</span></button><button className="add-button" onClick={() => setAddingGrocery((value) => !value)}>＋ Add</button></div></div>
            <div className="grocery-progress"><span style={{ width: `${(checked / groceries.length) * 100}%` }} /></div>
            {addingGrocery && <form className="grocery-add-form" onSubmit={addGrocery}><input autoFocus value={groceryDraft} onChange={(event) => setGroceryDraft(event.target.value)} placeholder="Add an item to your list" aria-label="Grocery item" /><button type="submit">Add item</button></form>}
            {groceries.length ? <div className="grocery-items">{groceries.map((item) => <div className={item.checked ? 'grocery-item bought' : 'grocery-item'} key={item.name}><button className="grocery-check" aria-label={`${item.checked ? 'Uncheck' : 'Check'} ${item.name}`} onClick={() => toggleGrocery(item.name)}><span className="check-box">{item.checked ? '✓' : ''}</span></button><span className="grocery-name">{item.name}</span><span className="grocery-category">{item.category}</span><span className="grocery-amount">{item.amount}</span><button className="remove-grocery" aria-label={`Remove ${item.name}`} onClick={() => persistGroceries(groceries.filter((row) => row.name !== item.name))}>×</button></div>)}</div> : <div className="empty-state">Your shopping list is empty. Add an item or build the list from your meal plan.</div>}
          </section>
          <footer className="page-footer"><span>Made with care for your kitchen <span>✳</span></span><span>Good food. Good planning. Less waste.</span></footer>
        </div>
      </main>
      {selectedMeal && <div className="modal-backdrop" onClick={() => setSelectedMeal(null)}><section className="meal-picker" role="dialog" aria-modal="true" aria-labelledby="meal-picker-title" onClick={(event) => event.stopPropagation()}><button className="modal-close" aria-label="Close" onClick={() => setSelectedMeal(null)}>×</button><div className="section-kicker">PLAN SOMETHING GOOD</div><h2 id="meal-picker-title">Choose a {selectedMeal.type}</h2><p>Ideas using your pantry ingredients</p><div className="meal-picker-list">{mealIdeas.map((meal) => <button key={meal[0]} onClick={() => updateMeal(selectedMeal.dayIndex, selectedMeal.type, meal)}><span>{meal[1]}</span><strong>{meal[0]}</strong><small>{meal[2]}</small></button>)}</div></section></div>}
    </div>
  );
}
