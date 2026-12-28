import React from 'react';
import { Link, useLocation } from 'react-router-dom';

export default function NavBar() {
  const location = useLocation();
  if (location.pathname === '/') return null;
  return <header className="legacy-nav"><Link to="/" className="legacy-brand"><span>m</span> MealMap</Link><nav><Link to="/">Overview</Link><Link to="/search">Find recipes</Link><Link to="/favorites">Saved meals</Link></nav></header>;
}
