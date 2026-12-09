import { Navigate, Route, Routes } from 'react-router';
import { DetailsContent } from '@features/details/DetailsContent';
import { RouteDetail } from '@features/details/RouteDetail';
import { DashboardShell } from '@features/layout/DashboardShell';
import { ROUTE_PATH, STATION_PATH } from '@features/selection/paths';

export default function App() {
  return (
    <Routes>
      <Route element={<DashboardShell />}>
        <Route index element={<DetailsContent />} />
        <Route path={STATION_PATH} element={<DetailsContent />} />
        <Route path={ROUTE_PATH} element={<RouteDetail />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
