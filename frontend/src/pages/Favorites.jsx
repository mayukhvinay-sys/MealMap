import React, { useEffect, useState } from 'react';
import API from '../api';
import RecipeCard from '../components/RecipeCard';

export default function Favorites() {
  const [recipes, setRecipes] = useState([]);

  useEffect(() => {
    // Get saved favorite IDs from localStorage
    const favs = JSON.parse(localStorage.getItem("favorites") || "[]");

    // If no favorites saved, show empty state
    if (favs.length === 0) {
      setRecipes([]);
      return;
    }

    // Fetch each recipe by ID
    Promise.all(
      favs.map(id =>
        API.get(`/recipes/${id}`)
          .then(res => res.data)
          .catch(() => null)   // if recipe doesn't exist
      )
    ).then(results => {
      // Remove null values
      setRecipes(results.filter(recipe => recipe !== null));
    });

  }, []);

  return (
    <div>
      <h2>Your Favorites</h2>

      {recipes.length === 0 ? (
        <p>No favorite recipes yet.</p>
      ) : (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "20px" }}>
          {recipes.map(recipe => (
            <RecipeCard key={recipe._id} recipe={recipe} />
          ))}
        </div>
      )}
    </div>
  );
}
