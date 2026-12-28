import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import SearchResults from './pages/SearchResults';
import RecipeDetails from './pages/RecipeDetails';
import Favorites from './pages/Favorites';
import NavBar from './components/NavBar';
import Signup from "./pages/Signup";
import Login from "./pages/Login";

export default function App() {
  return (
    <div className="app-root">
      <NavBar />
      <main className={window.location.pathname === '/' ? '' : 'legacy-main'}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<SearchResults />} />
          <Route path="/recipes/:id" element={<RecipeDetails />} />
          <Route path="/favorites" element={<Favorites />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/login" element={<Login />} />
        </Routes>
      </main>
    </div>
  );
}
