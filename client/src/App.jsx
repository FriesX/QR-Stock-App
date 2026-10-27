import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth, can } from './AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import MasterData from './pages/MasterData';
import AssetDetail from './pages/AssetDetail';
import Labels from './pages/Labels';
import Scan from './pages/Scan';
import AuditSession from './pages/AuditSession';
import Tickets from './pages/Tickets';
import Users from './pages/Users';

/** Route guard. `action` restricts a route by capability; unauthorised users go to the dashboard. */
export function Protected({ action, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (action && !can(user, action)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route
        element={
          <Protected>
            <Layout />
          </Protected>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="master" element={<MasterData />} />
        <Route path="assets/:id" element={<AssetDetail />} />
        <Route path="labels" element={<Labels />} />
        <Route path="tickets" element={<Tickets />} />
        <Route
          path="scan"
          element={
            <Protected action="scan">
              <Scan />
            </Protected>
          }
        />
        <Route
          path="scan/:id"
          element={
            <Protected action="scan">
              <AuditSession />
            </Protected>
          }
        />
        <Route
          path="users"
          element={
            <Protected action="manageUsers">
              <Users />
            </Protected>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
