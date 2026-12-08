import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { DashboardShell } from './features/layout/DashboardShell';
import { STATION_PATH } from '@features/selection/paths';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<DashboardShell />} />
        <Route path={STATION_PATH} element={<DashboardShell />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
