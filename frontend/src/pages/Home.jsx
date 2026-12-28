import React, { useMemo, useState } from 'react';

const initialPantry = [
  { name: 'Avocados', amount: '3 units', category: 'Produce', days: 2, color: 'lime', icon: '🥑' },
  { name: 'Baby spinach', amount: '120 g', category: 'Produce', days: 1, color: 'green', icon: '🥬' },
  { name: 'Chicken breast', amount: '450 g', category: 'Protein', days: 5, color: 'peach', icon: '🍗' },
  { name: 'Greek yogurt', amount: '1 tub', category: 'Dairy', days: 9, color: 'lavender', icon: '🥣' },
  { name: 'Cherry tomatoes', amount: '1 punnet', category: 'Produce', days: 4, color: 'pink', icon: '🍅' },
];

const meals = [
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

export default function Home() {
  const [pantry, setPantry] = useState(initialPantry);
  const [groceries, setGroceries] = useState(initialGroceries);
  const [activeTab, setActiveTab] = useState('Week');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const [newItem, setNewItem] = useState('');
  const [showAll, setShowAll] = useState(false);
  const checked = groceries.filter((item) => item.checked).length;
  const filteredPantry = useMemo(() => pantry.filter((item) => item.name.toLowerCase().includes(search.toLowerCase())), [pantry, search]);

  const addPantryItem = (event) => {
    event.preventDefault();
    const name = newItem.trim();
    if (!name) return;
    setPantry((items) => [{ name, amount: '1 item', category: 'Pantry', days: 7, color: 'lavender', icon: '🫙' }, ...items]);
    setNewItem('');
    setAdding(false);
  };

  const generateGroceries = () => {
    setGroceries((items) => items.map((item) => ({ ...item, checked: false })));
    setNotice('Your shopping list is ready for this week.');
    window.setTimeout(() => setNotice(''), 3000);
  };

  return (
    <div className="dashboard-shell">
      <aside className="sidebar">
        <div className="sidebar-brand"><span className="brand-mark">m</span><span>mealmap</span><span className="brand-period">.</span></div>
        <div className="workspace-label">YOUR KITCHEN</div>
        <nav className="side-nav" aria-label="Main navigation">
          <a className="side-link active" href="#week"><span>▦</span> Overview</a>
          <a className="side-link" href="#pantry"><span>◉</span> My pantry <b>{pantry.length}</b></a>
          <a className="side-link" href="#week"><span>▣</span> Meal planner</a>
          <a className="side-link" href="#groceries"><span>☷</span> Shopping list <b>{groceries.length}</b></a>
        </nav>
        <div className="sidebar-bottom"><div className="sidebar-tip-icon">✳</div><strong>A little less waste,<br />a lot more good.</strong><p>Small plans make a big difference.</p><span className="tip-link">Your impact ↗</span></div>
        <button className="side-profile"><span className="avatar">S</span><span><strong>Sarah Chen</strong><small>Personal kitchen</small></span><span className="profile-dots">···</span></button>
      </aside>

      <main className="main-content">
        <header className="topbar"><div className="breadcrumb">My kitchen <span>/</span> <strong>Overview</strong></div><div className="topbar-actions"><span className="today-pill"><span className="status-dot" /> Tuesday, October 22</span><button className="icon-button" aria-label="Notifications">♧<i /></button><span className="top-avatar">S</span></div></header>
        <div className="page-content">
          <section className="welcome-row"><div><div className="eyebrow"><span className="sparkle">✳</span> YOUR WEEK, AT A GLANCE</div><h1>A fresh week starts here<span className="heading-period">.</span></h1><p className="welcome-copy">A little planning goes a long way. Here’s what’s cooking.</p></div><button className="primary-button" onClick={generateGroceries}><span>↗</span> Build my shopping list</button></section>

          {notice && <div className="notice-banner">✓ &nbsp;{notice}</div>}

          <section className="stats-grid" aria-label="Weekly summary">
            <article className="stat-card"><div className="stat-label">PLANNED THIS WEEK <span className="stat-icon lavender-icon">▦</span></div><div className="stat-value">12 <small>/ 15 meals</small></div><div className="progress-track"><span style={{ width: '80%' }} /></div><div className="stat-foot">3 spots left to fill</div></article>
            <article className="stat-card"><div className="stat-label">GROCERY ESTIMATE <span className="stat-icon peach-icon">$</span></div><div className="stat-value">{money(68)}<small> <span className="budget-copy">of {money(90)} budget</span></small></div><div className="progress-track budget-track"><span style={{ width: '76%' }} /></div><div className="stat-foot">{money(22)} left in your weekly budget</div></article>
            <article className="stat-card waste-card"><div className="stat-label">FOOD SAVED <span className="stat-icon green-icon">✳</span></div><div className="stat-value">4 <small>ingredients used in time</small></div><div className="stat-foot waste-foot"><span>↗</span> Your plan is making a difference</div></article>
          </section>

          <div className="dashboard-columns">
            <section className="panel meal-panel" id="week"><div className="panel-heading"><div><div className="section-kicker">MAKE ROOM FOR GOOD</div><h2>Your meal plan</h2></div><div className="week-controls"><button className="arrow-button" aria-label="Previous week">‹</button><span>Oct 21 – 27</span><button className="arrow-button" aria-label="Next week">›</button><button className="text-button" onClick={() => setActiveTab('All')}>Full plan <span>↗</span></button></div></div>
              <div className="meal-tabs">{['Week', 'Recipes', 'Favorites'].map((tab) => <button key={tab} className={activeTab === tab ? 'meal-tab selected' : 'meal-tab'} onClick={() => setActiveTab(tab)}>{tab}</button>)}</div>
              <div className="week-grid">{meals.map((day) => <article className={day.day === 'TUE' ? 'day-column today-column' : 'day-column'} key={day.day}><div className="day-heading"><span>{day.day}</span><strong>{day.date}</strong></div>{[day.breakfast, day.lunch, day.dinner].map((meal, index) => <button className="meal-card" key={meal[0]} onClick={() => setNotice(`${meal[0]} added to your plan.`)}><span className="meal-type">{['BREAKFAST', 'LUNCH', 'DINNER'][index]}</span><span className="meal-emoji">{meal[1]}</span><strong>{meal[0]}</strong><span className="meal-time">◷ &nbsp;{meal[2]}</span></button>)}</article>)}</div>
              <div className="meal-footer"><span><span className="footer-dot" /> 12 meals planned <span className="footer-separator">·</span> 3 open spots</span><button className="suggest-button" onClick={() => setNotice('Meal ideas are ready: try a pantry-friendly spinach pasta tonight.')}>✦ &nbsp;Suggest a meal</button></div>
            </section>

            <section className="panel pantry-panel" id="pantry"><div className="panel-heading"><div><div className="section-kicker">WHAT YOU HAVE</div><h2>Pantry <span className="count-badge">{pantry.length}</span></h2></div><button className="add-button" onClick={() => setAdding((value) => !value)}>＋ Add item</button></div>
              <label className="search-box"><span>⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find an ingredient..." /></label>
              {adding && <form className="add-item-form" onSubmit={addPantryItem}><input autoFocus value={newItem} onChange={(event) => setNewItem(event.target.value)} placeholder="Ingredient name" aria-label="Ingredient name" /><button type="submit">Add</button></form>}
              <div className="pantry-list">{filteredPantry.slice(0, showAll ? filteredPantry.length : 4).map((item) => <div className="pantry-item" key={item.name}><div className={`ingredient-icon ${item.color}`}>{item.icon}</div><div className="ingredient-info"><strong>{item.name}</strong><span>{item.amount} <i>·</i> {item.category}</span></div><div className={item.days <= 2 ? 'expiry urgent' : 'expiry'}><span>{item.days <= 2 ? '◷' : '◷'}</span>{item.days === 1 ? 'Tomorrow' : `${item.days} days`}</div></div>)}</div>
              <div className="pantry-footer"><span><span className="expiry-dot" /> {pantry.filter((item) => item.days <= 2).length} items expiring soon</span><button onClick={() => setShowAll((value) => !value)}>{showAll ? 'Show less' : 'View pantry'} <span>→</span></button></div>
            </section>
          </div>

          <section className="panel grocery-panel" id="groceries"><div className="panel-heading"><div><div className="section-kicker">READY WHEN YOU ARE</div><h2>This week’s shopping <span className="grocery-subtitle">· &nbsp;{checked} of {groceries.length} picked up</span></h2></div><button className="view-list-button" onClick={() => setGroceries((items) => items.map((item) => ({ ...item, checked: true })))}>Mark all picked up <span>✓</span></button></div>
            <div className="grocery-progress"><span style={{ width: `${(checked / groceries.length) * 100}%` }} /></div>
            <div className="grocery-items">{groceries.map((item) => <button className={item.checked ? 'grocery-item bought' : 'grocery-item'} key={item.name} onClick={() => setGroceries((items) => items.map((row) => row.name === item.name ? { ...row, checked: !row.checked } : row))}><span className="check-box">{item.checked ? '✓' : ''}</span><span className="grocery-name">{item.name}</span><span className="grocery-category">{item.category}</span><span className="grocery-amount">{item.amount}</span></button>)}</div>
          </section>
          <footer className="page-footer"><span>Made with care for your kitchen <span>✳</span></span><span>Good food. Good planning. Less waste.</span></footer>
        </div>
      </main>
    </div>
  );
}
