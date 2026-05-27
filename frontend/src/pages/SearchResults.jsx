import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import API from '../api';
import RecipeCard from '../components/RecipeCard';

function useQuery(){ return new URLSearchParams(useLocation().search); }

export default function SearchResults(){
  const q = useQuery().get('q') || '';
  const [results, setResults] = useState([]);
  useEffect(()=>{
    if (!q) return;
    API.get(`/recipes/search?q=${encodeURIComponent(q)}`).then(r=>setResults(r.data)).catch(console.error);
  }, [q]);

  return (
    <div>
      <h2>Search results for "{q}"</h2>
      <div style={{display:'flex', flexWrap:'wrap'}}>
        {results.map(r=> <RecipeCard key={r._id} recipe={r} />)}
      </div>
    </div>
  );
}
