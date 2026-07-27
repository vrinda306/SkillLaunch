import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/AdminDashboard';
import ProviderDashboard from './pages/ProviderDashboard';
import LearnerDashboard from './pages/LearnerDashboard';
import ContentWithFeedback from './pages/ContentWithFeedback';
import Landing from './pages/landing';
import Profile from './pages/Profile';

// NOTE: Chatbot is NOT here anymore.
// It is included inside each dashboard individually so it resets per user session.

const Protected = ({ element, roles }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to='/login' />;
  if (roles && !roles.includes(user.role)) return <Navigate to='/login' />;
  return element;
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path='/admin' element={<Protected element={<AdminDashboard />} roles={['Admin']} />} />
          <Route path='/provider' element={<Protected element={<ProviderDashboard />} roles={['ContentProvider']} />} />
          <Route path='/learner' element={<Protected element={<LearnerDashboard />} roles={['Learner']} />} />
          <Route path="/content/:id" element={<ContentWithFeedback />} />
          <Route path="/profile" element={<Profile />} />
          <Route path='*' element={<Navigate to='/' />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;