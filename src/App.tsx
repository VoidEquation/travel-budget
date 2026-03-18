import { HashRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import ExpenseInput from './pages/ExpenseInput';
import History from './pages/History';
import BudgetSettings from './pages/BudgetSettings';
import Settings from './pages/Settings';

function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/add" element={<ExpenseInput />} />
          <Route path="/history" element={<History />} />
          <Route path="/budget" element={<BudgetSettings />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}

export default App;
