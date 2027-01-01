import { Route, Routes } from 'react-router';

import { CodTournaments } from 'pages/Games/Cod/Tournaments/CodTournaments';
import { TournamentDetail } from 'pages/Games/Shared/TournamentDetail';

const TournamentRoutes = () => (
    <Routes>
        <Route path="call-of-duty-tournaments" element={<CodTournaments />} />
        <Route path="*" element={<TournamentDetail />} />
    </Routes>
);

export default TournamentRoutes;
