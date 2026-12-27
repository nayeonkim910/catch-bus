import { Navigate, Route, Routes } from 'react-router';
import { StationArrivalsView } from '@features/details/arrivals/StationArrivalsView';
import { RouteDetail } from '@features/details/route-detail/RouteDetail';
import { DashboardShell } from '@features/layout/DashboardShell';
import { ROUTE_PATH, STATION_PATH } from '@features/selection/paths';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<DashboardShell />}>
        <Route path={STATION_PATH} element={<StationArrivalsView />} />
        <Route path={ROUTE_PATH} element={<RouteDetail />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
