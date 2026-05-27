import React from "react";
import { Link } from "react-router-dom";

export default function RecipeCard({ recipe }) {
  const toggleFav = () => {
    let favs = JSON.parse(localStorage.getItem("favorites") || "[]");

    if (favs.includes(recipe._id)) {
      favs = favs.filter((f) => f !== recipe._id);
      alert("Removed from favorites!");
    } else {
      favs.push(recipe._id);
      alert("Added to favorites!");
    }

    localStorage.setItem("favorites", JSON.stringify(favs));
  };

  return (
    <div style={styles.card}>
      <img src={recipe.image} alt={recipe.title} style={styles.image} />

      <div style={{ padding: "12px" }}>
        <h3 style={styles.title}>{recipe.title}</h3>
        <p style={styles.desc}>{recipe.description}</p>

        <p style={styles.meta}>
          {recipe.cookTime} • ⭐ {recipe.rating}
        </p>

        <div style={styles.btnRow}>
          {/* View button */}
          <Link to={`/recipes/${recipe._id}`} style={styles.viewBtn}>
            View Recipe
          </Link>

          {/* Favorite button */}
          <button onClick={toggleFav} style={styles.favBtn}>
            ❤️ Favorite
          </button>
        </div>
      </div>
    </div>
  );
}

const styles = {
  card: {
    breakInside: "avoid",
    background: "white",
    marginBottom: "20px",
    borderRadius: "12px",
    overflow: "hidden",
    boxShadow: "0 4px 15px rgba(0,0,0,0.15)",
    display: "flex",
    flexDirection: "column",
    height: "100%",
  },
  image: {
  width: "100%",
  height: "180px",      
  objectFit: "cover",   
  display: "block",
  borderBottom: "1px solid #eee"
  },
  content: {
  display: "flex",
  flexDirection: "column",
  justifyContent: "space-between",
  height: "100%",
  padding: "12px",
  },
  title: {
    margin: "0 0 6px 0",
    color: "#4A004E",
    fontSize: "1.1rem",
    fontWeight: "bold",
  },
  desc: {
    margin: "0 0 10px 0",
    color: "#444",
  },
  meta: {
    margin: "0 0 15px 0",
    color: "#666",
    fontSize: "0.9rem",
  },
  btnRow: {
    display: "flex",
    justifyContent: "space-between",
    gap:"10px",
    marginTop: "12px",
  },
  viewBtn: {
    background: "#6200EE",
    color: "white",
    padding: "8px 12px",
    borderRadius: "6px",
    textDecoration: "none",
    fontSize: "0.85rem",
  },  
  favBtn: {
    background: "#FF3366",
    color: "white",
    padding: "8px 12px",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    fontSize: "0.85rem",
  },
};
