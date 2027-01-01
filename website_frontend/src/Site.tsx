import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router';

// Navbar & Footer
import { Navbar, Footer, ScrollToTop, ErrorBoundary } from 'components';

// Account Setup
import { SignUpFormWizard } from 'components';

// Home + Top Level Pages
import { Home } from 'pages/Home';
import { Games } from 'pages/Games';
import { Leagues } from 'pages/Leagues';
import { Lans } from 'pages/Lans';
import { Tournaments } from 'pages/Tournaments';

// More Pages
import { ContactUs } from 'pages/More/ContactUs';
import { Faqs } from 'pages/More/Faqs';
import { PostYourEventEntry } from 'pages/More/PostYourEventEntry';
import { Verification } from 'pages/More/Verification';
import { ReportProblem } from 'pages/More/ReportProblem';
import { ComingSoon } from 'pages/More/ComingSoon';
import { TermsOfService } from 'pages/More/TermsOfService';
import { PrivacyPolicy } from 'pages/More/PrivacyPolicy';

// LAN Pages
import { Conventions } from 'pages/Games/Conventions/Conventions';

// Game & Section Routes
import { gameRoutes } from './routes/gameRoutes';
import LanRoutes from './routes/LanRoutes';
import { passRoutes } from './routes/passRoutes';
import { eventDashboardUrl, ROUTE_PATHS } from './routes/routePaths';
import ArticleRoutes from './routes/ArticleRoutes';
import TournamentRoutes from './routes/TournamentRoutes';

// Authentication Routes
import { AuthPage } from 'pages/Accounts/Authentication/AuthPage';
import { ForgotPassword } from 'pages/Accounts/Authentication/ForgotPassword';
import { ResetPassword } from 'pages/Accounts/Authentication/ResetPassword';
import { RequireCompleteProfile, RedirectIfProfileComplete, RequireAdmin, LoadingWheel } from 'components';
import { EventDashboard } from 'pages/Host/EventDashboard';
import { ConvertListedEventPage } from 'pages/Host/ConvertListing/ConvertListedEventPage';
import { EditListedEventPage } from 'pages/Host/EditListing/EditListedEventPage';
import { EventFormPage } from 'pages/Host/EventForm/EventFormPage';
import { ManageEvent, EventOverview } from 'pages/Host/ManageEvent';
import { EventEntrants } from 'pages/Host/EventEntrants';
import { EventSeeding } from 'pages/Host/EventSeeding';
import { EventBracket } from 'pages/Host/EventBracket';
import { EventQueue } from 'pages/Host/EventQueue';
import { PublicBracket } from 'pages/Host/PublicBracket';
import { MatchPage } from 'pages/Host/MatchPage';
import { TeamPage } from 'pages/Teams/TeamPage';
import { Profile, MyProfile } from 'pages/Accounts/Profile/Profile';
import { ProfileSettings, ProfileSettingsHome, AddProfile } from 'pages/Accounts/Settings/ProfileSettings';
import { ClaimEvent } from 'pages/Accounts/ClaimEvent/ClaimEvent';
import { CurrentUserProvider } from 'hooks';
import { ChatProvider } from 'components/Chat/ChatContext';
import { ChatWindow } from 'components/Chat/ChatWindow';

// Only admins download the dashboard (see RequireAdmin).
const AdminAnalytics = lazy(() => import('pages/Admin/AdminAnalytics').then((m) => ({ default: m.AdminAnalytics })));
const StaffPassEvent = lazy(() => import('pages/Admin/StaffPassEvent').then((m) => ({ default: m.StaffPassEvent })));

