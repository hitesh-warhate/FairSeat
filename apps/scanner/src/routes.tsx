/** Every page of the gate scanner and its URL. */
import type { RouteObject } from 'react-router-dom';
import { GateShell } from './GateShell';
import { SelectShowPage } from './pages/SelectShowPage';
import { GatePage } from './pages/GatePage';

export const routes: RouteObject[] = [
  {
    element: <GateShell />,
    children: [
      { path: '/', element: <SelectShowPage /> },
      { path: '/shows/:showId', element: <GatePage /> },
    ],
  },
];
