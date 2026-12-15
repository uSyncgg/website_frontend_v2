import { Route } from 'react-router';

import CodRoutes from './CodRoutes';
import CSRoutes from './CSRoutes';
import HaloRoutes from './HaloRoutes';
import LolRoutes from './LolRoutes';
import RLRoutes from './RLRoutes';
import ValorantRoutes from './ValorantRoutes';
import WzRoutes from './WzRoutes';

// Elements rather than a component, because <Routes> only accepts <Route> and fragment children.
export const gameRoutes = (
    <>
        <Route path="/games/call-of-duty/*" element={<CodRoutes />} />
        <Route path="/games/CS2/*" element={<CSRoutes />} />
        <Route path="/games/halo/*" element={<HaloRoutes />} />
        <Route path="/games/LoL/*" element={<LolRoutes />} />
        <Route path="/games/RocketLeague/*" element={<RLRoutes />} />
        <Route path="/games/Valorant/*" element={<ValorantRoutes />} />
        <Route path="/games/warzone/*" element={<WzRoutes />} />
    </>
);