/** The whole site: its frame and every page's route. index.js gives it the router. */
export const Site = () => (
    <CurrentUserProvider>
        <ChatProvider>
            <ScrollToTop />
            <div className="app-container">
                <Navbar />

                <main className="main-content">
                    <ErrorBoundary>
                        <Routes>
                            {/* Home Page */}
                            <Route path="/" element={<Home />} />
                            <Route path="/home" element={<Home />} />

                            {/* Top Level Pages */}
                            <Route path="/games" element={<Games />} />
                            <Route path="/leagues" element={<Leagues />} />
                            <Route path="/lans" element={<Lans />} />
                            <Route path="/tournaments" element={<Tournaments />} />

                            {/* More Pages */}
                            <Route path="/more/verification" element={<Verification />} />
                            <Route path="/more/eventhost" element={<PostYourEventEntry />} />
                            <Route path="/more/contactus" element={<ContactUs />} />
                            <Route path="/more/FAQ" element={<Faqs />} />
                            <Route path="/more/articles/*" element={<ArticleRoutes />} />
                            <Route path="/more/terms-of-service" element={<TermsOfService />} />
                            <Route path="/more/privacy-policy" element={<PrivacyPolicy />} />
                            <Route path="/reportproblem" element={<ReportProblem />} />
                            <Route path="/Comingsoon" element={<ComingSoon />} />

                            {/* Game Pages Minus LANs and Tournaments */}
                            {gameRoutes}

                            {/* Tournaments */}
                            <Route path={ROUTE_PATHS.tournament} element={<TournamentRoutes />} />

                            {/* Event Pass Portal */}
                            {passRoutes}

                            {/* LANs */}
                            <Route path="/other-lans" element={<Conventions />} />
                            <Route path={ROUTE_PATHS.lan} element={<LanRoutes />} />

                            {/* Authentication Routes */}
                            <Route path="/login" element={<AuthPage mode="login" />} />
                            <Route path="/signup" element={<AuthPage mode="signup" />} />
                            <Route path="/forgot-password" element={<ForgotPassword />} />
                            <Route path="/reset-password" element={<ResetPassword />} />

                            {/* Public Profiles */}
                            {/* The signed in user's own profile: forwards to their default profile, or shows a
                blank "incomplete" profile before sign-up is finished. */}
                            <Route path={ROUTE_PATHS.ownProfile} element={<RequireCompleteProfile />}>
                                <Route index element={<MyProfile />} />
                            </Route>
                            {/* :username is optional - the page corrects it to the profile's current name. */}
                            <Route path={ROUTE_PATHS.profile} element={<Profile />} />
                            <Route path={ROUTE_PATHS.stats} element={<Profile stats />} />

                            {/* Profile Completion — logged-in users only; RedirectIfProfileComplete sends finished accounts on. */}
                            <Route element={<RequireCompleteProfile />}>
                                <Route element={<RedirectIfProfileComplete />}>
                                    <Route path="/complete-profile" element={<SignUpFormWizard />} />
                                </Route>
                            </Route>

                            {/* Profile Settings — logged-in users only; RequireCompleteProfile sends everyone else to /login.
                Each profile (player, host, venue) has its own settings; /add/:type adds a new one. */}
                            <Route path="/settings/profile" element={<RequireCompleteProfile />}>
                                <Route index element={<ProfileSettingsHome />} />
                                <Route path={ROUTE_PATHS.addProfile} element={<AddProfile />} />
                                <Route path={ROUTE_PATHS.settings} element={<ProfileSettings />} />
                            </Route>

                            {/* Event Dashboard - every signed-in account: events entered, and (as a host) events run. */}
                            <Route path={ROUTE_PATHS.eventDashboard} element={<RequireCompleteProfile />}>
                                <Route index element={<EventDashboard />} />
                            </Route>

                            {/* A team's page: roster, owner, and (for the owner) managing it. Public. */}
                            <Route path={ROUTE_PATHS.team} element={<TeamPage />} />

                            <Route
                                path="/host/events"
                                element={<Navigate to={eventDashboardUrl('hosting')} replace />}
                            />
                            {/* Any host profile can post an event: EventFormPage checks for one itself. */}
                            <Route path={ROUTE_PATHS.createEvent} element={<EventFormPage />} />
                            {/* Managing an event is per event: any signed-in account can open the route, and
                ManageEvent only shows it to the event's host or one of its admins (canManage, worked out
                by the API). Admins are player profiles, so a check for a host profile would lock them out. */}
                            <Route path={ROUTE_PATHS.manageEvent} element={<RequireCompleteProfile />}>
                                <Route element={<ManageEvent />}>
                                    <Route index element={<EventOverview />} />
                                    <Route path={ROUTE_PATHS.eventEntrants} element={<EventEntrants />} />
                                    <Route path={ROUTE_PATHS.eventSeeding} element={<EventSeeding />} />
                                    <Route path={ROUTE_PATHS.eventBracket} element={<EventBracket />} />
                                    <Route path={ROUTE_PATHS.eventIssueQueue} element={<EventQueue />} />
                                </Route>
                            </Route>
                            {/* The API only gives a listed event to edit to its owner. */}
                            <Route path={ROUTE_PATHS.editListedEvent} element={<RequireCompleteProfile />}>
                                <Route index element={<EditListedEventPage />} />
                            </Route>
                            <Route path={ROUTE_PATHS.convertListedEvent} element={<RequireCompleteProfile />}>
                                <Route index element={<ConvertListedEventPage />} />
                            </Route>
                            {/* Public, read-only bracket page players are sent to. */}
                            <Route path={ROUTE_PATHS.bracket} element={<PublicBracket />} />
                            {/* One match: opponents, rosters, rules, maps, reporting. Public. */}
                            <Route path={ROUTE_PATHS.match} element={<MatchPage />} />

                            {/* Admin: RequireAdmin asks the backend before anything here is downloaded or shown. */}
                            <Route path="/admin" element={<RequireAdmin />}>
                                <Route
                                    path={ROUTE_PATHS.adminAnalytics}
                                    element={
                                        <Suspense fallback={<LoadingWheel />}>
                                            <AdminAnalytics />
                                        </Suspense>
                                    }
                                />
                                <Route
                                    path={ROUTE_PATHS.staffPassPage}
                                    element={
                                        <Suspense fallback={<LoadingWheel />}>
                                            <StaffPassEvent />
                                        </Suspense>
                                    }
                                />
                            </Route>

                            {/* Hosts claim an existing event listing as theirs. Logged-out visitors go through
                /login (RequireCompleteProfile) and come back here afterwards. */}
                            <Route path={ROUTE_PATHS.claimEvent} element={<RequireCompleteProfile />}>
                                <Route index element={<ClaimEvent />} />
                            </Route>
                        </Routes>
                    </ErrorBoundary>
                </main>

                <Footer />
                <ChatWindow />
            </div>
        </ChatProvider>
    </CurrentUserProvider>
);
