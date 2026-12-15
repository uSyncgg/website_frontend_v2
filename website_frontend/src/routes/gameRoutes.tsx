import { Route } from 'react-router';
import { GAMES, type Game } from 'data/games';
import { GameHub } from 'pages/Games/GameHub';
import { HeadToHeadPage } from 'pages/Games/Sections/HeadToHeadPage';
import { LansPage } from 'pages/Games/Sections/LansPage';
import { LeaguesPage } from 'pages/Games/Sections/LeaguesPage';
import { WagersPage } from 'pages/Games/Sections/WagersPage';
import { LeagueDetail } from 'pages/Games/Shared/LeagueDetail';
import { PlatformDetail } from 'pages/Games/Shared/PlatformDetail';
import { NotFound } from 'pages/NotFound';

// Every game shares these pages, so each is keyed by game: without that, moving from one game to another would keep the
// first game's sort and filters.
const routesFor = (game: Game) => {
    const { slug, apiName, path } = game;
    const { leagues, lans, wagers, headToHead } = game.sections;

    return (
        <Route key={slug}>
            <Route path={path} element={<GameHub key={slug} game={game} />} />
            {leagues && (
                <>
                    <Route path={leagues.path} element={<LeaguesPage key={slug} game={game} section={leagues} />} />
                    <Route
                        path={`${leagues.path}/*`}
                        element={<LeagueDetail key={slug} game={apiName} sectionPath={leagues.path} />}
                    />
                </>
            )}
            {lans && <Route path={lans.path} element={<LansPage key={slug} game={game} section={lans} />} />}
            {wagers && (
                <>
                    <Route path={wagers.path} element={<WagersPage key={slug} game={game} section={wagers} />} />
                    <Route
                        path={`${wagers.path}/*`}
                        element={
                            <PlatformDetail key={slug} eventType="wagers" game={apiName} sectionPath={wagers.path} />
                        }
                    />
                </>
            )}
            {headToHead && (
                <>
                    <Route
                        path={headToHead.path}
                        element={<HeadToHeadPage key={slug} game={game} section={headToHead} />}
                    />
                    <Route
                        path={`${headToHead.path}/*`}
                        element={
                            <PlatformDetail
                                key={slug}
                                eventType="head-to-head"
                                game={apiName}
                                sectionPath={headToHead.path}
                            />
                        }
                    />
                </>
            )}
            <Route path={`${path}/*`} element={<NotFound />} />
        </Route>
    );
};

// Elements rather than a component, because <Routes> only accepts <Route> and fragment children.
export const gameRoutes = <>{GAMES.map(routesFor)}</>;
