import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { startCounting } from './lib/dexo-count.js';
import './index.css';

startCounting('photos');
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
