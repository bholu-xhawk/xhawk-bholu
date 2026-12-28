import React, { Suspense } from 'react';
import { Link, Routes, Route } from 'react-router-dom';
import Home from './pages/Home.jsx';

const About = React.lazy(() => import('./pages/About.jsx'));

function RouteFallback() {
  return (
    <div role="status" aria-live="polite">
      Loading About…
    </div>
  );
}

export default function App() {
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <nav className="p-4 bg-white shadow">
        <ul className="flex gap-4">
          <li>
            <Link className="text-blue-600 hover:underline" to="/">Home</Link>
          </li>
          <li>
            <Link className="text-blue-600 hover:underline" to="/about">About</Link>
          </li>
        </ul>
      </nav>
      <main className="p-6">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route
            path="/about"
            element={
              <Suspense fallback={<RouteFallback />}>
                <About />
              </Suspense>
            }
          />
        </Routes>
      </main>
    </div>
  );
}
