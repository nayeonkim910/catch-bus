import { BrowserRouter } from 'react-router';
import { DashboardShell } from './features/layout/DashboardShell';

function App() {
  return (
    <BrowserRouter>
      <DashboardShell />
    </BrowserRouter>
  );
}

export default App;
