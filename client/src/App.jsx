import { useContext } from 'react'
import { Context } from '@/context/AuthContext';
import { Routes, Route, Navigate } from 'react-router-dom';
import Dashboard from '@/components/Dashboard/Dashboard';
import TransactionDashBoard from '@/components/Transaction/TransactionDashBoard';
import Stats from '@/components/Stats/Stats';
import Auth from '@/components/Auth/Login';
import GroupsList from './components/Group/GroupsList';
import GroupDetail from './components/Group/GroupDetail';
import GroupStats from './components/Stats/GroupStats';
import TransactionDetail from './components/Transaction/TransactionDetail'
import Loader from './components/ui/Loader';
import Search from './components/Search/Search';
import ProjectDashboard from './components/Project/ProjectDashboard';
import ProjectDetails from './components/Project/ProjectDetails';

function App() {
  const { user, loading } = useContext(Context);

  if(loading){
    return <Loader />;
  }

  return (
    <Routes>
      <Route 
        path="/Auth" 
        element={user ? <Navigate to="/" /> : <Auth />}
      />
      <Route 
        path="/" 
        element={user ? <Dashboard /> : <Navigate to="/Auth" />}
      />
      <Route 
        path="/transactions" 
        element={user ? <TransactionDashBoard /> : <Navigate to="/Auth" />}
      />
      <Route 
        path="/stats" 
        element={user ? <Stats /> : <Navigate to="/Auth" />}
      />
      <Route 
        path="/projects" 
        element={user ? <ProjectDashboard /> : <Navigate to="/Auth" />} 
      />
      <Route 
        path="/projects/:id" 
        element={user ? <ProjectDetails /> : <Navigate to="/Auth" />} 
        />
      <Route 
        path="/groups" 
        element={user ? <GroupsList /> : <Navigate to="/Auth" />}
      />
      <Route 
        path="/groups/:id" 
        element={user ? <GroupDetail /> : <Navigate to="/Auth" />}
      />
      <Route 
        path="/groups/:id/stats" 
        element={user ? <GroupStats /> : <Navigate to="/Auth" />} 
      />

      <Route 
        path="/transaction/:id" 
        element={user ? <TransactionDetail /> : <Navigate to="/Auth" />} 
      />

      <Route
        path='/search'
        element={user ? <Search /> : <Navigate to='/Auth' />}
      />
    </Routes>
  )
}

export default App
