import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import API from '../api';

export default function RecipeDetails() {
  const { id } = useParams();
  const [r, setR] = useState(null);

  // comment states
  const [commentText, setCommentText] = useState('');
  const [rating, setRating] = useState(5);
  const [name, setName] = useState('');

  useEffect(() => {
    API.get(`/recipes/${id}`).then(res => setR(res.data)).catch(console.error);
  }, [id]);

  // Send comment to backend
  const submitComment = async () => {
    if (!commentText.trim()) return alert("Please enter a comment.");

    const res = await API.post(`/recipes/${id}/comment`, {
      name: name || "Anonymous",
      text: commentText,
      rating
    });

    setR(prev => ({ ...prev, comments: res.data.comments }));
    setCommentText('');
    setName('');
    setRating(5);
  };

  if (!r) return <div>Loading…</div>;

  return (
    <div style={{ padding: "20px" }}>
      <h2>{r.title}</h2>
      <img src={r.image} alt={r.title} style={{ width: '100%', maxWidth: 800 }} />
      <p>{r.description}</p>

      <h3>Ingredients</h3>
      <ul>{r.ingredients.map((i, idx) => <li key={idx}>{i}</li>)}</ul>

      <h3>Steps</h3>
      <ol>{r.steps.map((s, idx) => <li key={idx}>{s}</li>)}</ol>

      <h3>Cook time: {r.cookTime} • Rating: {r.rating}</h3>

      {/* ⭐ Comments Section */}
      <hr />
      <h2>Comments</h2>

      {/* Add Comment */}
      <div style={{ marginBottom: "20px" }}>
        <input 
          placeholder="Your name (optional)" 
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={{ padding: 8, width: 300 }}
        />
        <br /><br />

        <textarea
          placeholder="Write a comment..."
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          style={{ width: "100%", height: 80, padding: 10 }}
        />
        <br />

        <label> Rating: </label>
        <select value={rating} onChange={(e) => setRating(Number(e.target.value))}>
          <option value={5}>⭐⭐⭐⭐⭐</option>
          <option value={4}>⭐⭐⭐⭐</option>
          <option value={3}>⭐⭐⭐</option>
          <option value={2}>⭐⭐</option>
          <option value={1}>⭐</option>
        </select>

        <br /><br />
        <button onClick={submitComment}>Submit Comment</button>
      </div>

      {/* Show Comments */}
      {r.comments?.length === 0 && <p>No comments yet</p>}
      {r.comments?.map((c, i) => (
        <div key={i} style={{ 
          background: "#282222ff", 
          padding: 10, 
          borderRadius: 8, 
          marginBottom: 10 
        }}>
          <strong>{c.name}</strong> — { "⭐".repeat(c.rating) }
          <p>{c.text}</p>
          <small>{new Date(c.date).toLocaleString()}</small>
        </div>
      ))}
    </div>
  );
}
