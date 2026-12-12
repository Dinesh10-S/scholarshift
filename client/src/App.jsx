import { Routes, Route, Navigate } from 'react-router-dom';

import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import Signup from './pages/Signup.jsx';

import Dashboard from './pages/Dashboard.jsx';
import Analyze from './pages/Analyze.jsx';
import Profile from './pages/Profile.jsx';
import Report from './pages/Report.jsx';
import Watchlist from './pages/Watchlist.jsx';
import Monitoring from './pages/Monitoring.jsx';
import Notifications from './pages/Notifications.jsx';
import Checklist from './pages/Checklist.jsx';

import ProtectedRoute from './components/ProtectedRoute.jsx';

function Protected({ children }) {
  return <ProtectedRoute>{children}</ProtectedRoute>;
}

export default function App() {
  return (
    <Routes>

      <Route path="/" element={<Landing/>}/>
      <Route path="/login" element={<Login/>}/>
      <Route path="/signup" element={<Signup/>}/>

      <Route path="/dashboard" element={
        <Protected><Dashboard/></Protected>
      }/>

      <Route path="/analyze" element={
        <Protected><Analyze/></Protected>
      }/>

      <Route path="/profile" element={
        <Protected><Profile/></Protected>
      }/>

      <Route path="/report" element={
        <Protected><Report/></Protected>
      }/>

      <Route path="/watchlist" element={
        <Protected><Watchlist/></Protected>
      }/>

      <Route path="/monitoring" element={
        <Protected><Monitoring/></Protected>
      }/>

      <Route path="/notifications" element={
        <Protected><Notifications/></Protected>
      }/>

      <Route path="/checklist" element={
        <Protected><Checklist/></Protected>
      }/>

      <Route path="*" element={<Navigate to="/" replace/>}/>

    </Routes>
  );
}