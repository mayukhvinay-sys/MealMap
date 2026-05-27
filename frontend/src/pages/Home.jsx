import React, { useEffect, useState } from 'react';
import API from '../api';
import RecipeCard from '../components/RecipeCard';

export default function Home(){
  const [recipes, setRecipes] = useState([]);
  useEffect(()=>{ API.get('/recipes').then(r=>setRecipes(r.data)).catch(console.error); }, []);
  return (
    <div>
      <h2>Featured Recipes</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "20px", padding: "20px" }}>
  {recipes.map((r) => (
    <RecipeCard key={r._id} recipe={r} />
  ))}
      </div>
    </div>
  );
}
