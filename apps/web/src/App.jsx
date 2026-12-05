import React from 'react';
import { Link, Routes, Route } from 'react-router-dom';
import ThemeToggle from './components/ThemeToggle.jsx';
import Home from './pages/Home.jsx';
import About from './pages/About.jsx';

const linkClassName =
  'rounded-md px-2 py-1 text-blue-700 transition hover:bg-blue-50 hover:text-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-white dark:text-blue-300 dark:hover:bg-slate-800 dark:hover:text-blue-200 dark:focus:ring-blue-300 dark:focus:ring-offset-slate-950';

export default function App() {
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <nav className="border-b border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
        <div className="mx-auto flex max-w-5xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <ul className="flex flex-wrap items-center gap-3">
            <li>
              <Link className={linkClassName} to="/">
                Home
              </Link>
            </li>
            <li>
              <Link className={linkClassName} to="/about">
                About
              </Link>
            </li>
          </ul>
          <ThemeToggle />
        </div>
      </nav>
      <main className="mx-auto max-w-5xl p-6">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
        </Routes>
      </main>
    </div>
  );
}
