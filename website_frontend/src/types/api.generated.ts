// Generated from openapi.json by `npm run api:pull`. Do not edit: CI fails if this drifts from the schema.

export interface paths {
    "/tournaments/cod": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Tournaments
         * @description Calls functionality to get all tournaments related to the provided game.
         *
         *     ::param db the Async database session
         */
        get: operations["tournaments_tournaments_cod_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/health": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Healthcheck
         * @description Healthcheck endpoint for CRON job to keep backend alive.
         */
        get: operations["healthcheck_health_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/events/leagues/{game}/{parent}/children": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * League Children
         * @description Calls functionality to return the league children within a parent.
         *
         *     ::param game the game the user is looking at
         *     ::param parent the parent league that owns the children
         *     ::param db the asynchronous db session
         *
         *     ::return a list of the League response model
         */
        get: operations["league_children_events_leagues__game___parent__children_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/events/leagues/{game}/{path}/information": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * League Information
         * @description GET route to fetch leagues or their parents.
         *
         *     ::param path the string containing the frontend path slug
         *     ::param game the string containing the game
         *     ::param db the Asynchronous Session depending on the local session to acquire the db object
         *
         *     ::return either a league parent or a league validated by either the LeagueParentInformationOut or LeagueInformationOut schema
         */
        get: operations["league_information_events_leagues__game___path__information_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/events/leagues/{game}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Leagues
         * @description Calls functionality to return all leagues related to the provided game.
         *
         *     ::param game the game string for the desired game's leagues
         *     ::param db the asynchronous db session
         *
         *     ::return the response model containing all league information related to the game
         */
        get: operations["leagues_events_leagues__game__get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/events/lans/{game}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Lans
         * @description Calls functionality to return all lans related to the provided game.
         *
         *     ::param game the game string for the desired game's lans
         *     ::param db the asynchronous db session
         *
         *     ::return the reponse model containing all lan information related to the game
         */
        get: operations["lans_events_lans__game__get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/events/all_lans": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * All Lans
         * @description Calls functionality to return all lans but Past and Cancelled Events.
         *
         *     ::param db the asynchronous db session
         *
         *     ::return the reponse model containing those lans
         */
        get: operations["all_lans_events_all_lans_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/events/listed": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Own Listed Events
         * @description The signed in account's own listed events, a page at a time: current ones, then Past and
         *     Cancelled ones. The hosted ones are at GET /brackets/hosting.
         *
         *     ::param only current ones, or finished ones: Past and Cancelled. Both if left out
         *     ::param cursor the previous page's nextCursor, for the same `only`
         */
        get: operations["own_listed_events_events_listed_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/events/listed/tournaments/{game}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Current Listed Tournaments
         * @description A game's listed tournaments but Past and Cancelled Events, soonest first. The hosted ones are at
         *     GET /brackets/discover.
         *
         *     ::param game the game's name, such as "Call of Duty"
         */
        get: operations["current_listed_tournaments_events_listed_tournaments__game__get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/events/by-host/{public_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Host Profile Events
         * @description What a profile is shown as the host of, a page at a time: hosted and listed events, League Parents
         *     and listed platforms. Current ones first, then Past Events. Cancelled Events are left out, and so
         *     are the divisions a League Parent in the list has on its own page.
         *
         *     ::param public_id the host profile's (404 if there is none)
         *     ::param cursor the previous page's nextCursor
         */
        get: operations["host_profile_events_events_by_host__public_id__get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/events/lans/{path}/information": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Lan Information
         * @description GET route to get a lan's information, listed or hosted.
         *
         *     ::param path the string containing the frontend path slug
         *     ::param db the Asynchronous Session depending on the local session to acquire the db object
         *
         *     ::return the lan's information page (404 if there is none)
         */
        get: operations["lan_information_events_lans__path__information_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/events/tournaments/{path}/information": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Tournament Information
         * @description A tournament's information page, listed or hosted. 404 for an unknown one or a scraped one.
         */
        get: operations["tournament_information_events_tournaments__path__information_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/events/lans/{path}/bracket": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Lan Bracket
         * @description The LAN's published bracket for its page's "View bracket" link, or null until it's published.
         *     404 for an unknown LAN.
         */
        get: operations["lan_bracket_events_lans__path__bracket_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/events/wagers/{game}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Wagers
         * @description Calls functionality to return all wagers related to the provided game.
         *
         *     ::param game the game string for the desired game's wagers
         *     ::param db the asynchronous db session
         *
         *     ::return the response model containing all wager information related to the game
         */
        get: operations["wagers_events_wagers__game__get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/events/head-to-head/{game}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Xps
         * @description Calls functionality to return all xps related to the provided game.
         *
         *     ::param game the game string for the desired game's xps
         *     ::param db the asynchronous db session
         *
         *     ::return the response model containing all xp information related to the game
         */
        get: operations["xps_events_head_to_head__game__get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/events/{event_type}/{game}/{path}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Event Information By Path
         * @description GET request to get an event's information by its path.
         *
         *     ::param event_type the string indicating the evetn's type
         *     ::param game the string indicating what game the event is under
         *     ::param path the string indicating the frontend path slug
         *     ::param db the Asynchronous Session depending on the local session to acquire the db object
         *
         *     ::return an event validated by the EventModel schema union
         */
        get: operations["event_information_by_path_events__event_type___game___path__get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/events/{game}/verified": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Verified Events
         * @description GET route to fetch all verified events for a specific game.
         *
         *     ::param game the string containing the game to lookup
         *     ::param db the Asynchronous Session depending on the local session to acquire the db object
         *     ::param cache the TTL cache depending on the local session
         *
         *     ::return a dictionary containing a key showing the event type where its value is a list of events under that type validated by their respective schema
         */
        get: operations["verified_events_events__game__verified_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/events/{event_type}/verified/event/type": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Verified Events Type
         * @description GET route to fetch all verified events for a specific event type.
         *
         *     ::param event_type the string containing the table to query
         *     ::param db the Asynchronous Session depending on the local session to acquire the db object
         *     ::param cache the TTL cache depending on the local session
         *
         *     ::return a dictionary containing a key showing the event type where its value is a list of events under that type validated by their respective schema
         */
        get: operations["verified_events_type_events__event_type__verified_event_type_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/events/{event_id}/cancel": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Cancel Event
         * @description The event's owner cancels it, listed or hosted, with everything in it. Every entry fee and the
         *     guaranteed prize are refunded. Final. A listed event can only be cancelled before it starts.
         *
         *     ::param event_id the event's own id, or its bracket's public id
         */
        post: operations["cancel_event_events__event_id__cancel_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/events/{event_id}/address": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Event Address
         * @description The address an event's host typed and the match they picked, for its owner, its event admins
         *     and uSync staff. Everyone else gets a 404, and public responses only have the city and state
         *     and the pin.
         *
         *     ::param event_id the event's own id, or its bracket's public id
         */
        get: operations["event_address_events__event_id__address_get"];
        /**
         * Change Event Address
         * @description Changes a published LAN's or convention's address to the match picked for it, for those who can
         *     change its images. The match is looked up again, and the pin, city and state, and timezone all
         *     follow it. The start stays the same local time: 7 PM stays 7 PM. Everyone entered in a hosted
         *     LAN is told. Once a LAN has started, only uSync staff can move it to another timezone, and only
         *     a listed one: a 409 otherwise. A 422 means the match isn't found any more, or that in its
         *     timezone the start has already passed, and a 503 that the search is down: all leave the event as
         *     it was.
         *
         *     ::param event_id the event's own id, or its bracket's public id
         */
        put: operations["change_event_address_events__event_id__address_put"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/events/{event_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /**
         * Delete Event
         * @description Deletes an event that never held money, listed or hosted, with everything in it. Its owner has
         *     to cancel it first, before it starts or goes Live. uSync staff can delete it at any stage,
         *     audit logged.
         *
         *     ::param event_id the event's own id, or a hosted event's public id. The public id of a listed
         *         LAN's bracket is Not Found here: DELETE /brackets/{event_id} deletes only that bracket
         */
        delete: operations["delete_event_events__event_id__delete"];
        options?: never;
        head?: never;
        /**
         * Edit Listed Event
         * @description Changes a listed LAN, convention, tournament or league, for its owner until it's over, and for
         *     uSync staff at any stage but cancelled. Everyone else gets a 404. A field that isn't sent stays as it is, and
         *     null empties it. A 422 lists every problem in `errors`, each with the field it's on, and changes
         *     nothing.
         *
         *     Only staff can set `verified` (of an event with no host), `seoTitle`, `seoDescription` and
         *     `leagueParent`, and only they can move the start once the event has begun, or to a time that has passed. The game and
         *     team size can't change once a LAN has a bracket. A league without an owner that
         *     moves into a League Parent gets the parent's.
         *
         *     A league has a `startDate` instead of `startsAt`. Between seasons, its owner can't change what
         *     would bring last season's start back, such as a later `endDate`, without the next `startDate`.
         *
         *     To move a LAN, send `address` with the `reference` of the match picked for it, or with its
         *     `city`, `state` and `timezone`. The start stays the same local time: 7 PM stays 7 PM, unless
         *     `startsAt` is sent too, even if it's the same moment as before. A 409 if the LAN has started and
         *     anyone but staff moves it to another timezone.
         *     503 if the address search is down.
         *
         *     ::param event_id the event's own id, or its bracket's public id
         */
        patch: operations["edit_listed_event_events__event_id__patch"];
        trace?: never;
    };
    "/events/{event_id}/listing": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Own Listed Event
         * @description A listed event as it is now, for its owner to change with PATCH /events/{event_id}: its fields,
         *     its own images, how many passes people have paid for, and what can't be changed. A field can
         *     have an older value that's refused if it's sent back, so send only what changes. 404 for anyone
         *     but its owner, and a 409 that says why for an event that's over, cancelled or hosted.
         *
         *     ::param event_id the event's own id, or its bracket's public id
         */
        get: operations["own_listed_event_events__event_id__listing_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/events/{event_id}/conversion": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Conversion Starting Values
         * @description What the listing already says, for its owner's Convert to Hosted form to start with. Null where
         *     it doesn't say, or for a host profile that isn't one of the owner's. The prize is the one
         *     advertised, for reference. Refused, with the same status and message, if the event can't
         *     convert. Changes nothing.
         *
         *     ::param event_id the event's own id
         */
        get: operations["conversion_starting_values_events__event_id__conversion_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/events/{event_id}/convert": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Convert Event
         * @description The owner of a listed event that hasn't started converts it to hosted, for good. It keeps its
         *     id, path, name, description, start time and game, and registration opens right away. A
         *     guaranteed prize is taken from the owner's wallet: a short or frozen one is a 409. A field left
         *     out is never filled in from the listing. A 422 lists every problem in `errors`, each with
         *     the field it's on, and leaves the event listed as it was.
         *
         *     ::param event_id the event's own id
         */
        post: operations["convert_event_events__event_id__convert_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/events/{event_id}/bracket": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Create Lan Bracket
         * @description The owner of a listed LAN that sells team passes creates its bracket, with the settings uSync
         *     staff have. The LAN starts when its bracket does, so a different start is refused where its
         *     owner couldn't move it: 409 once it has started, 422 if the new one has passed.
         *
         *     ::param event_id the LAN's own id
         */
        post: operations["create_lan_bracket_events__event_id__bracket_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/events/{event_id}/images/{image}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Upload Event Image
         * @description Uploads or replaces a published event's Banner or Header Image, as on a Draft Event. A listed
         *     event's owner can, until it's over, and uSync staff can even then. A hosted event's owner, event
         *     admins and uSync staff can, until it has paid out. Nobody can once it's cancelled. Returns both of
         *     the event's own images.
         *
         *     ::param event_id the event's own id, or its bracket's public id
         */
        put: operations["upload_event_image_events__event_id__images__image__put"];
        post?: never;
        /**
         * Remove Event Image
         * @description Removes the image, so uSync's default shows instead, for those who can upload one. Returns both
         *     of the event's own images.
         *
         *     ::param event_id the event's own id, or its bracket's public id
         */
        delete: operations["remove_event_image_events__event_id__images__image__delete"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/events/{game}/verified/invalidate": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Invalidate Verified Events
         * @description POST route to invalidate the verified events when new verified events are posted.
         *
         *     ::param game the string containing the game to invalidate
         *     ::param cache the TTL cache depending on the local session
         *     ::param _ the token verification depending on the local session
         */
        post: operations["invalidate_verified_events_events__game__verified_invalidate_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/events/{event_type}/verified/invalidate/event-type": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Invalidate Verified Events Type
         * @description POST route to invalidate the verified events by event type when new verified events are posted.
         *
         *     ::param event_type the string containing the event type to invalidate
         *     ::param cache the TTL cache depending on the local session
         *     ::param _ the token verification depending on the local session
         */
        post: operations["invalidate_verified_events_type_events__event_type__verified_invalidate_event_type_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/sitemap.xml": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get Sitemap
         * @description GET route to fetch the backend generated sitemap.
         *
         *     ::param db the Asynchronous Session depending on the local session to acquire the db object
         *     ::param cache the TTL cache depending on the local session
         */
        get: operations["get_sitemap_sitemap_xml_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/sitemap/invalidate": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Invalidate Sitemap
         * @description POST route to invalidate the sitemap.
         *
         *     ::param cache the TTL cache depending on the local session
         *     ::param _ the token verification depending on the local session
         */
        post: operations["invalidate_sitemap_sitemap_invalidate_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/pass-orders/event/{path}/passes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Passes By Path
         * @description GET route to fetch all event passes via the frontend path slug.
         *
         *     ::param request the Request object used by the rate limiter
         *     ::param response the Response object the rate limiter writes its headers to
         *     ::param path the string containing the frontend path slug
         *     ::param db the Asynchronous Session depending on the local session to acquire the db object
         *
         *     ::return a list of event passes validated by the EventPassesOut schema
         */
        get: operations["passes_by_path_pass_orders_event__path__passes_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/pass-orders/event-form-submission": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Submit Event Form
         * @description POST route to submit the pass form, placing a pass order to pay for.
         *
         *     ::param request the Request object used by the rate limiter
         *     ::param response the Response object the rate limiter writes its headers to
         *     ::param payload the frontend payload validated by the EventSubmissionIn schema
         *     ::param db the Asynchronous Session depending on the local session to acquire the db object
         *
         *     ::return the pass order validated by the EventSubmissionOut schema
         */
        post: operations["submit_event_form_pass_orders_event_form_submission_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/pass-orders/{pass_order_id}/payment-intent": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Pass Order Payment Intent
         * @description POST route to get or create the Stripe PaymentIntent the buyer pays a pass order with.
         *
         *     ::param request the Request object used by the rate limiter
         *     ::param response the Response object the rate limiter writes its headers to
         *     ::param pass_order_id the uuid4 pass order id
         *     ::param db the Asynchronous Session depending on the local session to acquire the db object
         *     ::param stripeClient the Stripe Client depending on the local async session
         *
         *     ::return a payment intent validated by the PaymentIntentOut schema
         */
        post: operations["pass_order_payment_intent_pass_orders__pass_order_id__payment_intent_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/pass-orders/{pass_order_id}/receipt": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Pass Order Receipt
         * @description GET route to fetch a pass order's receipt.
         *
         *     ::param request the Request object used by the rate limiter
         *     ::param response the Response object the rate limiter writes its headers to
         *     ::param pass_order_id the uuid4 pass order id
         *     ::param db the Asynchronous Session depending on the local session to acquire the db object
         *
         *     ::return a receipt validated by the ReceiptOut schema
         */
        get: operations["pass_order_receipt_pass_orders__pass_order_id__receipt_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/webhooks/stripe": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Striperoute
         * @description Sends the stripe payment via a StripeSubmission function which will be imported via webhooks.py
         */
        post: operations["stripeRoute_webhooks_stripe_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/users/register": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Registeruser
         * @description Creates the signed in user's account and one profile per entry in `data`. Each profile set
         *     to upload a picture sends it as profile_picture_<type>.
         */
        post: operations["registerUser_users_register_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/users/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Getme
         * @description Returns the signed in user's default profile and all their profiles, or a 404 if sign up isn't complete.
         */
        get: operations["getMe_users_me_get"];
        put?: never;
        post?: never;
        /**
         * Deleteaccount
         * @description Permanently deletes the signed in user's account: app data, Supabase auth user and stored files.
         */
        delete: operations["deleteAccount_users_me_delete"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/users/check/{username}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Checkusername
         * @description Checks a username against the rules and against other profiles of the same type.
         */
        get: operations["checkUsername_users_check__username__get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/users/profiles/{public_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Getprofile
         * @description Returns a public profile and a list of the account's other profiles to switch to.
         */
        get: operations["getProfile_users_profiles__public_id__get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/users/me/profiles/{profile_type}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Getprofilesettings
         * @description Returns everything the signed in user can edit on one of their profiles.
         */
        get: operations["getProfileSettings_users_me_profiles__profile_type__get"];
        put?: never;
        post?: never;
        /**
         * Deleteprofile
         * @description Deletes one of the signed in user's profiles and returns the updated /me. 404 if they don't
         *     have that type, 409 if it's their only profile. Deleting the default promotes the oldest remaining profile.
         */
        delete: operations["deleteProfile_users_me_profiles__profile_type__delete"];
        options?: never;
        head?: never;
        /**
         * Updateprofile
         * @description Partially updates one of the signed in user's profiles. 404 if they don't have that type.
         */
        patch: operations["updateProfile_users_me_profiles__profile_type__patch"];
        trace?: never;
    };
    "/users/me/profiles": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Addprofile
         * @description Adds a profile of a new type (player, host, venue or org) to the signed in user's account.
         *     409 if they already have one of that type or the username is taken.
         */
        post: operations["addProfile_users_me_profiles_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/users/me/profiles/{profile_type}/username": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Updateusername
         * @description Renames one of the signed in user's profiles, using the same rules as sign up.
         */
        patch: operations["updateUsername_users_me_profiles__profile_type__username_patch"];
        trace?: never;
    };
    "/users/me/profiles/{profile_type}/profile-picture": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Updateprofilepicture
         * @description Replaces one of the signed in user's profile pictures.
         */
        put: operations["updateProfilePicture_users_me_profiles__profile_type__profile_picture_put"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/users/me/default-profile": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Updatedefaultprofile
         * @description Sets which of the signed in user's profiles is their default.
         */
        patch: operations["updateDefaultProfile_users_me_default_profile_patch"];
        trace?: never;
    };
    "/admin/access": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Adminaccess
         * @description 204 for admins, 403 for everyone else. The frontend calls this before showing the dashboard.
         */
        get: operations["adminAccess_admin_access_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/analytics": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Adminanalytics
         * @description Account totals, daily sign-ups, and the games listed on profiles.
         */
        get: operations["adminAnalytics_admin_analytics_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/events": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Adminevents
         * @description Every event listing but Past Events, most recently updated first.
         */
        get: operations["adminEvents_admin_events_get"];
        put?: never;
        /**
         * Adminpostlisting
         * @description Posts a listed LAN, convention, tournament or league, live at once, with no owner and no host
         *     profile, except that a league under a League Parent with an owner gets both from it. It can already be underway, but not over. Upload its images afterwards, with
         *     PUT /events/{event_id}/images/{image}. A 422 lists every problem in `errors`, each with the field
         *     it's on, and posts nothing; one on `allowDuplicate` names an event with the same name, game and
         *     type. 503 if the address search is down. Audit logged.
         */
        post: operations["adminPostListing_admin_events_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/events/search": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Adminfindlistings
         * @description Up to 50 listed events with this in their name: tournaments, LANs, conventions and leagues, Past
         *     and Cancelled ones included. The latest to start come first.
         */
        get: operations["adminFindListings_admin_events_search_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/events/{event_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Adminlistingtoedit
         * @description A listed event as it is now, in the fields PATCH /events/{event_id} takes, with how many passes
         *     people have paid for. At any stage, cancelled included. 409 for a hosted event.
         */
        get: operations["adminListingToEdit_admin_events__event_id__get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/addresses/search": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Adminsearchaddresses
         * @description POST /addresses/search for posting a listing: up to 5 matches in the United States and Canada,
         *     where `state` is the province's two letters.
         */
        post: operations["adminSearchAddresses_admin_addresses_search_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/accounts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Adminaccounts
         * @description Every account, including unfinished sign-ups, with roles, games and linked platforms.
         */
        get: operations["adminAccounts_admin_accounts_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/passes/events": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Staffpassevents
         * @description Every listed LAN that has at least one pass tier and isn't a Past Event.
         */
        get: operations["staffPassEvents_admin_passes_events_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/passes/events/{event_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Staffpassevent
         * @description One listed LAN's pass page, its pass orders filtered by status (a chargeback is "refunded").
         *     404 for an unknown event or one with no pass tiers.
         */
        get: operations["staffPassEvent_admin_passes_events__event_id__get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/passes/bracket-formats": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Stafflistedbracketformats
         * @description The formats a listed LAN bracket can use, in display order: the hosts' list plus the
         *     listed-only formats.
         */
        get: operations["staffListedBracketFormats_admin_passes_bracket_formats_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/passes/events/{event_id}/bracket": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Staffcreatelistedbracket
         * @description Creates the bracket for a listed LAN's main event: hosted by the LAN's host, if it has one,
         *     free and with registration closed. The LAN starts when its bracket does. 409 if the LAN already has
         *     one, 422 if it would start after the LAN ends.
         */
        post: operations["staffCreateListedBracket_admin_passes_events__event_id__bracket_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/passes/events/{event_id}/bracket/entrants": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Stafflistedbracketentrants
         * @description The entrants of a listed LAN's bracket. While it's a draft, they're first reconciled with the
         *     LAN's paid competitor pass orders (a write, hence the writable session). 404 if the LAN has
         *     no bracket.
         */
        get: operations["staffListedBracketEntrants_admin_passes_events__event_id__bracket_entrants_get"];
        put?: never;
        /**
         * Staffaddlistedbracketentrant
         * @description Adds a team by hand to a listed LAN's draft bracket. Returns the entrant list. 409 if the
         *     name is taken (ignoring case) or the bracket is published.
         */
        post: operations["staffAddListedBracketEntrant_admin_passes_events__event_id__bracket_entrants_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/passes/events/{event_id}/bracket/entrants/{entrant_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /**
         * Staffremovelistedbracketentrant
         * @description Removes a hand-added entrant while the bracket is a draft (pass order entrants are excluded
         *     instead). Returns the entrant list.
         */
        delete: operations["staffRemoveListedBracketEntrant_admin_passes_events__event_id__bracket_entrants__entrant_id__delete"];
        options?: never;
        head?: never;
        /**
         * Staffchangelistedbracketentrant
         * @description Edits an entrant's name or gamertags (never its pass order), or excludes or includes a pass
         *     order entrant, while the bracket is a draft. Returns the entrant list.
         */
        patch: operations["staffChangeListedBracketEntrant_admin_passes_events__event_id__bracket_entrants__entrant_id__patch"];
        trace?: never;
    };
    "/admin/events/{event_id}/bracket": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /**
         * Adminresetbracket
         * @description Support: throws a published bracket away so the host can reseed it, until any match has a
         *     result. Of a hosted event, hosts can only reset a draft. Audit logged.
         */
        delete: operations["adminResetBracket_admin_events__event_id__bracket_delete"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/events/{event_id}/bracket/playoff": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Stafflistedbracketplayoffpreview
         * @description The proposed playoff seeding of a listed LAN's Groups + Double Elimination bracket (by its
         *     public id), from its final group standings, with every tie the rules can't break. Read-only.
         *     404 unless it's a listed LAN's bracket; 409 if it has no group stage, isn't published or a
         *     group match has no result.
         */
        get: operations["staffListedBracketPlayoffPreview_admin_events__event_id__bracket_playoff_get"];
        put?: never;
        /**
         * Staffbuildlistedbracketplayoff
         * @description Builds a listed LAN's Groups + Double Elimination playoff bracket (by its public id) from the
         *     seeding staff confirmed: the preview's, with tied entrants in the order staff settled them.
         *     Returns the event. 404 unless it's a listed LAN's bracket; 409 if it has no group stage, isn't
         *     published, a group match has no result or the playoff bracket is already built; 422 if the
         *     seeds differ from the proposal anywhere but among tied entrants.
         */
        post: operations["staffBuildListedBracketPlayoff_admin_events__event_id__bracket_playoff_post"];
        /**
         * Staffresetlistedbracketplayoff
         * @description Resets a listed LAN's Groups + Double Elimination playoff bracket (by its public id): deletes
         *     its playoff seeding and matches, so group results can change and it can be built again.
         *     Returns the event. 404 unless it's a listed LAN's bracket; 409 if it has no group stage, isn't
         *     published, the playoff bracket isn't built or a playoff match has a result.
         */
        delete: operations["staffResetListedBracketPlayoff_admin_events__event_id__bracket_playoff_delete"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/events/{event_id}/bracket/playoff/check": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Staffchecklistedbracketplayoff
         * @description The winners round 1 group rematches a playoff seeding staff are settling leads to, without
         *     building it (the preview warns; building with rematches is allowed). Same refusals as building:
         *     404 unless it's a listed LAN's bracket; 409 if it has no group stage, isn't published, a group
         *     match has no result or the playoff bracket is already built; 422 if the seeds differ from the
         *     proposal anywhere but among tied entrants.
         */
        post: operations["staffCheckListedBracketPlayoff_admin_events__event_id__bracket_playoff_check_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/events/{event_id}/cancel": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Admincancelevent
         * @description Cancels a listed or hosted event (by its id, or its bracket's public id) with everything in it,
         *     and refunds every entry fee and the guaranteed prize. Final. Only Money Staff can cancel one that
         *     held money. Audit logged.
         */
        post: operations["adminCancelEvent_admin_events__event_id__cancel_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/wallets/summary": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Adminwalletsummary
         * @description Every account's Deposited Funds, Earnings and Pending Withdrawal, with totals over every wallet.
         */
        get: operations["adminWalletSummary_admin_wallets_summary_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/wallets": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Adminwallet
         * @description One account's wallet (by email) and its last 20 deposits.
         */
        get: operations["adminWallet_admin_wallets_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/wallets/adjustments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Adminadjustwallet
         * @description A manual credit or debit of a wallet's Deposited Funds (e.g. a wired guaranteed prize), with
         *     a reason and a reference. Audit logged and emailed to MONEY_ALERT_EMAIL.
         */
        post: operations["adminAdjustWallet_admin_wallets_adjustments_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/deposits/{deposit_id}/refund": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Adminrefunddeposit
         * @description Refunds a deposit (amount + fee) to its card, if that much is still in Deposited Funds.
         */
        post: operations["adminRefundDeposit_admin_deposits__deposit_id__refund_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/withdrawals": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Adminwithdrawals
         * @description Withdrawals with this status, oldest first, with each wallet's current Earnings and frozen state.
         */
        get: operations["adminWithdrawals_admin_withdrawals_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/withdrawals/{withdrawal_id}/complete": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Admincompletewithdrawal
         * @description The money was sent by hand: it leaves the wallet for good. Refused while the wallet is frozen. Audit logged.
         */
        post: operations["adminCompleteWithdrawal_admin_withdrawals__withdrawal_id__complete_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/withdrawals/{withdrawal_id}/return": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Adminreturnwithdrawal
         * @description Not sent: the money goes back to the user's Earnings, with a reason they see. Audit logged.
         */
        post: operations["adminReturnWithdrawal_admin_withdrawals__withdrawal_id__return_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/league-parents": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Create League Parent
         * @description Creates a League Parent, live at once. uSync makes its URL from its name. It isn't verified
         *     unless the form says so. A 422 lists every problem in `errors`, each with the field it's on.
         *     Audit logged.
         */
        post: operations["create_league_parent_admin_league_parents_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/league-parents/{parent_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get League Parent
         * @description A League Parent's current values, to edit. GET /admin/events lists them with their ids.
         */
        get: operations["get_league_parent_admin_league_parents__parent_id__get"];
        put?: never;
        post?: never;
        /**
         * Delete League Parent
         * @description Deletes a League Parent for good. 409 while it has divisions, past and cancelled ones included.
         *     Audit logged.
         */
        delete: operations["delete_league_parent_admin_league_parents__parent_id__delete"];
        options?: never;
        head?: never;
        /**
         * Edit League Parent
         * @description Changes the fields sent and keeps the rest. Its divisions follow a new name. The URL never
         *     changes, nor does the game while it has divisions. A null clears the SEO text. A 422 is as when
         *     creating one. Audit logged with the old and new values.
         */
        patch: operations["edit_league_parent_admin_league_parents__parent_id__patch"];
        trace?: never;
    };
    "/admin/league-parents/{parent_id}/images/{image}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Upload League Parent Image
         * @description Uploads or replaces a League Parent's Banner or Header Image, as on an event. Its header shows
         *     even if it isn't verified. Returns both of its own images. Audit logged.
         */
        put: operations["upload_league_parent_image_admin_league_parents__parent_id__images__image__put"];
        post?: never;
        /**
         * Remove League Parent Image
         * @description Removes the image, so uSync's default shows instead. Returns both of its own images. Audit
         *     logged.
         */
        delete: operations["remove_league_parent_image_admin_league_parents__parent_id__images__image__delete"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/host/event-claims/events/{event_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Claimtarget
         * @description The event a claim page is for: its name and type, and whether this account can still claim it.
         */
        get: operations["claimTarget_host_event_claims_events__event_id__get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/host/event-claims": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Createeventclaim
         * @description Files a claim that the signed in host runs an existing event, with a picture as proof.
         *     uSync staff review it on the Claims tab, and contact@usync.gg is emailed about it. The claimant comes from
         *     the token, never the form.
         */
        post: operations["createEventClaim_host_event_claims_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/event-claims": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Claimstoreview
         * @description The Event Claims waiting for a review, a page of listings at a time, the one waiting longest first,
         *     each with every claim waiting on it. With `list=reviewed`, the reviewed ones, latest first, one claim
         *     to a listing. `listing`, an event id, leaves only the claims on that one.
         */
        get: operations["claimsToReview_admin_event_claims_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/event-claims/{claim_id}/proof": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Claimproof
         * @description A link to the claim's proof picture, which works for 10 minutes. 404 once it's deleted.
         */
        get: operations["claimProof_admin_event_claims__claim_id__proof_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/event-claims/{claim_id}/approve": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Approveclaim
         * @description Makes the claimant the listing's owner, with their host profile as its host, and rejects the other
         *     claims waiting on it. Every host is told in the app and by email. 409 with the claim's
         *     `cantApproveReason` if it can't be approved, 403 if this staff member can't. Audit logged.
         *
         *     A League Parent's claim also gives the divisions in `divisions.included`. 409 unless `divisions` has
         *     exactly those that have no owner now, as the claim's own `divisions` gave them.
         */
        post: operations["approveClaim_admin_event_claims__claim_id__approve_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/event-claims/{claim_id}/reject": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Rejectclaim
         * @description Rejects one waiting claim, and tells its host why in the app and by email. They can file a new one.
         *     409 if it's been reviewed already, 403 if this staff member can't. Audit logged.
         */
        post: operations["rejectClaim_admin_event_claims__claim_id__reject_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/event-claims/{claim_id}/undo": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Claimtoundo
         * @description What undoing an approved claim would take back, with the images and address each listing has now.
         *     For one that's undone already, the divisions that were left with the host. Refused as undoing it
         *     would be.
         */
        get: operations["claimToUndo_admin_event_claims__claim_id__undo_get"];
        put?: never;
        /**
         * Undoclaim
         * @description Undoes an approval: the listing has no owner or host again, its bracket's event admins and pending
         *     invites are removed, and the host is told why in the app and by email. Its bracket, images, address
         *     and text stay as they are. 409 with the claim's `cantUndoReason` if it can't be undone, 403 if this
         *     staff member can't. Audit logged.
         *
         *     The divisions in `divisions.included` are taken back too. 409 unless `divisions` has exactly those
         *     GET gives now. Those left out can be taken back later, by undoing the claim again: that changes
         *     nothing about its own listing, and 422 if none is included.
         */
        post: operations["undoClaim_admin_event_claims__claim_id__undo_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/event-drafts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Listeventdrafts */
        get: operations["listEventDrafts_event_drafts_get"];
        put?: never;
        /** Starteventdraft */
        post: operations["startEventDraft_event_drafts_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/event-drafts/{draft_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Geteventdraft */
        get: operations["getEventDraft_event_drafts__draft_id__get"];
        put?: never;
        post?: never;
        /** Deleteeventdraft */
        delete: operations["deleteEventDraft_event_drafts__draft_id__delete"];
        options?: never;
        head?: never;
        /**
         * Saveeventdraft
         * @description Saves the fields sent and keeps the rest. A null clears its field, and a list replaces the
         *     whole one saved. Each field is only checked on its own until the draft is published.
         */
        patch: operations["saveEventDraft_event_drafts__draft_id__patch"];
        trace?: never;
    };
    "/event-drafts/{draft_id}/address": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Pickeventdraftaddress
         * @description Saves a LAN's or convention's address with the match the host picked for it. The match is
         *     looked up again, so its coordinates and timezone never come from the client. A 422 means it
         *     isn't found any more, a 503 that the search is down, and a 409 that the draft's address, city,
         *     state or timezone was changed meanwhile: all leave the draft as it was. Saving a different
         *     `address` on the draft afterwards clears the match.
         */
        put: operations["pickEventDraftAddress_event_drafts__draft_id__address_put"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/event-drafts/{draft_id}/images/{image}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Uploadeventdraftimage
         * @description Uploads or replaces the draft's Banner or Header Image: a JPEG, PNG or WebP of up to 5 MB. A
         *     Banner Image is cropped to a centred square. Returns both of the draft's images.
         */
        put: operations["uploadEventDraftImage_event_drafts__draft_id__images__image__put"];
        post?: never;
        /**
         * Removeeventdraftimage
         * @description Removes the image, so uSync's default shows instead. Returns both of the draft's images.
         */
        delete: operations["removeEventDraftImage_event_drafts__draft_id__images__image__delete"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/event-drafts/{draft_id}/problems": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Geteventdraftproblems
         * @description Everything that would stop the draft from being published, found by the checks publishing runs.
         *     Both lists are empty when nothing would. It changes nothing. A name refused by moderation, and
         *     a wallet that's frozen or short of the guarantee, only show up when publishing.
         */
        get: operations["getEventDraftProblems_event_drafts__draft_id__problems_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/event-drafts/{draft_id}/publish": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Publisheventdraft
         * @description Publishes the draft as an event with the same id, and deletes the draft. A 422 lists every
         *     problem with the draft in `errors`, each with the field it's on, and leaves the draft as it was.
         */
        post: operations["publishEventDraft_event_drafts__draft_id__publish_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/addresses/search": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Searchaddresses
         * @description Up to 5 United States matches for an address. No matches means nothing was found, and a 503
         *     means the search is down. For a find button, not search-as-you-type.
         */
        post: operations["searchAddresses_addresses_search_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/teams/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Getmyteams
         * @description Every team the signed in account owns or plays on.
         */
        get: operations["getMyTeams_teams_me_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/teams/invites/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Getmyinvites
         * @description Pending invites to the signed in user's player profile, with the team each is for.
         */
        get: operations["getMyInvites_teams_invites_me_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/teams/invites/{invite_id}/accept": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Acceptinvite */
        post: operations["acceptInvite_teams_invites__invite_id__accept_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/teams/invites/{invite_id}/decline": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Declineinvite */
        post: operations["declineInvite_teams_invites__invite_id__decline_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/teams/players/search": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Searchplayers
         * @description Player profiles matching `q`, for the invite picker.
         */
        get: operations["searchPlayers_teams_players_search_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/teams": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Createteam
         * @description Creates a team. `data` is TeamCreate as JSON; `picture` is the optional team image.
         */
        post: operations["createTeam_teams_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/teams/{team_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Getteam
         * @description A team's public page. Signed in, it also says your place on it (and, for its owner, the pending invites).
         */
        get: operations["getTeam_teams__team_id__get"];
        put?: never;
        post?: never;
        /** Deleteteam */
        delete: operations["deleteTeam_teams__team_id__delete"];
        options?: never;
        head?: never;
        /** Updateteam */
        patch: operations["updateTeam_teams__team_id__patch"];
        trace?: never;
    };
    "/teams/{team_id}/picture": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Updateteampicture */
        put: operations["updateTeamPicture_teams__team_id__picture_put"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/teams/{team_id}/leave": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Leaveteam */
        post: operations["leaveTeam_teams__team_id__leave_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/teams/{team_id}/invites": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Inviteplayer */
        post: operations["invitePlayer_teams__team_id__invites_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/teams/{team_id}/invites/{invite_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Cancelinvite */
        delete: operations["cancelInvite_teams__team_id__invites__invite_id__delete"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/teams/{team_id}/members/{player_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Removemember */
        delete: operations["removeMember_teams__team_id__members__player_id__delete"];
        options?: never;
        head?: never;
        /** Setmemberrole */
        patch: operations["setMemberRole_teams__team_id__members__player_id__patch"];
        trace?: never;
    };
    "/brackets/meta": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Getmeta */
        get: operations["getMeta_brackets_meta_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/hosting": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Gethostingevents */
        get: operations["getHostingEvents_brackets_hosting_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/entered": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Getenteredevents */
        get: operations["getEnteredEvents_brackets_entered_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/admin-invites": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Getadmininvites */
        get: operations["getAdminInvites_brackets_admin_invites_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/admin-invites/{invite_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Respondadmininvite */
        post: operations["respondAdminInvite_brackets_admin_invites__invite_id__post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/profile/{public_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Getprofileevents */
        get: operations["getProfileEvents_brackets_profile__public_id__get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/discover": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Getdiscoverevents */
        get: operations["getDiscoverEvents_brackets_discover_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/lan-formats": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Getlanbracketformats
         * @description The formats a listed LAN's owner can create its bracket with, in display order.
         */
        get: operations["getLanBracketFormats_brackets_lan_formats_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/{event_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Getevent */
        get: operations["getEvent_brackets__event_id__get"];
        put?: never;
        post?: never;
        /**
         * Deleteevent
         * @description DELETE /events/{id} by a hosted event's public id. For a listed LAN's bracket, it deletes only
         *     the bracket, for the LAN's owner and staff allowed to manage money.
         */
        delete: operations["deleteEvent_brackets__event_id__delete"];
        options?: never;
        head?: never;
        /** Updateevent */
        patch: operations["updateEvent_brackets__event_id__patch"];
        trace?: never;
    };
    "/brackets": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Createevent */
        post: operations["createEvent_brackets_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/{event_id}/cancel": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Cancelevent
         * @description POST /events/{id}/cancel by a bracket's public id, returning the event. For a listed LAN's
         *     bracket, it cancels the whole LAN.
         */
        post: operations["cancelEvent_brackets__event_id__cancel_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/{event_id}/delays": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Delayevent */
        post: operations["delayEvent_brackets__event_id__delays_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/{event_id}/admins": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Inviteadmin */
        post: operations["inviteAdmin_brackets__event_id__admins_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/{event_id}/admins/{admin_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Removeadmin */
        delete: operations["removeAdmin_brackets__event_id__admins__admin_id__delete"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/{event_id}/entrants/{entrant_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Removeentrant */
        delete: operations["removeEntrant_brackets__event_id__entrants__entrant_id__delete"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/{event_id}/registration": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Register */
        post: operations["register_brackets__event_id__registration_post"];
        /** Unregister */
        delete: operations["unregister_brackets__event_id__registration_delete"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/{event_id}/auto-pay-requests": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Requestautopay */
        post: operations["requestAutoPay_brackets__event_id__auto_pay_requests_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/{event_id}/registration/players": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Setplayers */
        put: operations["setPlayers_brackets__event_id__registration_players_put"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/{event_id}/bracket": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Savedraft */
        put: operations["saveDraft_brackets__event_id__bracket_put"];
        post?: never;
        /** Resetbracket */
        delete: operations["resetBracket_brackets__event_id__bracket_delete"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/{event_id}/bracket/publish": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Publishbracket */
        post: operations["publishBracket_brackets__event_id__bracket_publish_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/{event_id}/bracket/published": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /**
         * Resetpublishedbracket
         * @description Throws a published bracket away so it can be reseeded, until any match has a result or a report
         *     (409). For whoever runs a listed LAN, and uSync staff; a hosted event's is staff's only. Apart from
         *     DELETE /brackets/{event_id}/bracket, so a page that still shows a draft can't reset a live one.
         */
        delete: operations["resetPublishedBracket_brackets__event_id__bracket_published_delete"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/{event_id}/lan-entrants": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Getlanentrants
         * @description The entrants of a listed LAN's bracket, with nothing about who bought their passes. While it's a
         *     draft, they're first reconciled with the LAN's paid team passes.
         */
        get: operations["getLanEntrants_brackets__event_id__lan_entrants_get"];
        put?: never;
        /**
         * Addlanentrant
         * @description Adds a team by hand. Returns the entrant list. 409 if the name is taken (ignoring case) or the
         *     bracket is published.
         */
        post: operations["addLanEntrant_brackets__event_id__lan_entrants_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/{event_id}/lan-entrants/{entrant_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /**
         * Removelanentrant
         * @description Removes a team added by hand while the bracket is a draft; one with a pass is left out instead.
         *     Returns the entrant list.
         */
        delete: operations["removeLanEntrant_brackets__event_id__lan_entrants__entrant_id__delete"];
        options?: never;
        head?: never;
        /**
         * Changelanentrant
         * @description Edits an entrant's name or gamertags, or leaves one with a pass out of the bracket or puts it
         *     back, while the bracket is a draft. Returns the entrant list.
         */
        patch: operations["changeLanEntrant_brackets__event_id__lan_entrants__entrant_id__patch"];
        trace?: never;
    };
    "/brackets/{event_id}/bracket/playoff": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Getplayoffpreview
         * @description The proposed playoff seeding of a Groups + Double Elimination bracket, from its final group
         *     standings, with every tie the rules can't break. 409 if it has no group stage, isn't published
         *     or a group match has no result.
         */
        get: operations["getPlayoffPreview_brackets__event_id__bracket_playoff_get"];
        put?: never;
        /**
         * Buildplayoff
         * @description Builds the playoff bracket from the preview's seeding, with tied entrants in the order they were
         *     settled. 409 if it's already built, 422 if anything but tied entrants moved.
         */
        post: operations["buildPlayoff_brackets__event_id__bracket_playoff_post"];
        /**
         * Resetplayoff
         * @description Deletes the playoff seeding and matches, so group results can change and it can be built again.
         *     409 if it isn't built or a playoff match has a result.
         */
        delete: operations["resetPlayoff_brackets__event_id__bracket_playoff_delete"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/{event_id}/bracket/playoff/check": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Checkplayoff
         * @description The winners round 1 group rematches a playoff seeding leads to, without building it. Same
         *     refusals as building.
         */
        post: operations["checkPlayoff_brackets__event_id__bracket_playoff_check_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/{event_id}/matches/{match_id}/reports": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Reportscore */
        post: operations["reportScore_brackets__event_id__matches__match_id__reports_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/{event_id}/matches/{match_id}/no-show": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Reportnoshow */
        post: operations["reportNoShow_brackets__event_id__matches__match_id__no_show_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/{event_id}/matches/{match_id}/dispute": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Disputeresult */
        post: operations["disputeResult_brackets__event_id__matches__match_id__dispute_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/{event_id}/matches/{match_id}/ruling": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Ruleonmatch */
        post: operations["ruleOnMatch_brackets__event_id__matches__match_id__ruling_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/{event_id}/decisions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Getdecisions */
        get: operations["getDecisions_brackets__event_id__decisions_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/{event_id}/decisions/{decision_id}/revert": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Revertdecision */
        post: operations["revertDecision_brackets__event_id__decisions__decision_id__revert_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/{event_id}/matches/{match_id}/chat/join": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Joinmatchchat */
        post: operations["joinMatchChat_brackets__event_id__matches__match_id__chat_join_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/{event_id}/matches/{match_id}/call-admin": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Calladmin */
        post: operations["callAdmin_brackets__event_id__matches__match_id__call_admin_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/{event_id}/issues": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Getqueue */
        get: operations["getQueue_brackets__event_id__issues_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/{event_id}/issues/{issue_id}/claim": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Claimissue */
        post: operations["claimIssue_brackets__event_id__issues__issue_id__claim_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/brackets/{event_id}/issues/{issue_id}/dismiss": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Dismississue */
        post: operations["dismissIssue_brackets__event_id__issues__issue_id__dismiss_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/notifications": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Getnotifications */
        get: operations["getNotifications_notifications_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/notifications/read": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Readnotifications */
        post: operations["readNotifications_notifications_read_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/wallet": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Mywallet */
        get: operations["myWallet_wallet_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/wallet/history": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Wallethistory */
        get: operations["walletHistory_wallet_history_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/wallet/deposits": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Startdeposit
         * @description Starts a deposit: returns the PaymentIntent's client secret for the Payment Element. The
         *     wallet is credited by Stripe's webhook, not by this call.
         */
        post: operations["startDeposit_wallet_deposits_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/wallet/auto-pay": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Setautopay
         * @description Turns Auto-Pay on for 7, 30 or 90 days (team captains can then take this account's entry
         *     fees when they sign the team up), or off with 0.
         */
        put: operations["setAutoPay_wallet_auto_pay_put"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/wallet/withdrawals": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Requestwithdrawal
         * @description Asks to withdraw an amount of Earnings (at least $1), or all of them: the money moves to
         *     Pending Withdrawal until uSync staff send it or return it. One pending withdrawal at a time.
         */
        post: operations["requestWithdrawal_wallet_withdrawals_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/chats": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Getmychats */
        get: operations["getMyChats_chats_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/chats/{chat_id}/messages": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Getmessages */
        get: operations["getMessages_chats__chat_id__messages_get"];
        put?: never;
        /** Sendmessage */
        post: operations["sendMessage_chats__chat_id__messages_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/chats/{chat_id}/read": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Markread */
        post: operations["markRead_chats__chat_id__read_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        /**
         * AddressMatchOut
         * @description `reference` is what to send back when this match is picked. It has no other meaning.
         */
        AddressMatchOut: {
            /** Reference */
            reference: string;
            /** Address */
            address: string;
            /** City */
            city: string;
            /** State */
            state: string;
            /**
             * Exact
             * @description Whether it's a building or venue. If not, its pin is shown as approximate.
             */
            exact: boolean;
            /**
             * Timezone
             * @description The one the event gets if this match is picked
             */
            timezone: string;
        };
        /** AddressMatchesOut */
        AddressMatchesOut: {
            /** Matches */
            matches: components["schemas"]["AddressMatchOut"][];
        };
        /**
         * AddressPickIn
         * @description The match a host picked for an address. Anything else is refused, coordinates and timezone
         *     included: those only come from the lookup.
         */
        AddressPickIn: {
            /**
             * Address
             * @description What the host typed and searched for
             */
            address: string;
            /**
             * Reference
             * @description The picked match's `reference`, from POST /addresses/search
             */
            reference: string;
        };
        /** AddressSearchIn */
        AddressSearchIn: {
            /** Address */
            address: string;
        };
        /** AdminAccount */
        AdminAccount: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /** Username */
            username: string | null;
            /** Public Id */
            public_id: string | null;
            /** Email */
            email: string | null;
            /**
             * Created At
             * Format: date-time
             */
            created_at: string;
            /** Is Player */
            is_player: boolean;
            /** Is Host */
            is_host: boolean;
            /** Is Venue */
            is_venue: boolean;
            /** Profile Complete */
            profile_complete: boolean;
            /** Games */
            games: string[];
            /** Linked */
            linked: {
                [key: string]: string;
            };
        };
        /** AdminAccountsOut */
        AdminAccountsOut: {
            /**
             * Generated At
             * Format: date-time
             */
            generated_at: string;
            /** Accounts */
            accounts: components["schemas"]["AdminAccount"][];
        };
        /** AdminAnalyticsOut */
        AdminAnalyticsOut: {
            /**
             * Generated At
             * Format: date-time
             */
            generated_at: string;
            totals: components["schemas"]["RoleTotals"];
            /** Signups */
            signups: components["schemas"]["SignupDay"][];
            games: components["schemas"]["GameInterest"];
        };
        /** AdminDeletedWallets */
        AdminDeletedWallets: {
            /** Depositedcents */
            depositedCents: number;
            /** Earningscents */
            earningsCents: number;
            /** Pendingwithdrawalcents */
            pendingWithdrawalCents: number;
            /** Walletcount */
            walletCount: number;
        };
        /** AdminDeposit */
        AdminDeposit: {
            /** Id */
            id: string;
            /** Amountcents */
            amountCents: number;
            /** Feecents */
            feeCents: number;
            /** Status */
            status: string;
            /** Createdat */
            createdAt: string;
            /** Paymentintent */
            paymentIntent: string;
        };
        /** AdminEvent */
        AdminEvent: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /** Name */
            name: string;
            /** Event Type */
            event_type: string;
            /** Game */
            game: string;
            /** Path */
            path: string | null;
            /** Status */
            status: string;
            /** Verified */
            verified: boolean;
            /** Host Owned */
            host_owned: boolean;
            /**
             * Updated At
             * Format: date-time
             */
            updated_at: string;
            /** Updated By */
            updated_by?: string | null;
        };
        /** AdminEventsOut */
        AdminEventsOut: {
            /**
             * Generated At
             * Format: date-time
             */
            generated_at: string;
            /** Events */
            events: components["schemas"]["AdminEvent"][];
        };
        /** AdminInvite */
        AdminInvite: {
            /** Profile */
            profile: string;
        };
        /** AdminInviteOut */
        AdminInviteOut: {
            /** Id */
            id: string;
            /** Eventid */
            eventId: string;
            /** Eventname */
            eventName: string;
            /** Game */
            game: string;
            /** Startsat */
            startsAt: string | null;
            host: components["schemas"]["ProfileRef"];
        };
        /** AdminOut */
        AdminOut: {
            /** Id */
            id: string;
            /** Status */
            status: string;
            /** Username */
            username: string;
            /** Public Id */
            public_id: string;
            /** Profile Picture */
            profile_picture: string | null;
        };
        /** AdminResponse */
        AdminResponse: {
            /** Accept */
            accept: boolean;
        };
        /** AdminWalletMoney */
        AdminWalletMoney: {
            /** Depositedcents */
            depositedCents: number;
            /** Earningscents */
            earningsCents: number;
            /** Pendingwithdrawalcents */
            pendingWithdrawalCents: number;
        };
        /** AdminWalletOut */
        AdminWalletOut: {
            /** Depositedcents */
            depositedCents: number;
            /** Earningscents */
            earningsCents: number;
            /** Totalcents */
            totalCents: number;
            /**
             * Pendingwithdrawalcents
             * @default 0
             */
            pendingWithdrawalCents: number;
            /** Frozen */
            frozen: boolean;
            /** Frozenat */
            frozenAt: string | null;
            /** Autopayuntil */
            autoPayUntil: string | null;
            /** Accountid */
            accountId: string;
            /** Email */
            email: string;
            /** Deposits */
            deposits: components["schemas"]["AdminDeposit"][];
        };
        /** AdminWalletRow */
        AdminWalletRow: {
            /** Accountid */
            accountId: string;
            /** Username */
            username: string | null;
            /** Publicid */
            publicId: string | null;
            /** Email */
            email: string | null;
            /** Depositedcents */
            depositedCents: number;
            /** Earningscents */
            earningsCents: number;
            /** Pendingwithdrawalcents */
            pendingWithdrawalCents: number;
            /** Frozen */
            frozen: boolean;
        };
        /** AdminWalletSummaryOut */
        AdminWalletSummaryOut: {
            /** Generatedat */
            generatedAt: string;
            /** Items */
            items: components["schemas"]["AdminWalletRow"][];
            totals: components["schemas"]["AdminWalletMoney"];
            deletedAccounts: components["schemas"]["AdminDeletedWallets"];
        };
        /** AdminWithdrawalOut */
        AdminWithdrawalOut: {
            /** Id */
            id: string;
            /** Accountid */
            accountId: string | null;
            /** Email */
            email: string | null;
            /** Usernames */
            usernames: string[];
            /** Amountcents */
            amountCents: number;
            /** Status */
            status: string;
            /** Requestedat */
            requestedAt: string;
            /** Decidedat */
            decidedAt: string | null;
            /** Returnreason */
            returnReason: string | null;
            /** Externalreference */
            externalReference: string | null;
            /** Walletfrozen */
            walletFrozen: boolean;
            /** Earningscents */
            earningsCents: number;
        };
        /** AdminWithdrawalsOut */
        AdminWithdrawalsOut: {
            /** Items */
            items: components["schemas"]["AdminWithdrawalOut"][];
        };
        /** AutoPayIn */
        AutoPayIn: {
            /** Days */
            days: number;
        };
        /** AutoPayRequest */
        AutoPayRequest: {
            /** Teamid */
            teamId: string;
            /** Players */
            players: string[];
        };
        /** Body_addProfile_users_me_profiles_post */
        Body_addProfile_users_me_profiles_post: {
            /** Data */
            data: string;
            /** Profile Picture */
            profile_picture?: string | null;
        };
        /** Body_createEventClaim_host_event_claims_post */
        Body_createEventClaim_host_event_claims_post: {
            /** Event Id */
            event_id: string;
            /** Role */
            role: string;
            /** Description */
            description: string;
            /** Contact Method */
            contact_method: string;
            /** Contact */
            contact: string;
            /** Proof */
            proof: string;
        };
        /** Body_createTeam_teams_post */
        Body_createTeam_teams_post: {
            /** Data */
            data: string;
            /** Picture */
            picture?: string | null;
        };
        /** Body_registerUser_users_register_post */
        Body_registerUser_users_register_post: {
            /** Data */
            data: string;
            /** Profile Picture Player */
            profile_picture_player?: string | null;
            /** Profile Picture Host */
            profile_picture_host?: string | null;
            /** Profile Picture Venue */
            profile_picture_venue?: string | null;
            /** Profile Picture Org */
            profile_picture_org?: string | null;
        };
        /** Body_updateProfilePicture_users_me_profiles__profile_type__profile_picture_put */
        Body_updateProfilePicture_users_me_profiles__profile_type__profile_picture_put: {
            /** Profile Picture */
            profile_picture: string;
        };
        /** Body_updateTeamPicture_teams__team_id__picture_put */
        Body_updateTeamPicture_teams__team_id__picture_put: {
            /** Picture */
            picture: string;
        };
        /** Body_uploadEventDraftImage_event_drafts__draft_id__images__image__put */
        Body_uploadEventDraftImage_event_drafts__draft_id__images__image__put: {
            /** File */
            file: string;
        };
        /** Body_upload_event_image_events__event_id__images__image__put */
        Body_upload_event_image_events__event_id__images__image__put: {
            /** File */
            file: string;
        };
        /** Body_upload_league_parent_image_admin_league_parents__parent_id__images__image__put */
        Body_upload_league_parent_image_admin_league_parents__parent_id__images__image__put: {
            /** File */
            file: string;
        };
        /** BracketOut */
        BracketOut: {
            /**
             * Status
             * @enum {string}
             */
            status: "draft" | "published" | "complete";
            /** Format */
            format: string;
            /** Seeds */
            seeds: string[];
            built: components["schemas"]["BracketView"];
            /** Matches */
            matches: {
                [key: string]: components["schemas"]["MatchView"];
            };
            playoff: components["schemas"]["PlayoffStateOut"] | null;
        };
        /** BracketProgress */
        BracketProgress: {
            /** Done */
            done: number;
            /** Total */
            total: number;
        };
        /**
         * BracketViewOf
         * @description A built bracket as the API sends it, with every match's stored details filled in.
         */
        BracketView: {
            /** Rounds */
            rounds: (components["schemas"]["UndecidedMatchView"] | components["schemas"]["UnplayedMatchView"] | components["schemas"]["CompleteMatchView"])[][];
            /** Groups */
            groups?: components["schemas"]["GroupView"][];
            /** Losersrounds */
            losersRounds?: (components["schemas"]["UndecidedMatchView"] | components["schemas"]["UnplayedMatchView"] | components["schemas"]["CompleteMatchView"])[][];
            /** Grandfinal */
            grandFinal?: (components["schemas"]["UndecidedMatchView"] | components["schemas"]["UnplayedMatchView"] | components["schemas"]["CompleteMatchView"])[];
            /** Champion */
            champion?: string | null;
            /** Standings */
            standings?: components["schemas"]["StandingsRow"][];
            /** Placements */
            placements: (string | null)[] | null;
            progress: components["schemas"]["BracketProgress"];
        };
        /** CancelledEvent */
        CancelledEvent: {
            /** Id */
            id: string;
            /** Cancelledat */
            cancelledAt: string | null;
        };
        /** ChatMessageIn */
        ChatMessageIn: {
            /** Body */
            body: string;
        };
        /** ChatMessageOut */
        ChatMessageOut: {
            /** Id */
            id: number;
            /** Senderprofileid */
            senderProfileId: string | null;
            /** Sendername */
            senderName: string | null;
            /** Senderrole */
            senderRole: string;
            /** Body */
            body: string;
            /** Createdat */
            createdAt: string | null;
        };
        /** ChatOut */
        ChatOut: {
            /** Id */
            id: string;
            /** Kind */
            kind: string;
            /** Role */
            role: string;
            /** Title */
            title: string;
            /** Subtitle */
            subtitle: string | null;
            /** Eventpublicid */
            eventPublicId: string | null;
            /** Matchcode */
            matchCode: string | null;
            /** Hasunread */
            hasUnread: boolean;
            /** Lastmessageat */
            lastMessageAt: string | null;
            /** Closesat */
            closesAt: string | null;
            /** Openedat */
            openedAt: string;
        };
        /** ChatReadIn */
        ChatReadIn: {
            /** Lastmessageid */
            lastMessageId: number;
        };
        /** ClaimApprovalIn */
        ClaimApprovalIn: {
            /**
             * Staffnote
             * @description Only uSync staff ever see it
             */
            staffNote?: string | null;
            /** @description Needed for a League Parent that has divisions without an owner */
            divisions?: components["schemas"]["PickedDivisionsIn"] | null;
        };
        /** ClaimOut */
        ClaimOut: {
            /** Matchid */
            matchId: string | null;
        };
        /** ClaimRefusalOut */
        ClaimRefusalOut: {
            /**
             * Status
             * @description Revoked: it was approved, and uSync staff undid that
             * @enum {string}
             */
            status: "rejected" | "revoked";
            /**
             * Reason
             * @description What uSync staff told the host. Null for one reviewed before they had to say
             */
            reason: string | null;
        };
        /** ClaimRejectionIn */
        ClaimRejectionIn: {
            /**
             * Reasonforhost
             * @description The host is sent it, and sees it on the claim page
             */
            reasonForHost: string;
        };
        /**
         * ClaimTargetOut
         * @description GET /host/event-claims/events/{event_id}: what the claim page needs to show before the form.
         *     `owned` means another account already owns it; `pending_claim` means this account already has a
         *     claim under review. `cancelled` means the event was called off. Any of them means the form
         *     shouldn't be shown.
         */
        ClaimTargetOut: {
            /**
             * Event Id
             * Format: uuid
             */
            event_id: string;
            /** Name */
            name: string;
            /**
             * Event Type
             * @description `kind`, but "lan" for a convention and "league" for a League Parent, as it was before there was a `kind`
             */
            event_type: string;
            /**
             * Kind
             * @enum {string}
             */
            kind: "league" | "lan" | "tournament" | "convention" | "league_parent" | "wager" | "head-to-head";
            /** Owned */
            owned: boolean;
            /** Pending Claim */
            pending_claim: boolean;
            /** Cancelled */
            cancelled: boolean;
            /** @description Why this account's last claim on it was turned down. Null if that one is waiting or approved, or there is none */
            last_refusal: components["schemas"]["ClaimRefusalOut"] | null;
        };
        /** ClaimToUndoOut */
        ClaimToUndoOut: {
            listing: components["schemas"]["ClaimedListingOut"];
            images: components["schemas"]["OwnImagesOut"];
            /**
             * Location
             * @description A LAN's or convention's city and state, or an older one's whole place. Null for anything else
             */
            location: string | null;
            /**
             * Address
             * @description As it was typed. Null for an older LAN without one, and as `location`
             */
            address: string | null;
            /**
             * Lefttoundo
             * @description As the claim's `leftToUndo`. If it's only `divisions`, the listing here isn't taken back, and can be somebody else's by now
             * @enum {string}
             */
            leftToUndo: "approval" | "divisions";
            /**
             * Divisions
             * @description What else the host owns because of the claim on their League Parent, later divisions included, by name. Empty for any other claim
             */
            divisions: components["schemas"]["ListingToTakeBackOut"][];
        };
        /** ClaimUndoIn */
        ClaimUndoIn: {
            /**
             * Reasonforhost
             * @description The host is sent it, and sees it on the claim page
             */
            reasonForHost: string;
            /** @description Needed if the claim has `divisions` to take back */
            divisions?: components["schemas"]["PickedDivisionsIn"] | null;
        };
        /**
         * ClaimedDivisionOut
         * @description A League Division of the League Parent a claim is for.
         */
        ClaimedDivisionOut: {
            listing: components["schemas"]["ClaimedListingOut"];
            /**
             * Hasowner
             * @description It stays its owner's, so it isn't one to pick
             */
            hasOwner: boolean;
            /**
             * Claimedbyothers
             * @description Whether another host has a claim waiting on the division itself. Giving it away rejects that claim
             */
            claimedByOthers: boolean;
            /**
             * Losesbadge
             * @description The claim's `losesBadge`, for this division
             */
            losesBadge: boolean;
            /**
             * Losesheaderimage
             * @description The claim's `losesHeaderImage`, for this division
             */
            losesHeaderImage: boolean;
        };
        /**
         * ClaimedListingOut
         * @description What a claim is for: a listed event, a listed platform or a League Parent.
         */
        ClaimedListingOut: {
            /**
             * Eventid
             * Format: uuid
             */
            eventId: string;
            /** Name */
            name: string;
            /**
             * Kind
             * @enum {string}
             */
            kind: "league" | "lan" | "tournament" | "convention" | "league_parent" | "wager" | "head-to-head";
            /**
             * Path
             * @description Its page's path on the site. Null for an event uSync hosts by now
             */
            path: string | null;
            /** Verified */
            verified: boolean;
        };
        /** ClaimsOnListingOut */
        ClaimsOnListingOut: {
            listing: components["schemas"]["ClaimedListingOut"];
            /**
             * Claims
             * @description Every waiting claim on it, the oldest first, or one reviewed claim
             */
            claims: components["schemas"]["EventClaimToReviewOut"][];
        };
        /** ClaimsToReviewOut */
        ClaimsToReviewOut: {
            /** Listings */
            listings: components["schemas"]["ClaimsOnListingOut"][];
            /**
             * Nextcursor
             * @description Null on the last page
             */
            nextCursor: string | null;
        };
        /**
         * CodTournamentOut
         * @description Validation class for the response payload information related to the /tournaments/{game} endpoint.
         */
        CodTournamentOut: {
            /** Date */
            date: string;
            /** Time */
            time: string;
            /** Entry */
            entry: string;
            /** Region */
            region: string;
            /** Platforms */
            platforms: string;
            /** Requirements */
            requirements: string;
            /** Skill */
            skill: string;
            /** Team Size */
            team_size: string;
            /** Gamemode */
            gamemode: string;
            /** Series */
            series: string;
            /** Url */
            url: string;
            /** Site */
            site: string;
            /** Is 1V1 */
            is_1v1: boolean;
            /** Is 2V2 */
            is_2v2: boolean;
            /** Is 3V3 */
            is_3v3: boolean;
            /** Is 4V4 */
            is_4v4: boolean;
            /** Is Na */
            is_na: boolean;
            /** Is Eu */
            is_eu: boolean;
            /** Is Latam */
            is_latam: boolean;
            /** Is Usa */
            is_usa: boolean;
            /** Is Apac */
            is_apac: boolean;
            /** Is Worldwide */
            is_worldwide: boolean;
            /** Is Pc */
            is_pc: boolean;
            /** Is Console */
            is_console: boolean;
            /** Is All Platforms */
            is_all_platforms: boolean;
            /** Is Novice */
            is_novice: boolean;
            /** Is Amateur */
            is_amateur: boolean;
            /** Is Expert */
            is_expert: boolean;
            /** Is Agent */
            is_agent: boolean;
            /** Is Master */
            is_master: boolean;
            /** Is Challenger */
            is_challenger: boolean;
            /** Is All Skill */
            is_all_skill: boolean;
            /** Is Free */
            is_free: boolean;
            /** Is Paid */
            is_paid: boolean;
            /** Is Eco */
            is_eco: boolean;
            /** Is Elite */
            is_elite: boolean;
        };
        /** CompleteMatchView */
        CompleteMatchView: {
            /** Id */
            id: string;
            /** Round */
            round: number;
            /** Slot */
            slot: number;
            /**
             * Bracket
             * @enum {string}
             */
            bracket?: "losers" | "grand";
            /** Group */
            group?: number;
            /** A */
            a: string;
            /** B */
            b: string;
            /**
             * Status
             * @constant
             */
            status: "complete";
            /** Scorea */
            scoreA: number;
            /** Scoreb */
            scoreB: number;
            /** Forfeit */
            forfeit: boolean;
            /** Winner */
            winner: string;
            /** Loser */
            loser: string;
            /** Matchid */
            matchId: string | null;
            /** Bestof */
            bestOf: number | null;
            /** Readyat */
            readyAt: string | null;
            /** Completedat */
            completedAt: string | null;
            /** Locked */
            locked: boolean;
            /** Ruled */
            ruled: boolean;
        };
        /**
         * ConversionForm
         * @description What a host fills in to convert a listed event to hosted. Unset fields are missing, as when
         *     publishing. A key it doesn't know is refused, so a client can't think it changed something the
         *     event keeps, such as its name.
         */
        ConversionForm: {
            /** Gametitle */
            gameTitle?: string | null;
            /** Gamemode */
            gameMode?: string | null;
            /** Platform */
            platform?: string | null;
            /** Teamsize */
            teamSize?: string | null;
            /** Bestof */
            bestOf?: number | null;
            /** Hostprofile */
            hostProfile?: string | null;
            /** Entryfeecents */
            entryFeeCents?: number | null;
            /** Prizefunding */
            prizeFunding?: ("guaranteed" | "entry_funded") | null;
            /** Guaranteecents */
            guaranteeCents?: number | null;
            /** Hostcutbps */
            hostCutBps?: number | null;
            /** Payoutstructure */
            payoutStructure?: number[] | null;
            /** Admins */
            admins?: string[] | null;
            /** Format */
            format?: string | null;
            /** Ruleset */
            ruleset?: string | null;
            /** Finalbestof */
            finalBestOf?: number | null;
            /** Maxentrants */
            maxEntrants?: number | null;
            /** Minentrants */
            minEntrants?: number | null;
            /** Restrictions */
            restrictions?: string[] | null;
            /** Entryfee */
            entryFee?: string | null;
            /** Prize */
            prize?: string | null;
            /** Noshowminutes */
            noShowMinutes?: number | null;
            signupForm?: components["schemas"]["SignupForm"] | null;
        };
        /**
         * ConversionStartOut
         * @description What the listing already says, named as in ConversionForm. Null where it doesn't say. A listed
         *     event's facts can be outside a hosted event's limits, which converting checks.
         */
        ConversionStartOut: {
            /** Hostprofile */
            hostProfile: string | null;
            /** Entryfeecents */
            entryFeeCents: number | null;
            /** Teamsize */
            teamSize: string | null;
            /** Gametitle */
            gameTitle: string | null;
            /** Gamemode */
            gameMode: string | null;
            /** Bestof */
            bestOf: number | null;
            /** Platform */
            platform: string | null;
            /** Prizecents */
            prizeCents: number | null;
            /** Prizebasis */
            prizeBasis: ("guaranteed" | "entrant_based") | null;
        };
        /** ConvertedEventOut */
        ConvertedEventOut: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Hosting
             * @enum {string}
             */
            hosting: "listed" | "hosted";
            /** Path */
            path: string;
            /** Bracketpublicid */
            bracketPublicId: string;
        };
        /** CreatedLanBracketOut */
        CreatedLanBracketOut: {
            /**
             * Public Id
             * @description Run at /host/events/{public_id}, public at /brackets/{public_id}.
             */
            public_id: string;
        };
        /** DecisionResultView */
        DecisionResultView: {
            /**
             * Status
             * @enum {string}
             */
            status: "ready" | "complete";
            /** Scorea */
            scoreA: number | null;
            /** Scoreb */
            scoreB: number | null;
            /** Winner */
            winner: string | null;
        };
        /** DecisionView */
        DecisionView: {
            /** Id */
            id: string;
            /** Matchid */
            matchId: string;
            /**
             * Action
             * @enum {string}
             */
            action: "award" | "forfeit" | "clear" | "uphold" | "revert";
            /** By */
            by: string | null;
            /** At */
            at: string;
            before: components["schemas"]["DecisionResultView"];
            after: components["schemas"]["DecisionResultView"];
            /** Reverted */
            reverted: boolean;
            /** Canrevert */
            canRevert: boolean;
        };
        /**
         * DefaultProfileUpdate
         * @description Validation class for payload information for the PATCH /me/default-profile endpoint.
         */
        DefaultProfileUpdate: {
            /**
             * Type
             * @enum {string}
             */
            type: "player" | "host" | "venue" | "org";
        };
        /** DepositIn */
        DepositIn: {
            /** Amountcents */
            amountCents: number;
            /** Idempotencykey */
            idempotencyKey: string;
        };
        /** DepositRefundIn */
        DepositRefundIn: {
            /**
             * Reason
             * @default
             */
            reason: string;
        };
        /** DepositStartOut */
        DepositStartOut: {
            /** Depositid */
            depositId: string;
            /** Clientsecret */
            clientSecret: string;
            /** Amountcents */
            amountCents: number;
            /** Feecents */
            feeCents: number;
            /** Totalcents */
            totalCents: number;
            /** Status */
            status: string;
        };
        /** DraftProblemsOut */
        DraftProblemsOut: {
            /**
             * Errors
             * @description What's wrong with the form, as in the 422 publishing answers with. A field can have more than one
             */
            errors: components["schemas"]["FieldErrorOut"][];
            /**
             * Refusals
             * @description Why the account can't publish it whatever the form's other fields say, such as bracket hosting being off or being at the event limit
             */
            refusals: string[];
        };
        /** EntrantOut */
        EntrantOut: {
            /** Id */
            id: string;
            /** Name */
            name: string;
            /** Captain */
            captain: string;
            /** Status */
            status: string;
            /** Registeredat */
            registeredAt: string | null;
            /** Teamid */
            teamId: string | null;
            /** Teamname */
            teamName: string | null;
            /** Players */
            players: components["schemas"]["ProfileRef"][];
            /** Roster */
            roster: string[];
            /** Rostersize */
            rosterSize: number;
            /** Gamertags */
            gamertags: string[];
            /** Paymode */
            payMode: string | null;
            /** Paidplayers */
            paidPlayers: string[];
            /** Email */
            email: string | null;
            /** Answers */
            answers: {
                [key: string]: string;
            } | null;
            /** Pass */
            pass: string | null;
        };
        /**
         * EventAddressOut
         * @description Both null for an event with no address, such as an online one or an older LAN.
         */
        EventAddressOut: {
            /**
             * Address
             * @description As the host typed it
             */
            address: string | null;
            /**
             * Matchedaddress
             * @description The match they picked for it
             */
            matchedAddress: string | null;
        };
        /** EventCancelIn */
        EventCancelIn: {
            /** Reason */
            reason: string;
        };
        /**
         * EventClaimOut
         * @description The created claim. Contact details and the proof path are never echoed back.
         */
        EventClaimOut: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Event Id
             * Format: uuid
             */
            event_id: string;
            /**
             * Status
             * @enum {string}
             */
            status: "pending" | "approved" | "rejected" | "revoked";
            /**
             * Created At
             * Format: date-time
             */
            created_at: string;
        };
        /** EventClaimToReviewOut */
        EventClaimToReviewOut: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Status
             * @enum {string}
             */
            status: "pending" | "approved" | "rejected" | "revoked";
            /** Accountemail */
            accountEmail: string;
            /** @description Null if the claimant has deleted it since */
            hostProfile: components["schemas"]["ProfileSummary"] | null;
            /**
             * Role
             * @description What they say they are. It gives them nothing
             * @enum {string}
             */
            role: "owner" | "organizer" | "staff" | "other";
            /**
             * Contactmethod
             * @enum {string}
             */
            contactMethod: "email" | "discord" | "twitter";
            /** Contact */
            contact: string;
            /** Description */
            description: string;
            /**
             * Hasproof
             * @description False once its picture is deleted
             */
            hasProof: boolean;
            /**
             * Createdat
             * Format: date-time
             */
            createdAt: string;
            /**
             * Reviewedat
             * @description Null while it's waiting, and for one reviewed before the site did that
             */
            reviewedAt: string | null;
            /**
             * Staffnote
             * @description Only uSync staff ever see it
             */
            staffNote: string | null;
            /**
             * Reasonforhost
             * @description Why it was rejected, or its approval undone
             */
            reasonForHost: string | null;
            /**
             * Cantapprovereason
             * @description Why the staff member asking can't approve it now. Null if they can, and once it's reviewed
             */
            cantApproveReason: string | null;
            /**
             * Cantrejectreason
             * @description As cantApproveReason, for rejecting it
             */
            cantRejectReason: string | null;
            /**
             * Cantundoreason
             * @description Why the staff member asking can't undo its approval, or the rest of it, now. Null if they can, if it was never approved, and once it's undone with nothing left
             */
            cantUndoReason: string | null;
            /**
             * Lefttoundo
             * @description What the host still owns because of it: what it's for, with any divisions that came with it, or only `divisions` that an earlier undo left with them. Null if nothing
             */
            leftToUndo: ("approval" | "divisions") | null;
            /**
             * Losesbadge
             * @description Whether approving it takes the listing's Verified badge away
             */
            losesBadge: boolean;
            /**
             * Losesheaderimage
             * @description Whether approving it hides the listing's own Header Image, as only a verified event shows one
             */
            losesHeaderImage: boolean;
            /**
             * Divisions
             * @description A waiting claim's League Parent's divisions that aren't cancelled, by name. Empty for any other claim
             */
            divisions: components["schemas"]["ClaimedDivisionOut"][];
        };
        /** EventCreate */
        EventCreate: {
            /** Entryfeecents */
            entryFeeCents?: number | null;
            /** Prizefunding */
            prizeFunding?: ("guaranteed" | "entry_funded") | null;
            /** Guaranteecents */
            guaranteeCents?: number | null;
            /** Hostcutbps */
            hostCutBps?: number | null;
            /** Payoutstructure */
            payoutStructure?: number[] | null;
            /** Hostprofile */
            hostProfile: string;
            /** Name */
            name: string;
            /** Eventtype */
            eventType: string;
            /**
             * Game
             * @description A game key from /brackets/meta
             */
            game: string;
            /**
             * Gametitle
             * @description A title key, for games that have titles
             */
            gameTitle?: string | null;
            /**
             * Gamemode
             * @description A mode key, for games that have modes
             */
            gameMode?: string | null;
            /**
             * Ruleset
             * @description A ruleset key from /brackets/meta, for games that have rulesets
             */
            ruleset?: string | null;
            /** Format */
            format: string;
            /** Teamsize */
            teamSize: string;
            /** Bestof */
            bestOf: number;
            /** Finalbestof */
            finalBestOf?: number | null;
            /** Maxentrants */
            maxEntrants?: number | null;
            /** Minentrants */
            minEntrants?: number | null;
            /**
             * Platform
             * @default pc_allowed
             */
            platform: string;
            /** Restrictions */
            restrictions?: string[];
            /** Admins */
            admins?: string[];
            /**
             * Startsat
             * Format: date-time
             */
            startsAt: string;
            /**
             * Venue
             * @default
             */
            venue: string;
            /**
             * Entryfee
             * @default Free
             */
            entryFee: string;
            /**
             * Prize
             * @default
             */
            prize: string;
            /**
             * Description
             * @default
             */
            description: string;
            /**
             * Rules
             * @default
             */
            rules: string;
            /**
             * Registrationopen
             * @default true
             */
            registrationOpen: boolean;
            /** Noshowminutes */
            noShowMinutes?: number | null;
            payments?: components["schemas"]["PaymentsData"];
            signupForm?: components["schemas"]["SignupForm"];
        };
        /** EventDelay */
        EventDelay: {
            /**
             * Startsat
             * Format: date-time
             */
            startsAt: string;
            /**
             * Reason
             * @default
             */
            reason: string;
        };
        /** EventDelayData */
        EventDelayData: {
            /** From */
            from: string;
            /** To */
            to: string;
            /** Reason */
            reason: string;
            /** At */
            at: string;
        };
        /**
         * EventDraftForm
         * @description What a host saves. A key it doesn't know is refused, so a typo doesn't lose their work.
         */
        EventDraftForm: {
            /** Gametitle */
            gameTitle?: string | null;
            /** Gamemode */
            gameMode?: string | null;
            /** Platform */
            platform?: string | null;
            /** Teamsize */
            teamSize?: string | null;
            /** Bestof */
            bestOf?: number | null;
            /** Name */
            name?: string | null;
            /** Description */
            description?: string | null;
            /** Game */
            game?: string | null;
            /** Startsat */
            startsAt?: string | null;
            /** Eventtype */
            eventType?: ("league" | "lan" | "tournament" | "convention") | null;
            /** Hostprofile */
            hostProfile?: string | null;
            /** Hosting */
            hosting?: ("listed" | "hosted") | null;
            /** Entryfeecents */
            entryFeeCents?: number | null;
            /** Prizefunding */
            prizeFunding?: ("guaranteed" | "entry_funded") | null;
            /** Guaranteecents */
            guaranteeCents?: number | null;
            /** Hostcutbps */
            hostCutBps?: number | null;
            /** Payoutstructure */
            payoutStructure?: number[] | null;
            /** Admins */
            admins?: string[] | null;
            /** Format */
            format?: string | null;
            /** Ruleset */
            ruleset?: string | null;
            /** Finalbestof */
            finalBestOf?: number | null;
            /** Maxentrants */
            maxEntrants?: number | null;
            /** Minentrants */
            minEntrants?: number | null;
            /** Restrictions */
            restrictions?: string[] | null;
            /** Entryfee */
            entryFee?: string | null;
            /** Prize */
            prize?: string | null;
            /** Noshowminutes */
            noShowMinutes?: number | null;
            signupForm?: components["schemas"]["SignupForm"] | null;
            /** Address */
            address?: string | null;
            /** City */
            city?: string | null;
            /** State */
            state?: string | null;
            /** Timezone */
            timezone?: string | null;
            payments?: components["schemas"]["PaymentsData"] | null;
            /** Externalurl */
            externalUrl?: string | null;
            /** Prizecents */
            prizeCents?: number | null;
            /** Prizebasis */
            prizeBasis?: ("guaranteed" | "entrant_based") | null;
            /** Regions */
            regions?: ("ALL" | "NA" | "USA" | "EU" | "UK" | "APAC" | "OCE" | "SA" | "ME")[] | null;
            /** Skills */
            skills?: ("Novice" | "Amateur" | "Expert" | "Agent" | "Master" | "Challenger")[] | null;
            /**
             * Enddate
             * @description Needed for a LAN or convention. A tournament without one is over once it starts, and one with it needs its `timezone` too
             */
            endDate?: string | null;
        };
        /** EventDraftOut */
        EventDraftOut: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            form: components["schemas"]["SavedDraftFields"];
            /**
             * Createdat
             * Format: date-time
             */
            createdAt: string;
            /**
             * Updatedat
             * Format: date-time
             */
            updatedAt: string;
        };
        /** EventMoney */
        EventMoney: {
            /** Entryfeecents */
            entryFeeCents: number | null;
            /** Prizefunding */
            prizeFunding: string | null;
            /** Guaranteecents */
            guaranteeCents: number | null;
            /** Guaranteefunded */
            guaranteeFunded: boolean;
            /** Hostcutbps */
            hostCutBps: number | null;
            /** Payoutstructure */
            payoutStructure: number[] | null;
            /** Platformfeebps */
            platformFeeBps: number;
            /** Poolcents */
            poolCents: number;
            /** Cancelledat */
            cancelledAt: string | null;
            /** Cancelreason */
            cancelReason: string | null;
            /** Payoutdueat */
            payoutDueAt: string | null;
            /** Paidoutat */
            paidOutAt: string | null;
        };
        /** EventOut */
        EventOut: {
            /** Lat */
            lat: number | null;
            /** Long */
            long: number | null;
            /** Pinisapproximate */
            pinIsApproximate: boolean;
            /** Bannerimg */
            bannerImg: string;
            /** Headerimg */
            headerImg: string;
            /** Headerimgisdefault */
            headerImgIsDefault: boolean;
            /** Id */
            id: string;
            /** Name */
            name: string;
            /** Verified */
            verified: boolean;
            /** Eventtype */
            eventType: string;
            /** Game */
            game: string;
            /** Gamekey */
            gameKey: string;
            /** Gametitle */
            gameTitle: string;
            /** Gametitlekey */
            gameTitleKey: string | null;
            /** Gamemode */
            gameMode: string | null;
            /** Gamemodekey */
            gameModeKey: string | null;
            /** Format */
            format: string;
            /** Formatlabel */
            formatLabel: string;
            /** Formatminentrants */
            formatMinEntrants: number;
            /** Teamsize */
            teamSize: string;
            /** Bestof */
            bestOf: number;
            /** Finalbestof */
            finalBestOf: number | null;
            /** Groupcount */
            groupCount: number | null;
            /** Groupbestof */
            groupBestOf: number | null;
            /** Maxentrants */
            maxEntrants: number | null;
            /** Minentrants */
            minEntrants: number | null;
            /** Platform */
            platform: string;
            /** Restrictions */
            restrictions: string[];
            /** Startsat */
            startsAt: string;
            /** Timezone */
            timezone: string | null;
            /** Locationtype */
            locationType: string;
            /** Venue */
            venue: string;
            /** Entryfee */
            entryFee: string;
            /** Prize */
            prize: string;
            /** Description */
            description: string;
            /** Rules */
            rules: string;
            ruleset: components["schemas"]["RulesetView"] | null;
            /** Registrationopen */
            registrationOpen: boolean;
            /** Noshowminutes */
            noShowMinutes: number | null;
            /** Payments */
            payments: components["schemas"]["PaymentsData"] | components["schemas"]["PublicPaymentsView"];
            signupForm: components["schemas"]["SignupFormData"];
            /** Delays */
            delays: components["schemas"]["EventDelayData"][];
            /** Createdat */
            createdAt: string | null;
            /** Stage */
            stage: string;
            /** Hostprofile */
            hostProfile: string | null;
            host: components["schemas"]["ProfileRef"] | null;
            money: components["schemas"]["EventMoney"];
            /** Standings */
            standings: components["schemas"]["StandingView"][];
            /** Entrants */
            entrants: components["schemas"]["EntrantOut"][];
            /** Canmanage */
            canManage: boolean;
            /** Canchangehostsmoney */
            canChangeHostsMoney: boolean;
            /** Candelete */
            canDelete: boolean;
            /** Iseventowner */
            isEventOwner: boolean;
            /** Admins */
            admins: components["schemas"]["AdminOut"][];
            ownImages: components["schemas"]["OwnImagesOut"] | null;
            /** Openissues */
            openIssues: number;
            /** Viewerentrantid */
            viewerEntrantId: string | null;
            /** Viewercanact */
            viewerCanAct: boolean;
            /** Vieweractsfor */
            viewerActsFor: string[];
            bracket: components["schemas"]["BracketOut"] | null;
            /**
             * Listedlan
             * @default false
             */
            listedLan: boolean;
            /** Eventpagepath */
            eventPagePath: string | null;
            /** Seotitle */
            seoTitle: string;
            /** Seodescription */
            seoDescription: string;
        };
        /** EventPage */
        EventPage: {
            /** Events */
            events: components["schemas"]["EventSummary"][];
            /** Nextcursor */
            nextCursor: string | null;
        };
        /**
         * EventPassesOut
         * @description Validation class for EventPasses being sent to the frontend.
         */
        EventPassesOut: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /** Tier Name */
            tier_name: string;
            /** Price Cents */
            price_cents: number;
            /** Is Active */
            is_active: boolean;
            /** Capacity */
            capacity: number | null;
            /** Sold Count */
            sold_count: number;
            /** Pool Id */
            pool_id?: string | null;
            /** Pool Capacity */
            pool_capacity?: number | null;
            /** Pool Sold Count */
            pool_sold_count?: number | null;
            /** Requires Team */
            requires_team: boolean;
            /** Form Fields */
            form_fields: components["schemas"]["PassField"][];
            /** Player Fields */
            player_fields: components["schemas"]["PassField"][];
            /** Team Size */
            team_size: number;
        };
        /**
         * EventSubmissionIn
         * @description Validation class for the EventSubmission payload from the frontend.
         */
        EventSubmissionIn: {
            /**
             * Pass Tier Id
             * Format: uuid
             */
            pass_tier_id: string;
            /** Team Name */
            team_name: string | null;
            /** Contact Username */
            contact_username: string | null;
            /** Contact Email */
            contact_email: string;
            /** Player Info */
            player_info: {
                [key: string]: string | {
                    [key: string]: string | boolean;
                };
            }[];
            /** Custom Fields */
            custom_fields: {
                [key: string]: string | boolean | null;
            };
            /** Org Twitter */
            org_twitter: string | null;
        };
        /**
         * EventSubmissionOut
         * @description Validation class for the pass order a submitted pass form made, sent to the frontend.
         */
        EventSubmissionOut: {
            /**
             * Pass Order Id
             * Format: uuid
             */
            pass_order_id: string;
            /**
             * Status
             * @default pending
             */
            status: string;
            /** Total Snapshot Cents */
            total_snapshot_cents: number;
        };
        /** EventSummary */
        EventSummary: {
            /** Bannerimg */
            bannerImg: string;
            /** Headerimg */
            headerImg: string;
            /** Headerimgisdefault */
            headerImgIsDefault: boolean;
            /** Id */
            id: string;
            /** Name */
            name: string;
            /** Verified */
            verified: boolean;
            /** Eventtype */
            eventType: string;
            /** Game */
            game: string;
            /** Gametitle */
            gameTitle: string;
            /** Format */
            format: string;
            /** Formatlabel */
            formatLabel: string;
            /** Teamsize */
            teamSize: string;
            /** Startsat */
            startsAt: string;
            /** Stage */
            stage: string;
            /** Hostprofile */
            hostProfile: string | null;
            /** Maxentrants */
            maxEntrants: number | null;
            /** Entryfeecents */
            entryFeeCents: number | null;
            /** Prizefunding */
            prizeFunding: string | null;
            /** Guaranteecents */
            guaranteeCents: number | null;
            /** Signedup */
            signedUp: number;
            /** Needsplayers */
            needsPlayers: number;
            /** Pending */
            pending: number;
            /** Canmanage */
            canManage: boolean;
            /** Iseventowner */
            isEventOwner: boolean;
            /** Openissues */
            openIssues: number;
            /** Viewerentrantid */
            viewerEntrantId: string | null;
            /** Viewerentrantname */
            viewerEntrantName: string | null;
            viewerMatch: components["schemas"]["ViewerMatchView"] | null;
            /** Winner */
            winner: string | null;
            /** Viewerplace */
            viewerPlace: number | null;
            /** Viewerprizecents */
            viewerPrizeCents: number | null;
        };
        /** EventUpdate */
        EventUpdate: {
            /** Entryfeecents */
            entryFeeCents?: number | null;
            /** Prizefunding */
            prizeFunding?: ("guaranteed" | "entry_funded") | null;
            /** Guaranteecents */
            guaranteeCents?: number | null;
            /** Hostcutbps */
            hostCutBps?: number | null;
            /** Payoutstructure */
            payoutStructure?: number[] | null;
            /** Name */
            name?: string | null;
            /** Description */
            description?: string | null;
            /** Rules */
            rules?: string | null;
            /** Ruleset */
            ruleset?: string | null;
            /** Prize */
            prize?: string | null;
            /** Venue */
            venue?: string | null;
            /** Bestof */
            bestOf?: number | null;
            /** Finalbestof */
            finalBestOf?: number | null;
            /** Maxentrants */
            maxEntrants?: number | null;
            /** Minentrants */
            minEntrants?: number | null;
            /** Platform */
            platform?: string | null;
            /** Restrictions */
            restrictions?: string[] | null;
            /** Registrationopen */
            registrationOpen?: boolean | null;
            /** Noshowminutes */
            noShowMinutes?: number | null;
        };
        /** FieldErrorOut */
        FieldErrorOut: {
            /**
             * Field
             * @description The form's key, such as `startsAt`. A player who can't be an event admin is on `admins.` and their profile id, such as `admins.k3v9x2m1qa`, one error for each
             */
            field: string;
            /** Message */
            message: string;
        };
        /** FormatMeta */
        FormatMeta: {
            /** Key */
            key: string;
            /** Label */
            label: string;
            /** Description */
            description: string;
            /** Hasfinal */
            hasFinal: boolean;
            /** Minentrants */
            minEntrants: number;
        };
        /** FoundListingOut */
        FoundListingOut: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /** Name */
            name: string;
            /**
             * Eventtype
             * @enum {string}
             */
            eventType: "league" | "lan" | "tournament" | "convention";
            /**
             * Game
             * @description Null for a convention
             */
            game: string | null;
            /** Path */
            path: string;
            /**
             * Stage
             * @enum {string}
             */
            stage: "upcoming" | "underway" | "complete" | "cancelled";
            /**
             * Date
             * @description Null for a league without dates
             */
            date: string | null;
            /**
             * Location
             * @description Null unless it's a LAN or convention
             */
            location: string | null;
            /** Hasowner */
            hasOwner: boolean;
        };
        /** FoundListingsOut */
        FoundListingsOut: {
            /** Events */
            events: components["schemas"]["FoundListingOut"][];
        };
        /** GameInterest */
        GameInterest: {
            /** Players */
            players: {
                [key: string]: number;
            };
            /** Hosts */
            hosts: {
                [key: string]: number;
            };
        };
        /** GameMeta */
        GameMeta: {
            /** Key */
            key: string;
            /** Name */
            name: string;
            /** Titles */
            titles: components["schemas"]["TitleMeta"][];
            /** Modes */
            modes: components["schemas"]["ModeMeta"][];
            /** Rulesets */
            rulesets: components["schemas"]["RulesetMeta"][];
        };
        /** GameRef */
        GameRef: {
            /** Key */
            key: string;
            /** Name */
            name: string;
        };
        /**
         * GroupStandingsRow
         * @description One entrant's line in its group's standings. `diff` is maps won minus maps lost. `place` is
         *     shared by entrants the tiebreakers can't split, and those rows are `tied`.
         */
        GroupStandingsRow: {
            /** Id */
            id: string;
            /** Place */
            place: number;
            /** Played */
            played: number;
            /** Wins */
            wins: number;
            /** Losses */
            losses: number;
            /** Diff */
            diff: number;
            /** Tied */
            tied: boolean;
        };
        /**
         * GroupOf
         * @description One group of a group stage: a round robin between its entrants.
         */
        GroupView: {
            /** Name */
            name: string;
            /** Entrants */
            entrants: string[];
            /** Rounds */
            rounds: (components["schemas"]["UndecidedMatchView"] | components["schemas"]["UnplayedMatchView"] | components["schemas"]["CompleteMatchView"])[][];
            /** Standings */
            standings: components["schemas"]["GroupStandingsRow"][];
        };
        /** HTTPValidationError */
        HTTPValidationError: {
            /** Detail */
            detail?: components["schemas"]["ValidationError"][];
        };
        /** HostPublic */
        HostPublic: {
            /** Organization */
            organization: string;
            /**
             * Hosted Games
             * @default []
             */
            hosted_games: string[];
            /**
             * Event Types
             * @default []
             */
            event_types: string[];
        };
        /** HostSettings */
        HostSettings: {
            /** Organization */
            organization: string;
            /**
             * Hosted Games
             * @default []
             */
            hosted_games: string[];
            /** Other Hosted Games */
            other_hosted_games?: string | null;
            /** Host Country */
            host_country: string;
            /**
             * Event Types
             * @default []
             */
            event_types: string[];
        };
        /**
         * HostedEventCard
         * @description A Hosted Event as the public game pages list it. Public on purpose: nothing host-only
         *     (open issues, admin flags, the viewer's entry) and nothing the event page wouldn't show.
         */
        HostedEventCard: {
            /** Lat */
            lat: number | null;
            /** Long */
            long: number | null;
            /** Pinisapproximate */
            pinIsApproximate: boolean;
            /** Bannerimg */
            bannerImg: string;
            /** Headerimg */
            headerImg: string;
            /** Headerimgisdefault */
            headerImgIsDefault: boolean;
            /** Id */
            id: string;
            /** Name */
            name: string;
            /** Verified */
            verified: boolean;
            /** Eventtype */
            eventType: string;
            /** Hostprofile */
            hostProfile: string | null;
            /** Hostname */
            hostName: string | null;
            /** Game */
            game: string;
            /** Gametitle */
            gameTitle: string;
            /** Gamemode */
            gameMode: string;
            /** Format */
            format: string;
            /** Formatlabel */
            formatLabel: string;
            /** Teamsize */
            teamSize: string;
            /** Startsat */
            startsAt: string;
            /** Platform */
            platform: string;
            /** Locationtype */
            locationType: string;
            /** Venue */
            venue: string;
            /** Entryfeecents */
            entryFeeCents: number | null;
            /** Prizefunding */
            prizeFunding: string | null;
            /** Guaranteecents */
            guaranteeCents: number | null;
            /** Poolcents */
            poolCents: number;
            /** Signedup */
            signedUp: number;
            /** Maxentrants */
            maxEntrants: number | null;
            /** Stage */
            stage: string;
        };
        /** HostedEventPage */
        HostedEventPage: {
            /** Events */
            events: components["schemas"]["HostedEventCard"][];
            /** Nextcursor */
            nextCursor: string | null;
        };
        /** IssueData */
        IssueData: {
            /** Summary */
            summary?: string;
            /** Reports */
            reports?: {
                [key: string]: components["schemas"]["ReportedScore"];
            };
            /** Against */
            against?: string;
        };
        /** IssueOut */
        IssueOut: {
            /** Id */
            id: string;
            /** Type */
            type: string;
            /** Label */
            label: string;
            /** Status */
            status: string;
            /** Matchid */
            matchId: string | null;
            /** Raisedby */
            raisedBy: string | null;
            data: components["schemas"]["IssueData"];
            /** Createdat */
            createdAt: string | null;
            /** Claimedby */
            claimedBy: string | null;
            /** Claimedat */
            claimedAt: string | null;
            /** Closedby */
            closedBy: string | null;
            /** Closedat */
            closedAt: string | null;
        };
        /** LanBracketCreate */
        LanBracketCreate: {
            /**
             * Format
             * @description A format key from /admin/passes/bracket-formats or /brackets/lan-formats
             */
            format: string;
            /** Best Of */
            best_of: number;
            /**
             * Final Best Of
             * @description Elimination formats only; ignored for the others.
             */
            final_best_of?: number | null;
            /**
             * Group Count
             * @description Groups + Double Elimination only, where it's required: how many groups (named A to Z).
             */
            group_count?: number | null;
            /**
             * Group Best Of
             * @description Groups + Double Elimination only, where it's required: the odd best of of group matches. best_of and final_best_of apply to the double elimination bracket.
             */
            group_best_of?: number | null;
            /**
             * Starts At
             * Format: date-time
             */
            starts_at: string;
        };
        /**
         * LanBracketFormatsOut
         * @description Every format a listed LAN's bracket can use, which are more than a hosted event's.
         */
        LanBracketFormatsOut: {
            /** Formats */
            formats: components["schemas"]["FormatMeta"][];
        };
        /**
         * LanBracketOut
         * @description A LAN's published bracket, which its page links to ("View bracket").
         */
        LanBracketOut: {
            /**
             * Public Id
             * @description The bracket's public page is /brackets/{public_id}.
             */
            public_id: string;
            /**
             * Status
             * @enum {string}
             */
            status: "published" | "complete";
        };
        /**
         * LanEntrantAdd
         * @description A team added by hand, for one that paid the LAN outside uSync.
         */
        LanEntrantAdd: {
            /** Name */
            name: string;
            /**
             * Gamertags
             * @description Optional, up to the bracket's team size.
             */
            gamertags?: string[];
        };
        /**
         * LanEntrantChange
         * @description An edit to an entrant. Only the fields sent change; the pass order is never written to.
         */
        LanEntrantChange: {
            /** Name */
            name?: string | null;
            /**
             * Gamertags
             * @description Replaces the gamertags; up to the bracket's team size.
             */
            gamertags?: string[] | null;
            /**
             * Excluded
             * @description Pass order entrants only: true keeps it out of the bracket, without a refund; false puts it back.
             */
            excluded?: boolean | null;
        };
        /** LanEntrantOut */
        LanEntrantOut: {
            /**
             * Id
             * Format: uuid
             * @description The bracket entry's id, as in the event's seeds.
             */
            id: string;
            /**
             * Source
             * @description "pass_order" if it bought a pass, "hand_added" if it was added by hand.
             * @enum {string}
             */
            source: "pass_order" | "hand_added";
            /**
             * Name
             * @description The entrant's current team name.
             */
            name: string;
            /**
             * Purchased Name
             * @description The team name on its pass, as bought. Null if it was added by hand.
             */
            purchased_name: string | null;
            /** Gamertags */
            gamertags: string[];
            /**
             * Excluded
             * @description Left out of the bracket, without a refund.
             */
            excluded: boolean;
        };
        /**
         * LanEntrantsOut
         * @description Brought in line with the LAN's paid passes first, while the bracket is a draft.
         */
        LanEntrantsOut: {
            /**
             * Status
             * @description The bracket's. Entrants only change while it's a "draft", which it is before any seeding is saved too.
             * @enum {string}
             */
            status: "draft" | "published" | "complete";
            /**
             * Team Size
             * @description Players per team, from the LAN's team passes.
             */
            team_size: number;
            /**
             * Entrants
             * @description In registration order: those with a pass by payment time, the others by when they were added.
             */
            entrants: components["schemas"]["LanEntrantOut"][];
            /**
             * Possible Duplicates
             * @description Entrants with a pass (not left out) bought under a name another entrant already has, ignoring case.
             */
            possible_duplicates: components["schemas"]["PossibleDuplicate"][];
        };
        /**
         * LanInformationOut
         * @description A LAN's information page. A hosted one's `url` is its bracket's public page.
         */
        LanInformationOut: {
            host: components["schemas"]["ProfileSummary"] | null;
            /**
             * Has Owner
             * @description Whether an account can manage it. One with none can be claimed if it's listed
             */
            has_owner: boolean;
            /**
             * Hosting
             * @enum {string}
             */
            hosting: "listed" | "hosted";
            /**
             * Bracket Public Id
             * @description A hosted event's bracket, whose public page is /brackets/{bracket_public_id}. Null for a listed event, even one with a bracket.
             */
            bracket_public_id: string | null;
            /** Stage */
            stage: ("upcoming" | "underway" | "complete" | "cancelled") | ("registration" | "seeding" | "live" | "complete" | "paid_out" | "cancelled");
            /** Team Size */
            team_size: string | null;
            /**
             * Staff Fee Details
             * @description What uSync staff wrote of a listed event's cost, shown instead of its entry fee and prize. Empty if they wrote nothing, and for a hosted event.
             */
            staff_fee_details: string[];
            /** Entry Fee Cents */
            entry_fee_cents: number | null;
            /** Prize Cents */
            prize_cents: number | null;
            /** Prize Basis */
            prize_basis: ("guaranteed" | "entrant_based") | null;
            /**
             * Entry Fee Text
             * @description What a hosted event's host says of its fee, such as one paid outside uSync. Null if they say nothing, and for a listed event.
             */
            entry_fee_text: string | null;
            /**
             * Prize Text
             * @description What a hosted event's host says of its prize. Null if they say nothing, and for a listed event.
             */
            prize_text: string | null;
            /** Event Id */
            event_id?: string | null;
            /** Name */
            name: string;
            /** Date */
            date: string;
            /** Location */
            location: string;
            /** Details */
            details: string[];
            /** Fee Details */
            fee_details: string[];
            /** Url */
            url: string;
            /** Header Img */
            header_img: string;
            /** Banner Img */
            banner_img: string;
            /** Header Img Is Default */
            header_img_is_default: boolean;
            /** Verified */
            verified: boolean;
            /** Archived */
            archived: boolean;
            /** Path */
            path: string;
            /** Lat */
            lat: number;
            /** Long */
            long: number;
            /**
             * Pin Is Approximate
             * @description Whether the pin is only near the venue
             */
            pin_is_approximate: boolean;
            /** Game */
            game: string;
            /** Seo Title */
            seo_title: string;
            /** Seo Description */
            seo_description: string;
            /** Usync Pass */
            usync_pass: boolean;
            /**
             * Passes On Sale
             * @description Whether its pass page has any pass to show now, sold out or not. Always false for a hosted LAN, which has no pass page.
             */
            passes_on_sale: boolean;
        };
        /**
         * LansOut
         * @description Validation class for the response payload information related to the /events/lans endpoint.
         */
        LansOut: {
            /** Event Id */
            event_id?: string | null;
            /** Name */
            name: string;
            /** Date */
            date: string;
            /** Location */
            location: string;
            /** Details */
            details: string[];
            /** Fee Details */
            fee_details: string[];
            /** Url */
            url: string;
            /** Header Img */
            header_img: string;
            /** Banner Img */
            banner_img: string;
            /** Header Img Is Default */
            header_img_is_default: boolean;
            /** Verified */
            verified: boolean;
            /** Archived */
            archived: boolean;
            /** Path */
            path: string;
            /** Lat */
            lat: number;
            /** Long */
            long: number;
            /**
             * Pin Is Approximate
             * @description Whether the pin is only near the venue
             */
            pin_is_approximate: boolean;
            /** Game */
            game: string;
            /** Seo Title */
            seo_title: string;
            /** Seo Description */
            seo_description: string;
            /** Usync Pass */
            usync_pass: boolean;
            /**
             * Stage
             * @enum {string}
             */
            stage: "upcoming" | "underway" | "complete" | "cancelled";
        };
        /**
         * LeagueInformationOut
         * @description A listed league's information page.
         */
        LeagueInformationOut: {
            host: components["schemas"]["ProfileSummary"] | null;
            /**
             * Has Owner
             * @description Whether an account can manage it. One with none can be claimed if it's listed
             */
            has_owner: boolean;
            /** Event Id */
            event_id?: string | null;
            /** Name */
            name: string;
            /**
             * Seasonality
             * @description When the league runs, as one text: its old season text, or else its seasons, or else its dates.
             */
            seasonality: string;
            /**
             * Seasons
             * @description The seasons it runs in, in the order of the year.
             */
            seasons: ("spring" | "summer" | "fall" | "winter")[];
            /**
             * Season Text
             * @description Only for a league from before `seasons`, until someone gives it seasons or a start date.
             */
            season_text: string | null;
            /**
             * Start Date
             * @description Null if it has no start, or it's between seasons: the last season's dates aren't shown.
             */
            start_date: string | null;
            /**
             * End Date
             * @description Its last day. Null if unknown, or as start_date is.
             */
            end_date: string | null;
            /**
             * Timezone
             * @description Which timezone its dates are in. Null without any.
             */
            timezone: string | null;
            /** Details */
            details: string[];
            /** Region */
            region: string;
            /** Team Size */
            team_size: string;
            /** Fee Details */
            fee_details: string[];
            /** Url */
            url: string;
            /** Header Img */
            header_img: string;
            /** Banner Img */
            banner_img: string;
            /** Header Img Is Default */
            header_img_is_default: boolean;
            /** Verified */
            verified: boolean;
            /**
             * Stage
             * @enum {string}
             */
            stage: "upcoming" | "underway" | "complete" | "cancelled";
            /** Path */
            path: string;
            /** Group */
            group: string | null;
            /** Is Hs */
            is_hs: boolean;
            /** Is College */
            is_college: boolean;
            /** Seo Title */
            seo_title: string;
            /** Seo Description */
            seo_description: string;
            /** Game */
            game: string;
        };
        /**
         * LeagueParentForm
         * @description What uSync staff fill in for a League Parent. A new one needs a name, game and league type. An
         *     edit keeps what it doesn't send. A key it doesn't know is refused, so nobody thinks they changed
         *     the URL.
         */
        LeagueParentForm: {
            /** Name */
            name?: string | null;
            /** Game */
            game?: string | null;
            /** Leaguetype */
            leagueType?: ("standard" | "high_school" | "collegiate") | null;
            /** Verified */
            verified?: boolean | null;
            /** Seotitle */
            seoTitle?: string | null;
            /** Seodescription */
            seoDescription?: string | null;
        };
        /**
         * LeagueParentInformationOut
         * @description A League Parent's page, with its divisions.
         */
        LeagueParentInformationOut: {
            host: components["schemas"]["ProfileSummary"] | null;
            /**
             * Has Owner
             * @description Whether an account can manage it. One with none can be claimed if it's listed
             */
            has_owner: boolean;
            /** Event Id */
            event_id?: string | null;
            /** Name */
            name: string;
            /** Banner Img */
            banner_img: string;
            /** Header Img */
            header_img: string;
            /** Verified */
            verified: boolean;
            /** Path */
            path: string;
            /** Game */
            game: string;
            /**
             * Leagues
             * @default []
             */
            leagues: components["schemas"]["LeaguesOut"][];
            /** Is Hs */
            is_hs: boolean;
            /** Is College */
            is_college: boolean;
            /** Seo Title */
            seo_title: string | null;
            /** Seo Description */
            seo_description: string | null;
        };
        /** LeagueParentOut */
        LeagueParentOut: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /** Name */
            name: string;
            /** Game */
            game: string;
            /**
             * Leaguetype
             * @enum {string}
             */
            leagueType: "standard" | "high_school" | "collegiate";
            /** Verified */
            verified: boolean;
            /** Path */
            path: string;
            /** Seotitle */
            seoTitle: string | null;
            /** Seodescription */
            seoDescription: string | null;
            /** Bannerimg */
            bannerImg: string;
            /** Headerimg */
            headerImg: string;
        };
        /**
         * LeagueParentsOut
         * @description Validation class for the parent response payload information related to leagues.
         */
        LeagueParentsOut: {
            /** Event Id */
            event_id?: string | null;
            /** Name */
            name: string;
            /** Banner Img */
            banner_img: string;
            /** Header Img */
            header_img: string;
            /** Verified */
            verified: boolean;
            /** Path */
            path: string;
            /** Game */
            game: string;
            /**
             * Leagues
             * @default []
             */
            leagues: components["schemas"]["LeaguesOut"][];
            /** Is Hs */
            is_hs: boolean;
            /** Is College */
            is_college: boolean;
            /** Seo Title */
            seo_title: string | null;
            /** Seo Description */
            seo_description: string | null;
        };
        /**
         * LeaguesOut
         * @description Validation class for the response payload information related to the /events/leagues endpoint.
         */
        LeaguesOut: {
            /** Event Id */
            event_id?: string | null;
            /** Name */
            name: string;
            /**
             * Seasonality
             * @description When the league runs, as one text: its old season text, or else its seasons, or else its dates.
             */
            seasonality: string;
            /**
             * Seasons
             * @description The seasons it runs in, in the order of the year.
             */
            seasons: ("spring" | "summer" | "fall" | "winter")[];
            /**
             * Season Text
             * @description Only for a league from before `seasons`, until someone gives it seasons or a start date.
             */
            season_text: string | null;
            /**
             * Start Date
             * @description Null if it has no start, or it's between seasons: the last season's dates aren't shown.
             */
            start_date: string | null;
            /**
             * End Date
             * @description Its last day. Null if unknown, or as start_date is.
             */
            end_date: string | null;
            /**
             * Timezone
             * @description Which timezone its dates are in. Null without any.
             */
            timezone: string | null;
            /** Details */
            details: string[];
            /** Region */
            region: string;
            /** Team Size */
            team_size: string;
            /** Fee Details */
            fee_details: string[];
            /** Url */
            url: string;
            /** Header Img */
            header_img: string;
            /** Banner Img */
            banner_img: string;
            /** Header Img Is Default */
            header_img_is_default: boolean;
            /** Verified */
            verified: boolean;
            /**
             * Stage
             * @enum {string}
             */
            stage: "upcoming" | "underway" | "complete" | "cancelled";
            /** Path */
            path: string;
            /** Group */
            group: string | null;
            /** Is Hs */
            is_hs: boolean;
            /** Is College */
            is_college: boolean;
            /** Seo Title */
            seo_title: string;
            /** Seo Description */
            seo_description: string;
            /** Game */
            game: string;
        };
        /**
         * ListedTournamentOut
         * @description A listed tournament's card on its game's tournaments page.
         */
        ListedTournamentOut: {
            /**
             * Hosting
             * @enum {string}
             */
            hosting: "listed" | "hosted";
            /**
             * Bracket Public Id
             * @description A hosted event's bracket, whose public page is /brackets/{bracket_public_id}. Null for a listed event, even one with a bracket.
             */
            bracket_public_id: string | null;
            /** Stage */
            stage: ("upcoming" | "underway" | "complete" | "cancelled") | ("registration" | "seeding" | "live" | "complete" | "paid_out" | "cancelled");
            /** Team Size */
            team_size: string | null;
            /**
             * Staff Fee Details
             * @description What uSync staff wrote of a listed event's cost, shown instead of its entry fee and prize. Empty if they wrote nothing, and for a hosted event.
             */
            staff_fee_details: string[];
            /** Entry Fee Cents */
            entry_fee_cents: number | null;
            /** Prize Cents */
            prize_cents: number | null;
            /** Prize Basis */
            prize_basis: ("guaranteed" | "entrant_based") | null;
            /**
             * Entry Fee Text
             * @description What a hosted event's host says of its fee, such as one paid outside uSync. Null if they say nothing, and for a listed event.
             */
            entry_fee_text: string | null;
            /**
             * Prize Text
             * @description What a hosted event's host says of its prize. Null if they say nothing, and for a listed event.
             */
            prize_text: string | null;
            /**
             * Event Id
             * Format: uuid
             */
            event_id: string;
            /** Name */
            name: string;
            /**
             * Starts At
             * Format: date-time
             */
            starts_at: string;
            /** Path */
            path: string;
        };
        /**
         * ListingEditForm
         * @description What to change of a listed event. A field that isn't sent stays as it is, and null empties it.
         *     Its type and URL can't change, so they're refused like any other key it doesn't know.
         */
        ListingEditForm: {
            /** Gametitle */
            gameTitle?: string | null;
            /** Gamemode */
            gameMode?: string | null;
            /** Platform */
            platform?: string | null;
            /**
             * Teamsize
             * @description Such as "4v4". A league's can be more than one size, such as "1v1 - 5v5"
             */
            teamSize?: string | null;
            /** Bestof */
            bestOf?: number | null;
            /** Name */
            name?: string | null;
            /** Description */
            description?: string | null;
            /** Game */
            game?: string | null;
            /** Startsat */
            startsAt?: string | null;
            /** Address */
            address?: string | null;
            /** City */
            city?: string | null;
            /**
             * State
             * @description Two letters, of a state or a Canadian province
             */
            state?: string | null;
            /** Timezone */
            timezone?: string | null;
            /** Externalurl */
            externalUrl?: string | null;
            /** Entryfeecents */
            entryFeeCents?: number | null;
            /** Prizecents */
            prizeCents?: number | null;
            /** Prizebasis */
            prizeBasis?: ("guaranteed" | "entrant_based") | null;
            /** Regions */
            regions?: ("ALL" | "NA" | "USA" | "EU" | "UK" | "APAC" | "OCE" | "SA" | "ME")[] | null;
            /** Skills */
            skills?: ("Novice" | "Amateur" | "Expert" | "Agent" | "Master" | "Challenger")[] | null;
            /**
             * Enddate
             * @description Needed for a LAN or convention. A tournament without one is over once it starts, and one with it needs its `timezone` too
             */
            endDate?: string | null;
            /**
             * Seasons
             * @description A league needs these or a start date, and can have both
             */
            seasons?: ("spring" | "summer" | "fall" | "winter")[] | null;
            /**
             * Startdate
             * @description Only for a league, instead of `startsAt`. Its dates are Eastern unless there's a `timezone`
             */
            startDate?: string | null;
            /**
             * Region
             * @description Where a league's players can be from, as text, such as "North America"
             */
            region?: string | null;
            /** Leaguetype */
            leagueType?: ("standard" | "high_school" | "collegiate") | null;
            /**
             * Leagueparent
             * @description The id of the league parent this is a division of, if it is one
             */
            leagueParent?: string | null;
            /**
             * Reference
             * @description The match picked for `address`, from POST /admin/addresses/search. Without one, the city, state and timezone are entered by hand
             */
            reference?: string | null;
            /**
             * Details
             * @description Shown instead of the description and team size
             */
            details?: string[] | null;
            /**
             * Feedetails
             * @description Shown instead of the entry fee and prize. Needed for a league, or if there's no entry fee
             */
            feeDetails?: string[] | null;
            /**
             * Verified
             * @description Not verified unless it's true
             */
            verified?: boolean | null;
            /**
             * Seotitle
             * @description Built from the event if it's blank
             */
            seoTitle?: string | null;
            /**
             * Seodescription
             * @description Built from the event if it's blank
             */
            seoDescription?: string | null;
        };
        /**
         * ListingToEditOut
         * @description What there is to edit of a listed event, and what to know before changing it.
         */
        ListingToEditOut: {
            /** Name */
            name: string | null;
            /** Description */
            description: string;
            /** Startsat */
            startsAt: string | null;
            /** Enddate */
            endDate: string | null;
            /** Timezone */
            timezone: string | null;
            /**
             * Game
             * @description Its key. Null for a convention
             */
            game: string | null;
            /** Teamsize */
            teamSize: string | null;
            /** Externalurl */
            externalUrl: string | null;
            /** Entryfeecents */
            entryFeeCents: number | null;
            /** Prizecents */
            prizeCents: number | null;
            /** Prizebasis */
            prizeBasis: ("guaranteed" | "entrant_based") | null;
            /** Details */
            details: string[];
            /** Feedetails */
            feeDetails: string[];
            /**
             * Verified
             * @description Its host's, if it has a host
             */
            verified: boolean;
            /** Seotitle */
            seoTitle: string | null;
            /** Seodescription */
            seoDescription: string | null;
            /**
             * Address
             * @description Null for an older LAN too, whose place is only text
             */
            address: string | null;
            /** City */
            city: string | null;
            /** State */
            state: string | null;
            /**
             * Location
             * @description As its page shows it
             */
            location: string | null;
            /**
             * Matchedaddress
             * @description The match picked for `address`. Null if its city was entered by hand
             */
            matchedAddress: string | null;
            /** Gametitle */
            gameTitle: string | null;
            /** Gamemode */
            gameMode: string | null;
            /** Platform */
            platform: string | null;
            /** Bestof */
            bestOf: number | null;
            /** Regions */
            regions: ("ALL" | "NA" | "USA" | "EU" | "UK" | "APAC" | "OCE" | "SA" | "ME")[];
            /** Skills */
            skills: string[];
            /** Seasons */
            seasons: ("spring" | "summer" | "fall" | "winter")[];
            /**
             * Seasontext
             * @description An older league's text for when it runs. Picking seasons or a start date removes it
             */
            seasonText: string | null;
            /**
             * Startdate
             * @description A seasonal league's last season's too, which its page no longer shows
             */
            startDate: string | null;
            /** Region */
            region: string | null;
            /** Leaguetype */
            leagueType: ("standard" | "high_school" | "collegiate") | null;
            /**
             * Leagueparent
             * @description Only uSync staff can change it
             */
            leagueParent: string | null;
            /** Bannerimg */
            bannerImg?: string | null;
            /** Headerimg */
            headerImg?: string | null;
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Eventtype
             * @enum {string}
             */
            eventType: "league" | "lan" | "tournament" | "convention";
            /** Path */
            path: string;
            /**
             * Stage
             * @enum {string}
             */
            stage: "upcoming" | "underway" | "complete" | "cancelled";
            /**
             * Hasowner
             * @description Its owner is told about every staff change
             */
            hasOwner: boolean;
            /**
             * Hashost
             * @description Its host decides whether it's verified
             */
            hasHost: boolean;
            /**
             * Hasstaffbuiltbracket
             * @description Its game and team size can't change then
             */
            hasStaffBuiltBracket: boolean;
            /**
             * Paidpasses
             * @description Passes people have paid for and not had refunded
             */
            paidPasses: number;
        };
        /**
         * ListingToTakeBackOut
         * @description A listing as it is now, for staff to see what to put right once its owner is gone.
         */
        ListingToTakeBackOut: {
            listing: components["schemas"]["ClaimedListingOut"];
            images: components["schemas"]["OwnImagesOut"];
            /**
             * Location
             * @description A LAN's or convention's city and state, or an older one's whole place. Null for anything else
             */
            location: string | null;
            /**
             * Address
             * @description As it was typed. Null for an older LAN without one, and as `location`
             */
            address: string | null;
        };
        /** ManualMoveIn */
        ManualMoveIn: {
            /** Email */
            email: string;
            /** Direction */
            direction: string;
            /** Amountcents */
            amountCents: number;
            /** Reason */
            reason: string;
            /** Reference */
            reference: string;
            /** Idempotencykey */
            idempotencyKey: string;
        };
        /** MatchReportView */
        MatchReportView: {
            /** Scorea */
            scoreA: number;
            /** Scoreb */
            scoreB: number;
            /** At */
            at: string;
        };
        /** MatchScore */
        MatchScore: {
            /** Scorea */
            scoreA: number;
            /** Scoreb */
            scoreB: number;
        };
        /**
         * MatchView
         * @description A match as the viewer sees it, and what they may do there.
         */
        MatchView: {
            /**
             * State
             * @enum {string}
             */
            state: "ready" | "awaiting" | "disputed" | "no_show" | "locked" | "complete";
            /** Reportedby */
            reportedBy: string[];
            /** Issues */
            issues: string[];
            /** Noshowunlocksat */
            noShowUnlocksAt: string | null;
            /** Disputeclosesat */
            disputeClosesAt: string | null;
            /** Canact */
            canAct: boolean;
            /** Canreport */
            canReport: boolean;
            /** Canreportnoshow */
            canReportNoShow: boolean;
            /** Candispute */
            canDispute: boolean;
            /** Chatid */
            chatId?: string | null;
            /** Reports */
            reports?: {
                [key: string]: components["schemas"]["MatchReportView"];
            };
        };
        /**
         * Me
         * @description Validation class for the response payload information for the /me endpoint: the navbar's
         *     default profile and every profile on the account for the view switcher.
         */
        Me: {
            /** Verified */
            verified: boolean;
            default_profile?: components["schemas"]["OwnProfileSummary"] | null;
            /**
             * Profiles
             * @default []
             */
            profiles: components["schemas"]["OwnProfileSummary"][];
        };
        /** MetaOut */
        MetaOut: {
            /** Games */
            games: components["schemas"]["GameMeta"][];
            /** Formats */
            formats: components["schemas"]["FormatMeta"][];
        };
        /** ModeMeta */
        ModeMeta: {
            /** Key */
            key: string;
            /** Name */
            name: string;
        };
        /**
         * MyTeamInviteOut
         * @description A pending invite as the invited player sees it: the team they'd join (with its roster) and
         *     who invited them (the team's owner).
         */
        MyTeamInviteOut: {
            /** Id */
            id: string;
            team: components["schemas"]["TeamOut"];
            invited_by: components["schemas"]["ProfileSummary"];
            /**
             * Created At
             * Format: date-time
             */
            created_at: string;
        };
        /** NotificationData */
        NotificationData: {
            /** Event Id */
            event_id?: string;
            /** Event Name */
            event_name?: string;
            /** Event Path */
            event_path?: string;
            /** Match Id */
            match_id?: string;
            /** Opponent */
            opponent?: string;
            /** Team Id */
            team_id?: string;
            /** Team Name */
            team_name?: string;
            /** Who */
            who?: string;
            /** From */
            from?: string;
            /** Player */
            player?: string;
            /** Have */
            have?: number;
            /** Need */
            need?: number;
            /** Starts At */
            starts_at?: string | null;
            /** Timezone */
            timezone?: string | null;
            /** Location */
            location?: string | null;
            /** Reason */
            reason?: string;
            /** Issue Type */
            issue_type?: string;
            /** Label */
            label?: string;
            /** Summary */
            summary?: string;
            /** Amount Cents */
            amount_cents?: number | null;
            /** Placement */
            placement?: number | null;
            /** Contact To Change */
            contact_to_change?: boolean;
            /** Divisions */
            divisions?: string;
        };
        /** NotificationOut */
        NotificationOut: {
            /** Id */
            id: string;
            /**
             * Type
             * @enum {string}
             */
            type: "team_joined" | "team_signed_up" | "team_pending" | "entry_dropped" | "sign_ups_closed" | "event_delayed" | "event_moved" | "match_ready" | "opponent_reported" | "score_disputed" | "no_show_reported" | "issue_opened" | "admin_joined" | "team_ownership" | "prize_paid" | "host_payout" | "auto_pay_requested" | "entry_fee_paid" | "entry_refunded" | "event_cancelled" | "staff_changed_event" | "event_deleted" | "event_claim_approved" | "event_claim_rejected" | "event_claim_undone" | "wallet_deposit" | "wallet_frozen" | "wallet_adjusted" | "deposit_refunded" | "withdrawal_requested" | "withdrawal_completed" | "withdrawal_returned";
            data: components["schemas"]["NotificationData"];
            /** Read */
            read: boolean;
            /**
             * Created At
             * Format: date-time
             */
            created_at: string;
        };
        /** NotificationsRead */
        NotificationsRead: {
            /** Ids */
            ids?: string[] | null;
        };
        /** OrgPublic */
        OrgPublic: {
            /** Organization */
            organization: string;
            /**
             * Verified
             * @default false
             */
            verified: boolean;
            /**
             * Games
             * @default []
             */
            games: string[];
            /** Website */
            website?: string | null;
            /** Contact Email */
            contact_email?: string | null;
            /**
             * Teams
             * @default []
             */
            teams: components["schemas"]["TeamOut"][];
        };
        /** OrgSettings */
        OrgSettings: {
            /** Organization */
            organization: string;
            /**
             * Verified
             * @default false
             */
            verified: boolean;
            /** Org Country */
            org_country: string;
            /**
             * Games
             * @default []
             */
            games: string[];
            /** Other Games */
            other_games?: string | null;
            /** Website */
            website?: string | null;
            /** Contact Email */
            contact_email?: string | null;
        };
        /**
         * OwnImagesOut
         * @description The images of a draft's or published event's own, each null while uSync's default stands in.
         *     The header is here even if the event isn't verified, so its page still shows the default one.
         */
        OwnImagesOut: {
            /** Bannerimg */
            bannerImg?: string | null;
            /** Headerimg */
            headerImg?: string | null;
        };
        /** OwnListingOut */
        OwnListingOut: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /** Name */
            name: string;
            /**
             * Game
             * @description Its name. Null for a convention
             */
            game: string | null;
            /**
             * Startsat
             * @description Null, with the last day and timezone, if it has no dates to show, such as a league between seasons
             */
            startsAt: string | null;
            /**
             * Enddate
             * @description The last day, in its timezone
             */
            endDate: string | null;
            /**
             * Timezone
             * @description A LAN's or convention's is the venue's. Eastern if the event doesn't say
             */
            timezone: string | null;
            /**
             * Path
             * @description With its leading slash. A league's is under its game's leagues
             */
            path: string;
            /**
             * Eventtype
             * @enum {string}
             */
            eventType: "league" | "lan" | "tournament" | "convention";
            /**
             * Stage
             * @enum {string}
             */
            stage: "upcoming" | "underway" | "complete" | "cancelled";
            /**
             * Paidpasses
             * @description How many are paid and not refunded. uSync staff refund them if it's cancelled
             */
            paidPasses: number;
            /** Canedit */
            canEdit: boolean;
            /**
             * Canconvert
             * @description To a hosted event
             */
            canConvert: boolean;
            /**
             * Cantconvertreason
             * @description Set for a LAN that could convert but for its passes or bracket. Null for any other event that can't
             */
            cantConvertReason: string | null;
            /** Cancancel */
            canCancel: boolean;
            /** Candelete */
            canDelete: boolean;
            /**
             * Bracketid
             * @description A LAN's bracket, which its owner runs at /host/events/{bracket_id}
             */
            bracketId: string | null;
            /**
             * Cancreatebracket
             * @description A LAN with a team pass and no bracket yet, by POST /events/{id}/bracket
             */
            canCreateBracket: boolean;
        };
        /**
         * OwnListingToEditOut
         * @description What an event's owner sees of it before they change it.
         */
        OwnListingToEditOut: {
            /** Name */
            name: string | null;
            /** Description */
            description: string;
            /** Startsat */
            startsAt: string | null;
            /** Enddate */
            endDate: string | null;
            /** Timezone */
            timezone: string | null;
            /**
             * Game
             * @description Its key. Null for a convention
             */
            game: string | null;
            /** Teamsize */
            teamSize: string | null;
            /** Externalurl */
            externalUrl: string | null;
            /** Entryfeecents */
            entryFeeCents: number | null;
            /** Prizecents */
            prizeCents: number | null;
            /** Prizebasis */
            prizeBasis: ("guaranteed" | "entrant_based") | null;
            /** Details */
            details: string[];
            /** Feedetails */
            feeDetails: string[];
            /**
             * Verified
             * @description Its host's, if it has a host
             */
            verified: boolean;
            /** Seotitle */
            seoTitle: string | null;
            /** Seodescription */
            seoDescription: string | null;
            /**
             * Address
             * @description Null for an older LAN too, whose place is only text
             */
            address: string | null;
            /** City */
            city: string | null;
            /** State */
            state: string | null;
            /**
             * Location
             * @description As its page shows it
             */
            location: string | null;
            /**
             * Matchedaddress
             * @description The match picked for `address`. Null if its city was entered by hand
             */
            matchedAddress: string | null;
            /** Gametitle */
            gameTitle: string | null;
            /** Gamemode */
            gameMode: string | null;
            /** Platform */
            platform: string | null;
            /** Bestof */
            bestOf: number | null;
            /** Regions */
            regions: ("ALL" | "NA" | "USA" | "EU" | "UK" | "APAC" | "OCE" | "SA" | "ME")[];
            /** Skills */
            skills: string[];
            /** Seasons */
            seasons: ("spring" | "summer" | "fall" | "winter")[];
            /**
             * Seasontext
             * @description An older league's text for when it runs. Picking seasons or a start date removes it
             */
            seasonText: string | null;
            /**
             * Startdate
             * @description A seasonal league's last season's too, which its page no longer shows
             */
            startDate: string | null;
            /** Region */
            region: string | null;
            /** Leaguetype */
            leagueType: ("standard" | "high_school" | "collegiate") | null;
            /**
             * Leagueparent
             * @description Only uSync staff can change it
             */
            leagueParent: string | null;
            /** Bannerimg */
            bannerImg?: string | null;
            /** Headerimg */
            headerImg?: string | null;
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Eventtype
             * @enum {string}
             */
            eventType: "league" | "lan" | "tournament" | "convention";
            /** Path */
            path: string;
            /**
             * Stage
             * @enum {string}
             */
            stage: "upcoming" | "underway" | "complete" | "cancelled";
            /**
             * Hasowner
             * @description Its owner is told about every staff change
             */
            hasOwner: boolean;
            /**
             * Hashost
             * @description Its host decides whether it's verified
             */
            hasHost: boolean;
            /**
             * Hasstaffbuiltbracket
             * @description Its game and team size can't change then
             */
            hasStaffBuiltBracket: boolean;
            /**
             * Paidpasses
             * @description Passes people have paid for and not had refunded
             */
            paidPasses: number;
            /**
             * Leagueparentname
             * @description Null unless it's a league in one
             */
            leagueParentName: string | null;
            /**
             * Betweenseasons
             * @description Whether a seasonal league's dates are the last season's. The next season needs both a start and a last day
             */
            betweenSeasons: boolean;
            /**
             * Cantmovestartreason
             * @description Null while its owner can move it
             */
            cantMoveStartReason: string | null;
        };
        /** OwnListingsOut */
        OwnListingsOut: {
            /** Events */
            events: components["schemas"]["OwnListingOut"][];
            /**
             * Nextcursor
             * @description Null on the last page
             */
            nextCursor: string | null;
        };
        /**
         * OwnProfileSummary
         * @description A summary of one of the signed in user's own profiles. Bracket hosting is kept out of
         *     ProfileSummary because that one is also shown to everyone else.
         */
        OwnProfileSummary: {
            /**
             * Type
             * @enum {string}
             */
            type: "player" | "host" | "venue" | "org";
            /** Username */
            username: string;
            /** Public Id */
            public_id: string;
            /** Profile Picture */
            profile_picture?: string | null;
            /** Bracket Hosting */
            bracket_hosting: boolean;
        };
        /**
         * PassField
         * @description One question on a pass's sign-up form.
         */
        PassField: {
            /** Key */
            key: string;
            /** Label */
            label?: string;
            /** Type */
            type?: string;
            /** Required */
            required?: boolean;
            /** Options */
            options?: string[];
            /** Placeholder */
            placeholder?: string;
        };
        /** PassTierData */
        PassTierData: {
            /** Name */
            name?: string;
            /** Price */
            price?: string;
            /** Capacity */
            capacity?: string;
        };
        /** PassTierView */
        PassTierView: {
            /** Name */
            name: string | null;
            /** Price */
            price: string | null;
            /** Capacity */
            capacity: string | null;
        };
        /**
         * PaymentIntentOut
         * @description Validation class for the PaymentIntent information being sent to the frontend.
         */
        PaymentIntentOut: {
            /** Client Secret */
            client_secret: string;
            /** Total Snapshot Cents */
            total_snapshot_cents: number;
        };
        /**
         * PaymentsData
         * @description The passes a host sells for an event.
         */
        PaymentsData: {
            /** Enabled */
            enabled?: boolean;
            /** Notifyemail */
            notifyEmail?: string;
            /** Tiers */
            tiers?: components["schemas"]["PassTierData"][];
        };
        /**
         * PickedDivisionsIn
         * @description Together, every division that was shown to pick from.
         */
        PickedDivisionsIn: {
            /**
             * Included
             * @description Given to the claimant too, or taken back from them too
             */
            included: string[];
            /**
             * Leftout
             * @description Still nobody's, or still the claimant's
             */
            leftOut: string[];
        };
        /**
         * PickedMatch
         * @description A match as the lookup gave it when it was picked, kept so that it's never asked for again.
         */
        PickedMatch: {
            /** Address */
            address: string;
            /** City */
            city: string;
            /** State */
            state: string;
            /**
             * Exact
             * @description Whether it's a building or venue. If not, its pin is shown as approximate.
             */
            exact: boolean;
            /** Latitude */
            latitude: number;
            /** Longitude */
            longitude: number;
            /** Timezone */
            timezone: string;
        };
        /**
         * PlatformInformationOut
         * @description A listed platform's page. A wager's and a head-to-head's have the same fields.
         */
        PlatformInformationOut: {
            host: components["schemas"]["ProfileSummary"] | null;
            /**
             * Has Owner
             * @description Whether an account can manage it. One with none can be claimed if it's listed
             */
            has_owner: boolean;
            /** Event Id */
            event_id?: string | null;
            /** Name */
            name: string;
            /** Fee Details */
            fee_details: string[];
            /** Details */
            details: string[];
            /** Restrictions */
            restrictions: {
                [key: string]: string | string[];
            };
            /** Availability */
            availability: string[];
            /** Url */
            url: string;
            /** Header Img */
            header_img: string;
            /** Banner Img */
            banner_img: string;
            /** Verified */
            verified: boolean;
            /** Path */
            path: string;
            /** Seo Title */
            seo_title: string | null;
            /** Seo Description */
            seo_description: string | null;
            /** Game */
            game: string;
        };
        /** PlayerPublic */
        PlayerPublic: {
            /**
             * Games
             * @default []
             */
            games: string[];
        };
        /** PlayerSettings */
        PlayerSettings: {
            /** First Name */
            first_name: string;
            /** Last Name */
            last_name: string;
            /** Phone Number */
            phone_number?: string | null;
            /** Gender */
            gender?: string | null;
            /** Date Of Birth */
            date_of_birth?: string | null;
            /** Country */
            country?: string | null;
            /**
             * Interests
             * @default []
             */
            interests: string[];
            /** Other Games */
            other_games?: string | null;
            /** Battlenet */
            battlenet?: string | null;
            /** Activision */
            activision?: string | null;
            /** Steam */
            steam?: string | null;
            /** Riot */
            riot?: string | null;
        };
        /** PlayersUpdate */
        PlayersUpdate: {
            /** Players */
            players: string[];
            /** Entrantid */
            entrantId?: string | null;
        };
        /**
         * PlayoffBuild
         * @description The playoff seeding whoever runs the event confirms: the preview's lists, with tied entrants (see its `ties`)
         *     in the order they were settled. Nothing else may move.
         */
        PlayoffBuild: {
            /**
             * Winners
             * @description Winners bracket seeds, seed 1 first.
             */
            winners: string[];
            /**
             * Losers
             * @description Losers bracket seeds, seed 1 first.
             */
            losers: string[];
        };
        /**
         * PlayoffCheckOut
         * @description What a playoff seeding that's being settled would lead to, before they confirm it.
         */
        PlayoffCheckOut: {
            /**
             * Rematches
             * @description Its winners round 1 matches between entrants of the same group, in match order. A warning only: building with them is allowed.
             */
            rematches: components["schemas"]["PlayoffRematchOut"][];
        };
        /** PlayoffGroup */
        PlayoffGroup: {
            /**
             * Name
             * @description "A", "B", ...
             */
            name: string;
            /**
             * Standings
             * @description In ranked order; tied entrants in group order.
             */
            standings: components["schemas"]["PlayoffStandingsRow"][];
        };
        /**
         * PlayoffPreviewOut
         * @description The proposed playoff seeding of a Groups + Double Elimination bracket, from its final group
         *     standings.
         */
        PlayoffPreviewOut: {
            /** Groups */
            groups: components["schemas"]["PlayoffGroup"][];
            /**
             * Winners
             * @description Winners bracket seeds, seed 1 first: every entrant but each group's bottom one, by group place, then record, then map diff, with same-group entrants kept apart in winners round 1 where the places allow.
             */
            winners: string[];
            /**
             * Losers
             * @description Losers bracket seeds, seed 1 first: each group's bottom entrant, by record then map diff. Seed 1 meets the lowest seed dropping from winners round 1, or the bye.
             */
            losers: string[];
            /**
             * Ties
             * @description Every tie the rules can't break: within a group first, then across groups.
             */
            ties: components["schemas"]["PlayoffTie"][];
            /**
             * Rematches
             * @description The proposal's winners round 1 matches between entrants of the same group, in match order (only when the places don't allow keeping them apart).
             */
            rematches: components["schemas"]["PlayoffRematchOut"][];
        };
        /**
         * PlayoffRematchOut
         * @description Two entrants of the same group who meet in winners round 1.
         */
        PlayoffRematchOut: {
            /**
             * Entrants
             * @description The match's two entrants, the better seed first.
             */
            entrants: string[];
            /**
             * Group
             * @description The group they met in, e.g. "A".
             */
            group: string;
        };
        /**
         * PlayoffStandingsRow
         * @description One entrant's line in its group's final standings.
         */
        PlayoffStandingsRow: {
            /**
             * Id
             * Format: uuid
             * @description The bracket entry's id.
             */
            id: string;
            /**
             * Place
             * @description 1-based, shared by tied entrants.
             */
            place: number;
            /** Played */
            played: number;
            /** Wins */
            wins: number;
            /** Losses */
            losses: number;
            /**
             * Diff
             * @description Maps won minus maps lost.
             */
            diff: number;
            /**
             * Tied
             * @description The tiebreakers can't split it from the others in its place.
             */
            tied: boolean;
        };
        /** PlayoffStateOut */
        PlayoffStateOut: {
            /** Built */
            built: boolean;
            /** Resettable */
            resettable: boolean;
        };
        /**
         * PlayoffTie
         * @description Entrants the rules can't order. They may swap among the seeds they hold in the proposal
         *     (in winners, losers or both); nothing else may move.
         */
        PlayoffTie: {
            /**
             * Entrants
             * @description In the order the proposal seeds them.
             */
            entrants: string[];
            /**
             * Group
             * @description The group they tie in, e.g. "A". Null for entrants of different groups with the same place, record and map diff.
             */
            group: string | null;
            /**
             * Place
             * @description The group place they tie for (the first place of the tie).
             */
            place: number;
        };
        /**
         * PossibleDuplicate
         * @description A pass order entrant bought under a name another entrant already had (numbered on entry).
         */
        PossibleDuplicate: {
            /**
             * Entrant Id
             * Format: uuid
             * @description The pass order entrant, e.g. "Alpha (2)".
             */
            entrant_id: string;
            /**
             * Duplicate Of
             * @description The other entrant's current name, e.g. "Alpha".
             */
            duplicate_of: string;
        };
        /**
         * Profile
         * @description A public profile page. `others` lists the account's other profiles (from the profiles table
         *     only); their details are fetched when the viewer switches to one.
         */
        Profile: {
            /** Public Id */
            public_id: string;
            /**
             * Type
             * @enum {string}
             */
            type: "player" | "host" | "venue" | "org";
            /** Username */
            username: string;
            /** Verified */
            verified: boolean;
            /** Bio */
            bio?: string | null;
            /** Profile Picture */
            profile_picture?: string | null;
            /**
             * Other Roles
             * @default []
             */
            other_roles: string[];
            /** Other Role Detail */
            other_role_detail?: string | null;
            /**
             * Links
             * @default {}
             */
            links: {
                [key: string]: string;
            };
            /** Details */
            details: components["schemas"]["PlayerPublic"] | components["schemas"]["HostPublic"] | components["schemas"]["VenuePublic"] | components["schemas"]["OrgPublic"];
            /**
             * Others
             * @default []
             */
            others: components["schemas"]["ProfileSummary"][];
        };
        /** ProfileEventOut */
        ProfileEventOut: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /** Name */
            name: string;
            /**
             * Game
             * @description Its name. Null for a convention
             */
            game: string | null;
            /**
             * Startsat
             * @description Null, with the last day and timezone, if it has no dates to show, such as a league between seasons
             */
            startsAt: string | null;
            /**
             * Enddate
             * @description The last day, in its timezone
             */
            endDate: string | null;
            /**
             * Timezone
             * @description A LAN's or convention's is the venue's. Eastern if the event doesn't say
             */
            timezone: string | null;
            /**
             * Path
             * @description With its leading slash. A league's is under its game's leagues
             */
            path: string;
            /**
             * Eventtype
             * @description A League Parent's page is under its game's leagues, and a platform's under its game's wagers or head-to-head
             */
            eventType: ("league" | "lan" | "tournament" | "convention") | ("league_parent" | "wager" | "head-to-head");
            /**
             * Bracketpublicid
             * @description A hosted event's id, for its Bracket Page. Null for a listed event, even a LAN with a bracket
             */
            bracketPublicId: string | null;
            /**
             * Stage
             * @description Null for a League Parent or platform, which has no dates either
             */
            stage: ("registration" | "seeding" | "live" | "complete" | "paid_out" | "cancelled") | ("upcoming" | "underway" | "complete" | "cancelled") | null;
        };
        /** ProfileEventsOut */
        ProfileEventsOut: {
            /** Events */
            events: components["schemas"]["ProfileEventOut"][];
            /**
             * Nextcursor
             * @description Null on the last page
             */
            nextCursor: string | null;
        };
        /** ProfileRef */
        ProfileRef: {
            /** Type */
            type: string | null;
            /** Username */
            username: string;
            /** Public Id */
            public_id: string;
            /** Profile Picture */
            profile_picture: string | null;
        };
        /**
         * ProfileSettingsOut
         * @description Everything the owner can edit on one of their profiles.
         */
        ProfileSettingsOut: {
            /** Public Id */
            public_id: string;
            /**
             * Type
             * @enum {string}
             */
            type: "player" | "host" | "venue" | "org";
            /** Username */
            username: string;
            /** Verified */
            verified: boolean;
            /** Is Default */
            is_default: boolean;
            /** Bio */
            bio?: string | null;
            /** Profile Picture */
            profile_picture?: string | null;
            /** Bracket Hosting */
            bracket_hosting: boolean;
            /**
             * Other Roles
             * @default []
             */
            other_roles: string[];
            /** Other Role Detail */
            other_role_detail?: string | null;
            /**
             * Links
             * @default {}
             */
            links: {
                [key: string]: string;
            };
            /** Details */
            details: components["schemas"]["PlayerSettings"] | components["schemas"]["HostSettings"] | components["schemas"]["VenueSettings"] | components["schemas"]["OrgSettings"];
        };
        /**
         * ProfileSummary
         * @description The minimum needed to show a profile in a list or link to it (/profile/<public_id>/<username>).
         */
        ProfileSummary: {
            /**
             * Type
             * @enum {string}
             */
            type: "player" | "host" | "venue" | "org";
            /** Username */
            username: string;
            /** Public Id */
            public_id: string;
            /** Profile Picture */
            profile_picture?: string | null;
        };
        /**
         * ProfileUpdate
         * @description Partial update of one of the user's profiles. `links`, when sent, replaces the whole set.
         *     `details` is checked against the profile's type (PlayerUpdate, HostUpdate, VenueUpdate or OrgUpdate).
         */
        ProfileUpdate: {
            /** Bio */
            bio?: string | null;
            /** Bracket Hosting */
            bracket_hosting?: boolean | null;
            /** Other Roles */
            other_roles?: ("Coach" | "Sponsor" | "Viewer" | "Other" | "Team")[] | null;
            /** Other Role Detail */
            other_role_detail?: string | null;
            /** Links */
            links?: {
                [key: string]: string;
            } | null;
            /** Details */
            details?: {
                [key: string]: unknown;
            } | null;
        };
        /** ProofLinkOut */
        ProofLinkOut: {
            /** Url */
            url: string;
        };
        /** PublicPaymentsView */
        PublicPaymentsView: {
            /** Enabled */
            enabled: boolean;
            /** Tiers */
            tiers: components["schemas"]["PassTierView"][];
        };
        /** PublishedDraftOut */
        PublishedDraftOut: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Hosting
             * @enum {string}
             */
            hosting: "listed" | "hosted";
            /** Path */
            path: string;
            /**
             * Bracketpublicid
             * @description What a hosted event's pages are found by. Null for a listed event
             */
            bracketPublicId: string | null;
        };
        /** PublishedEventOut */
        PublishedEventOut: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Hosting
             * @enum {string}
             */
            hosting: "listed" | "hosted";
            /** Path */
            path: string;
        };
        /** QueueOut */
        QueueOut: {
            /** Open */
            open: components["schemas"]["IssueOut"][];
            /** Closed */
            closed: components["schemas"]["IssueOut"][];
        };
        /**
         * ReadForm
         * @description ::param _unusable the keys left out of the fields because their types refuse their values
         */
        ReadForm_ConversionForm_: {
            _fields: components["schemas"]["ConversionForm"];
            /**
             * Unusable
             * @default []
             */
            _unusable: string[];
        };
        /**
         * ReadForm
         * @description ::param _unusable the keys left out of the fields because their types refuse their values
         */
        ReadForm_LeagueParentForm_: {
            _fields: components["schemas"]["LeagueParentForm"];
            /**
             * Unusable
             * @default []
             */
            _unusable: string[];
        };
        /**
         * ReadForm
         * @description ::param _unusable the keys left out of the fields because their types refuse their values
         */
        ReadForm_ListingEditForm_: {
            _fields: components["schemas"]["ListingEditForm"];
            /**
             * Unusable
             * @default []
             */
            _unusable: string[];
        };
        /**
         * ReadForm
         * @description ::param _unusable the keys left out of the fields because their types refuse their values
         */
        ReadForm_StaffListingForm_: {
            _fields: components["schemas"]["StaffListingForm"];
            /**
             * Unusable
             * @default []
             */
            _unusable: string[];
        };
        /**
         * ReceiptOut
         * @description Validation class for the Receipt being sent to the frontend.
         */
        ReceiptOut: {
            /** Payment Status */
            payment_status: string;
            /** Price Snapshot Cents */
            price_snapshot_cents: number;
            /** Fee Snapshot Cents */
            fee_snapshot_cents: number;
            /** Total Snapshot Cents */
            total_snapshot_cents: number;
            /** Team Name */
            team_name: string | null;
            /** Contact Username */
            contact_username: string | null;
            /** Contact Email */
            contact_email: string;
            /** Player Info */
            player_info: {
                [key: string]: string | {
                    [key: string]: string | boolean;
                };
            }[];
            /** Custom Fields */
            custom_fields: {
                [key: string]: string | boolean;
            };
            /** Org Twitter */
            org_twitter: string | null;
            /** Event Path */
            event_path: string | null;
        };
        /** Registration */
        Registration: {
            /** Teamid */
            teamId?: string | null;
            /** Players */
            players?: string[];
            /** Email */
            email: string;
            /** Answers */
            answers?: {
                [key: string]: string;
            };
            /** Pass */
            pass?: string | null;
            /** Paymode */
            payMode?: ("team" | "each") | null;
        };
        /**
         * RegistrationOut
         * @description Validation class for the response payload information for the /register endpoint.
         */
        RegistrationOut: {
            /** Message */
            message: string;
        };
        /** ReportedScore */
        ReportedScore: {
            /** Scorea */
            scoreA: number;
            /** Scoreb */
            scoreB: number;
        };
        /** RoleTotals */
        RoleTotals: {
            /** Total */
            total: number;
            /** Unfinished */
            unfinished: number;
            /** Players */
            players: number;
            /** Hosts */
            hosts: number;
            /** Venues */
            venues: number;
        };
        /** RulesetMeta */
        RulesetMeta: {
            /** Key */
            key: string;
            /** Name */
            name: string;
            /** Url */
            url: string;
            /** Title */
            title: string | null;
        };
        /** RulesetView */
        RulesetView: {
            /** Key */
            key: string;
            /** Name */
            name: string;
            /** Url */
            url: string;
        };
        /** Ruling */
        Ruling: {
            /**
             * Action
             * @enum {string}
             */
            action: "award" | "clear" | "uphold";
            /** Scorea */
            scoreA?: number | null;
            /** Scoreb */
            scoreB?: number | null;
            /**
             * Forfeit
             * @default false
             */
            forfeit: boolean;
        };
        /**
         * SavedDraftFields
         * @description A draft's form as its owner reads it. Only uploads change its images, and only picking an
         *     address sets its match, never the form.
         */
        SavedDraftFields: {
            /** Gametitle */
            gameTitle?: string | null;
            /** Gamemode */
            gameMode?: string | null;
            /** Platform */
            platform?: string | null;
            /** Teamsize */
            teamSize?: string | null;
            /** Bestof */
            bestOf?: number | null;
            /** Name */
            name?: string | null;
            /** Description */
            description?: string | null;
            /** Game */
            game?: string | null;
            /** Startsat */
            startsAt?: string | null;
            /** Eventtype */
            eventType?: ("league" | "lan" | "tournament" | "convention") | null;
            /** Hostprofile */
            hostProfile?: string | null;
            /** Hosting */
            hosting?: ("listed" | "hosted") | null;
            /** Entryfeecents */
            entryFeeCents?: number | null;
            /** Prizefunding */
            prizeFunding?: ("guaranteed" | "entry_funded") | null;
            /** Guaranteecents */
            guaranteeCents?: number | null;
            /** Hostcutbps */
            hostCutBps?: number | null;
            /** Payoutstructure */
            payoutStructure?: number[] | null;
            /** Admins */
            admins?: string[] | null;
            /** Format */
            format?: string | null;
            /** Ruleset */
            ruleset?: string | null;
            /** Finalbestof */
            finalBestOf?: number | null;
            /** Maxentrants */
            maxEntrants?: number | null;
            /** Minentrants */
            minEntrants?: number | null;
            /** Restrictions */
            restrictions?: string[] | null;
            /** Entryfee */
            entryFee?: string | null;
            /** Prize */
            prize?: string | null;
            /** Noshowminutes */
            noShowMinutes?: number | null;
            signupForm?: components["schemas"]["SignupForm"] | null;
            /** Address */
            address?: string | null;
            /** City */
            city?: string | null;
            /** State */
            state?: string | null;
            /** Timezone */
            timezone?: string | null;
            payments?: components["schemas"]["PaymentsData"] | null;
            /** Externalurl */
            externalUrl?: string | null;
            /** Prizecents */
            prizeCents?: number | null;
            /** Prizebasis */
            prizeBasis?: ("guaranteed" | "entrant_based") | null;
            /** Regions */
            regions?: ("ALL" | "NA" | "USA" | "EU" | "UK" | "APAC" | "OCE" | "SA" | "ME")[] | null;
            /** Skills */
            skills?: ("Novice" | "Amateur" | "Expert" | "Agent" | "Master" | "Challenger")[] | null;
            /**
             * Enddate
             * @description Needed for a LAN or convention. A tournament without one is over once it starts, and one with it needs its `timezone` too
             */
            endDate?: string | null;
            addressMatch?: components["schemas"]["PickedMatch"] | null;
            /** Bannerimg */
            bannerImg?: string | null;
            /** Headerimg */
            headerImg?: string | null;
        };
        /** SeedsUpdate */
        SeedsUpdate: {
            /** Seeds */
            seeds: string[];
        };
        /** SignupDay */
        SignupDay: {
            /** Total */
            total: number;
            /** Unfinished */
            unfinished: number;
            /** Players */
            players: number;
            /** Hosts */
            hosts: number;
            /** Venues */
            venues: number;
            /**
             * Date
             * Format: date
             */
            date: string;
        };
        /** SignupForm */
        SignupForm: {
            /** Playerfields */
            playerFields?: string[];
            /** Questions */
            questions?: components["schemas"]["SignupQuestion"][];
        };
        /** SignupFormData */
        SignupFormData: {
            /** Playerfields */
            playerFields?: string[];
            /** Questions */
            questions?: components["schemas"]["SignupQuestionData"][];
        };
        /** SignupQuestion */
        SignupQuestion: {
            /** Label */
            label: string;
            /**
             * Type
             * @default text
             */
            type: string;
            /**
             * Options
             * @default
             */
            options: string;
            /**
             * Required
             * @default false
             */
            required: boolean;
        };
        /** SignupQuestionData */
        SignupQuestionData: {
            /** Label */
            label: string;
            /** Type */
            type: string;
            /** Options */
            options: string;
            /** Required */
            required: boolean;
        };
        /**
         * StaffListingForm
         * @description A key it doesn't know is refused, so a typo can't leave something out of the event.
         */
        StaffListingForm: {
            /** Gametitle */
            gameTitle?: string | null;
            /** Gamemode */
            gameMode?: string | null;
            /** Platform */
            platform?: string | null;
            /**
             * Teamsize
             * @description Such as "4v4". A league's can be more than one size, such as "1v1 - 5v5"
             */
            teamSize?: string | null;
            /** Bestof */
            bestOf?: number | null;
            /** Name */
            name?: string | null;
            /** Description */
            description?: string | null;
            /** Game */
            game?: string | null;
            /** Startsat */
            startsAt?: string | null;
            /** Eventtype */
            eventType?: ("league" | "lan" | "tournament" | "convention") | null;
            /** Address */
            address?: string | null;
            /** City */
            city?: string | null;
            /**
             * State
             * @description Two letters, of a state or a Canadian province
             */
            state?: string | null;
            /** Timezone */
            timezone?: string | null;
            /** Externalurl */
            externalUrl?: string | null;
            /** Entryfeecents */
            entryFeeCents?: number | null;
            /** Prizecents */
            prizeCents?: number | null;
            /** Prizebasis */
            prizeBasis?: ("guaranteed" | "entrant_based") | null;
            /** Regions */
            regions?: ("ALL" | "NA" | "USA" | "EU" | "UK" | "APAC" | "OCE" | "SA" | "ME")[] | null;
            /** Skills */
            skills?: ("Novice" | "Amateur" | "Expert" | "Agent" | "Master" | "Challenger")[] | null;
            /**
             * Enddate
             * @description Needed for a LAN or convention. A tournament without one is over once it starts, and one with it needs its `timezone` too
             */
            endDate?: string | null;
            /**
             * Seasons
             * @description A league needs these or a start date, and can have both
             */
            seasons?: ("spring" | "summer" | "fall" | "winter")[] | null;
            /**
             * Startdate
             * @description Only for a league, instead of `startsAt`. Its dates are Eastern unless there's a `timezone`
             */
            startDate?: string | null;
            /**
             * Region
             * @description Where a league's players can be from, as text, such as "North America"
             */
            region?: string | null;
            /** Leaguetype */
            leagueType?: ("standard" | "high_school" | "collegiate") | null;
            /**
             * Leagueparent
             * @description The id of the league parent this is a division of, if it is one
             */
            leagueParent?: string | null;
            /**
             * Reference
             * @description The match picked for `address`, from POST /admin/addresses/search. Without one, the city, state and timezone are entered by hand
             */
            reference?: string | null;
            /**
             * Details
             * @description Shown instead of the description and team size
             */
            details?: string[] | null;
            /**
             * Feedetails
             * @description Shown instead of the entry fee and prize. Needed for a league, or if there's no entry fee
             */
            feeDetails?: string[] | null;
            /**
             * Verified
             * @description Not verified unless it's true
             */
            verified?: boolean | null;
            /**
             * Seotitle
             * @description Built from the event if it's blank
             */
            seoTitle?: string | null;
            /**
             * Seodescription
             * @description Built from the event if it's blank
             */
            seoDescription?: string | null;
            /**
             * Allowduplicate
             * @description Post it even if an event with the same name, game and type is listed
             */
            allowDuplicate?: boolean | null;
        };
        /**
         * StaffPassBracket
         * @description The bracket of a listed LAN's main event, on the LAN's own event.
         */
        StaffPassBracket: {
            /**
             * Public Id
             * @description The hosted event's public id: seeded at /host/events/{public_id}/seeding, public at /brackets/{public_id}.
             */
            public_id: string;
            /**
             * Status
             * @description "draft" until published, including before any seeding is saved.
             * @enum {string}
             */
            status: "draft" | "published" | "complete";
        };
        /** StaffPassBracketFormat */
        StaffPassBracketFormat: {
            /** Key */
            key: string;
            /** Label */
            label: string;
            /** Description */
            description: string;
            /**
             * Hasfinal
             * @description Whether a different finals best of applies.
             */
            hasFinal: boolean;
            /** Minentrants */
            minEntrants: number;
        };
        /**
         * StaffPassBracketFormatsOut
         * @description Every format a listed LAN bracket can use, including the listed-only ones.
         */
        StaffPassBracketFormatsOut: {
            /** Formats */
            formats: components["schemas"]["StaffPassBracketFormat"][];
        };
        /**
         * StaffPassEntrant
         * @description One entrant of a listed LAN's bracket: from a paid competitor pass order, or hand-added.
         */
        StaffPassEntrant: {
            /**
             * Id
             * Format: uuid
             * @description The bracket entry's id, as in the hosted event's seeds.
             */
            id: string;
            /**
             * Source
             * @enum {string}
             */
            source: "pass_order" | "hand_added";
            /**
             * Pass Order Id
             * @description The paid pass order it came from. Null for hand-added entrants.
             */
            pass_order_id: string | null;
            /**
             * Name
             * @description The entrant's current team name.
             */
            name: string;
            /**
             * Purchased Name
             * @description The team name on its pass order, as bought. Null for hand-added entrants.
             */
            purchased_name: string | null;
            /** Gamertags */
            gamertags: string[];
            /**
             * Excluded
             * @description Kept out of the bracket by staff, without a refund.
             */
            excluded: boolean;
        };
        /**
         * StaffPassEntrantsOut
         * @description The entrant list of a listed LAN's bracket. Reconciled from paid orders while a draft.
         */
        StaffPassEntrantsOut: {
            bracket: components["schemas"]["StaffPassBracket"];
            /**
             * Team Size
             * @description Players per team, from the competitor pass tiers.
             */
            team_size: number;
            /**
             * Entrants
             * @description In registration order: pass order entrants by payment time, hand-added ones by when they were added.
             */
            entrants: components["schemas"]["StaffPassEntrant"][];
            /**
             * Possible Duplicates
             * @description Pass order entrants (not excluded) whose purchased name another entrant in the bracket already has, ignoring case: staff remove one or exclude the order.
             */
            possible_duplicates: components["schemas"]["PossibleDuplicate"][];
        };
        /** StaffPassEventHeader */
        StaffPassEventHeader: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /** Name */
            name: string;
            /**
             * Date
             * @description The dates at the venue, as text, e.g. "December 12 - 13, 2026".
             */
            date: string;
            /**
             * Path
             * @description With its leading slash, e.g. "/basai-crown-series". The public pass page is /passes{path}.
             */
            path: string;
        };
        /**
         * StaffPassEventOut
         * @description One listed LAN's pass page.
         */
        StaffPassEventOut: {
            /**
             * Generated At
             * Format: date-time
             */
            generated_at: string;
            event: components["schemas"]["StaffPassEventHeader"];
            /** Pass Tiers */
            pass_tiers: components["schemas"]["StaffPassTier"][];
            /** Shared Pass Capacities */
            shared_pass_capacities: components["schemas"]["StaffSharedPassCapacity"][];
            /**
             * Pass Orders
             * @description Newest paid first; pass orders never paid come after, newest placed first.
             */
            pass_orders: components["schemas"]["StaffPassOrder"][];
            /** @description The main event's bracket. Null until it's created. */
            bracket: components["schemas"]["StaffPassBracket"] | null;
        };
        /**
         * StaffPassEventSummary
         * @description One row of the Passes tab.
         */
        StaffPassEventSummary: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /** Name */
            name: string;
            /**
             * Date
             * @description The dates at the venue, as text, e.g. "December 12 - 13, 2026".
             */
            date: string;
            /**
             * Path
             * @description With its leading slash, e.g. "/basai-crown-series". The public pass page is /passes{path}.
             */
            path: string;
            /** Tier Count */
            tier_count: number;
            /**
             * Total Paid
             * @description Paid pass orders on every pass tier, inactive ones included.
             */
            total_paid: number;
            /**
             * Total Capacity
             * @description Each shared pass capacity once, plus each active pass tier outside one. Null if any of those tiers is unlimited.
             */
            total_capacity: number | null;
            /**
             * Sold Out
             * @description Every active pass tier has nothing remaining, counting its shared pass capacity.
             */
            sold_out: boolean;
        };
        /** StaffPassEventsOut */
        StaffPassEventsOut: {
            /**
             * Generated At
             * Format: date-time
             */
            generated_at: string;
            /** Events */
            events: components["schemas"]["StaffPassEventSummary"][];
        };
        /**
         * StaffPassOrder
         * @description One pass order, with everything the buyer entered and paid.
         */
        StaffPassOrder: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Pass Tier Id
             * Format: uuid
             */
            pass_tier_id: string;
            /** Pass Tier */
            pass_tier: string;
            /**
             * Team Name
             * @description Null when the pass tier doesn't need a team; show contact_username instead.
             */
            team_name: string | null;
            /** Contact Username */
            contact_username: string | null;
            /** Contact Email */
            contact_email: string;
            /** Org Twitter */
            org_twitter: string | null;
            /**
             * Players
             * @description As the buyer sent them: each player's "gamertag" and "socials".
             */
            players: {
                [key: string]: string | {
                    [key: string]: string | boolean;
                };
            }[];
            /** Custom Field Answers */
            custom_field_answers: {
                [key: string]: string | boolean;
            };
            /**
             * Paid At
             * @description Null until paid. Refunded pass orders keep theirs. An expired or canceled one has one if its payment landed after its slot was released.
             */
            paid_at: string | null;
            /** Price Cents */
            price_cents: number;
            /** Platform Fee Cents */
            platform_fee_cents: number;
            /** Total Cents */
            total_cents: number;
            /**
             * Status
             * @enum {string}
             */
            status: "pending" | "paid" | "payment_failed" | "canceled" | "expired" | "refunded";
            /** Stripe Payment Intent Id */
            stripe_payment_intent_id: string | null;
        };
        /** StaffPassTier */
        StaffPassTier: {
            /** Paid */
            paid: number;
            /**
             * Held
             * @description Unpaid pass orders still inside their 30-minute pass hold.
             */
            held: number;
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /** Name */
            name: string;
            /** Price Cents */
            price_cents: number;
            /** Team Size */
            team_size: number;
            /** Is Active */
            is_active: boolean;
            /**
             * Capacity
             * @description Null means unlimited.
             */
            capacity: number | null;
            /**
             * Remaining
             * @description The lower of capacity - paid - held and its shared pass capacity's remaining. Null means unlimited.
             */
            remaining: number | null;
            /**
             * Limited By Shared Capacity
             * @description True when the shared pass capacity, not the tier's own capacity, sets remaining.
             */
            limited_by_shared_capacity: boolean;
            /** Shared Pass Capacity Id */
            shared_pass_capacity_id: string | null;
            /**
             * Custom Field Labels
             * @description Custom question labels by key. Only questions the host labelled; show the key for the rest.
             */
            custom_field_labels: {
                [key: string]: string;
            };
            /**
             * Player Field Labels
             * @description Player field labels (socials) by key. Only fields the host labelled; show the key for the rest.
             */
            player_field_labels: {
                [key: string]: string;
            };
        };
        /** StaffSharedPassCapacity */
        StaffSharedPassCapacity: {
            /** Paid */
            paid: number;
            /**
             * Held
             * @description Unpaid pass orders still inside their 30-minute pass hold.
             */
            held: number;
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /** Name */
            name: string;
            /** Capacity */
            capacity: number;
            /** Remaining */
            remaining: number;
        };
        /** StandingView */
        StandingView: {
            /** Entrantid */
            entrantId: string;
            /** Placement */
            placement: number;
            /** Prizecents */
            prizeCents: number | null;
        };
        /** StandingsRow */
        StandingsRow: {
            /** Id */
            id: string;
            /** Seed */
            seed: number;
            /** Played */
            played: number;
            /** Wins */
            wins: number;
            /** Losses */
            losses: number;
            /** Diff */
            diff: number;
        };
        /**
         * TeamInviteCreate
         * @description POST /teams/{team_public_id}/invites: the player profile's username.
         */
        TeamInviteCreate: {
            /** Username */
            username: string;
        };
        /** TeamInviteOut */
        TeamInviteOut: {
            /** Id */
            id: string;
            /** Public Id */
            public_id: string;
            /** Username */
            username: string;
            /** Profile Picture */
            profile_picture?: string | null;
            /**
             * Created At
             * Format: date-time
             */
            created_at: string;
        };
        /**
         * TeamMemberOut
         * @description A player on a team: their player profile's summary and role ("captain" or "player").
         */
        TeamMemberOut: {
            /** Public Id */
            public_id: string;
            /** Username */
            username: string;
            /** Profile Picture */
            profile_picture?: string | null;
            /** Role */
            role: string;
        };
        /**
         * TeamOut
         * @description A team. `owner` is the profile that runs it (an org, or the player who made it).
         *     `invites` (pending only) is only filled in for the owner. `my_role` is the signed in
         *     user's place on it ("owner", "captain", "player" or None), where that's known.
         */
        TeamOut: {
            /** Public Id */
            public_id: string;
            /** Name */
            name: string;
            /**
             * Games
             * @default []
             */
            games: components["schemas"]["GameRef"][];
            /** Picture */
            picture?: string | null;
            /**
             * Created At
             * Format: date-time
             */
            created_at: string;
            owner: components["schemas"]["ProfileSummary"];
            /** My Role */
            my_role?: string | null;
            /**
             * Members
             * @default []
             */
            members: components["schemas"]["TeamMemberOut"][];
            /**
             * Invites
             * @default []
             */
            invites: components["schemas"]["TeamInviteOut"][];
        };
        /** TeamRoleUpdate */
        TeamRoleUpdate: {
            /**
             * Role
             * @enum {string}
             */
            role: "captain" | "player";
        };
        /**
         * TeamUpdate
         * @description PATCH /teams/{team_public_id}. `games` replaces the team's games (at least one).
         */
        TeamUpdate: {
            /** Name */
            name?: string | null;
            /** Games */
            games?: string[] | null;
        };
        /** TitleMeta */
        TitleMeta: {
            /** Key */
            key: string;
            /** Name */
            name: string;
            /** Year */
            year: number | null;
            /** Modes */
            modes: string[];
        };
        /**
         * TournamentOut
         * @description A tournament's information page. A hosted one's `url` is its bracket's public page.
         */
        TournamentOut: {
            host: components["schemas"]["ProfileSummary"] | null;
            /**
             * Has Owner
             * @description Whether an account can manage it. One with none can be claimed if it's listed
             */
            has_owner: boolean;
            /**
             * Hosting
             * @enum {string}
             */
            hosting: "listed" | "hosted";
            /**
             * Bracket Public Id
             * @description A hosted event's bracket, whose public page is /brackets/{bracket_public_id}. Null for a listed event, even one with a bracket.
             */
            bracket_public_id: string | null;
            /** Stage */
            stage: ("upcoming" | "underway" | "complete" | "cancelled") | ("registration" | "seeding" | "live" | "complete" | "paid_out" | "cancelled");
            /** Team Size */
            team_size: string | null;
            /**
             * Staff Fee Details
             * @description What uSync staff wrote of a listed event's cost, shown instead of its entry fee and prize. Empty if they wrote nothing, and for a hosted event.
             */
            staff_fee_details: string[];
            /** Entry Fee Cents */
            entry_fee_cents: number | null;
            /** Prize Cents */
            prize_cents: number | null;
            /** Prize Basis */
            prize_basis: ("guaranteed" | "entrant_based") | null;
            /**
             * Entry Fee Text
             * @description What a hosted event's host says of its fee, such as one paid outside uSync. Null if they say nothing, and for a listed event.
             */
            entry_fee_text: string | null;
            /**
             * Prize Text
             * @description What a hosted event's host says of its prize. Null if they say nothing, and for a listed event.
             */
            prize_text: string | null;
            /**
             * Event Id
             * Format: uuid
             */
            event_id: string;
            /** Name */
            name: string;
            /** Description */
            description: string;
            /** Game */
            game: string;
            /** Game Title */
            game_title: string | null;
            /** Game Mode */
            game_mode: string | null;
            /** Platform */
            platform: string;
            /** Best Of */
            best_of: number;
            /** Regions */
            regions: ("ALL" | "NA" | "USA" | "EU" | "UK" | "APAC" | "OCE" | "SA" | "ME")[];
            /** Skills */
            skills: string[];
            /**
             * Details
             * @description What uSync wrote of a listed event, or else its description and team size
             */
            details: string[];
            /**
             * Fee Details
             * @description What uSync wrote of a listed event's cost, or else its entry fee and prize
             */
            fee_details: string[];
            /**
             * Starts At
             * Format: date-time
             */
            starts_at: string;
            /**
             * End Date
             * @description Its last day, in `timezone`. Null if it doesn't say
             */
            end_date: string | null;
            /** Timezone */
            timezone: string | null;
            /** Url */
            url: string;
            /** Header Img */
            header_img: string;
            /** Banner Img */
            banner_img: string;
            /** Header Img Is Default */
            header_img_is_default: boolean;
            /** Verified */
            verified: boolean;
            /** Path */
            path: string;
            /** Seo Title */
            seo_title: string;
            /** Seo Description */
            seo_description: string;
        };
        /** UndecidedMatchView */
        UndecidedMatchView: {
            /** Id */
            id: string;
            /** Round */
            round: number;
            /** Slot */
            slot: number;
            /**
             * Bracket
             * @enum {string}
             */
            bracket?: "losers" | "grand";
            /** Group */
            group?: number;
            /** A */
            a: string | null;
            /** B */
            b: string | null;
            /**
             * Status
             * @enum {string}
             */
            status: "pending" | "ready";
            /** Winner */
            winner: null;
            /** Loser */
            loser: null;
            /** Matchid */
            matchId: string | null;
            /** Bestof */
            bestOf: number | null;
            /** Readyat */
            readyAt: string | null;
            /** Completedat */
            completedAt: string | null;
            /** Locked */
            locked: boolean;
            /** Ruled */
            ruled: boolean;
        };
        /** UnplayedMatchView */
        UnplayedMatchView: {
            /** Id */
            id: string;
            /** Round */
            round: number;
            /** Slot */
            slot: number;
            /**
             * Bracket
             * @enum {string}
             */
            bracket?: "losers" | "grand";
            /** Group */
            group?: number;
            /** A */
            a: string | null;
            /** B */
            b: string | null;
            /**
             * Status
             * @enum {string}
             */
            status: "bye" | "empty";
            /** Winner */
            winner: string;
            /** Loser */
            loser: string;
            /** Matchid */
            matchId: string | null;
            /** Bestof */
            bestOf: number | null;
            /** Readyat */
            readyAt: string | null;
            /** Completedat */
            completedAt: string | null;
            /** Locked */
            locked: boolean;
            /** Ruled */
            ruled: boolean;
        };
        /**
         * UsernameUpdate
         * @description Validation class for payload information for the PATCH /me/profiles/{type}/username endpoint.
         */
        UsernameUpdate: {
            /** Username */
            username: string;
        };
        /** ValidationError */
        ValidationError: {
            /** Location */
            loc: (string | number)[];
            /** Message */
            msg: string;
            /** Error Type */
            type: string;
            /** Input */
            input?: unknown;
            /** Context */
            ctx?: Record<string, never>;
        };
        /** VenueOut */
        VenueOut: {
            /** Name */
            name: string;
            /** Location */
            location: string;
        };
        /** VenuePublic */
        VenuePublic: {
            /**
             * Locations
             * @default []
             */
            locations: components["schemas"]["VenueOut"][];
        };
        /** VenueSettings */
        VenueSettings: {
            /**
             * Locations
             * @default []
             */
            locations: components["schemas"]["VenueOut"][];
        };
        /** ViewerMatchView */
        ViewerMatchView: {
            /** Id */
            id: string;
            /** Opponent */
            opponent: string;
        };
        /**
         * WagersOut
         * @description Validation class for the response payload information related to the /events/wagers endpoint.
         */
        WagersOut: {
            /** Event Id */
            event_id?: string | null;
            /** Name */
            name: string;
            /** Fee Details */
            fee_details: string[];
            /** Details */
            details: string[];
            /** Restrictions */
            restrictions: {
                [key: string]: string | string[];
            };
            /** Availability */
            availability: string[];
            /** Url */
            url: string;
            /** Header Img */
            header_img: string;
            /** Banner Img */
            banner_img: string;
            /** Verified */
            verified: boolean;
            /** Path */
            path: string;
            /** Seo Title */
            seo_title: string | null;
            /** Seo Description */
            seo_description: string | null;
            /** Game */
            game: string;
        };
        /** WalletHistoryOut */
        WalletHistoryOut: {
            /** Items */
            items: components["schemas"]["WalletLineOut"][];
            /** Nextbefore */
            nextBefore: number | null;
        };
        /** WalletLineOut */
        WalletLineOut: {
            /** Id */
            id: number;
            /** Kind */
            kind: string;
            /** Bucket */
            bucket: string;
            /** Amountcents */
            amountCents: number;
            /** Createdat */
            createdAt: string;
            /** Reason */
            reason: string | null;
            /** Eventid */
            eventId: string | null;
            /** Eventname */
            eventName: string | null;
        };
        /** WalletOut */
        WalletOut: {
            /** Depositedcents */
            depositedCents: number;
            /** Earningscents */
            earningsCents: number;
            /** Totalcents */
            totalCents: number;
            /**
             * Pendingwithdrawalcents
             * @default 0
             */
            pendingWithdrawalCents: number;
            /** Frozen */
            frozen: boolean;
            /** Frozenat */
            frozenAt: string | null;
            /** Autopayuntil */
            autoPayUntil: string | null;
        };
        /** WithdrawalCompleteIn */
        WithdrawalCompleteIn: {
            /** Externalreference */
            externalReference?: string | null;
        };
        /** WithdrawalIn */
        WithdrawalIn: {
            /** Amountcents */
            amountCents?: number | null;
            /**
             * All
             * @default false
             */
            all: boolean;
            /** Idempotencykey */
            idempotencyKey: string;
        };
        /** WithdrawalReturnIn */
        WithdrawalReturnIn: {
            /** Reason */
            reason: string;
        };
        /**
         * XpsOut
         * @description Validation class for the response payload information related to the /events/h2h endpoint.
         */
        XpsOut: {
            /** Event Id */
            event_id?: string | null;
            /** Name */
            name: string;
            /** Details */
            details: string[];
            /** Fee Details */
            fee_details: string[];
            /** Restrictions */
            restrictions: {
                [key: string]: string | string[];
            };
            /** Availability */
            availability: string[];
            /** Url */
            url: string;
            /** Header Img */
            header_img: string;
            /** Banner Img */
            banner_img: string;
            /** Verified */
            verified: boolean;
            /** Path */
            path: string;
            /** Seo Title */
            seo_title: string | null;
            /** Seo Description */
            seo_description: string | null;
            /** Game */
            game: string;
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    tournaments_tournaments_cod_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CodTournamentOut"][];
                };
            };
        };
    };
    healthcheck_health_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": unknown;
                };
            };
        };
    };
    league_children_events_leagues__game___parent__children_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                game: string;
                parent: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LeaguesOut"][];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    league_information_events_leagues__game___path__information_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                path: string;
                game: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LeagueParentInformationOut"] | components["schemas"]["LeagueInformationOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    leagues_events_leagues__game__get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                game: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": (components["schemas"]["LeaguesOut"] | components["schemas"]["LeagueParentsOut"])[];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    lans_events_lans__game__get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                game: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LansOut"][];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    all_lans_events_all_lans_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LansOut"][];
                };
            };
        };
    };
    own_listed_events_events_listed_get: {
        parameters: {
            query?: {
                only?: ("current" | "finished") | null;
                cursor?: string | null;
                limit?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OwnListingsOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    current_listed_tournaments_events_listed_tournaments__game__get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                game: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ListedTournamentOut"][];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    host_profile_events_events_by_host__public_id__get: {
        parameters: {
            query?: {
                cursor?: string | null;
                limit?: number;
            };
            header?: never;
            path: {
                public_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProfileEventsOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    lan_information_events_lans__path__information_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                path: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LanInformationOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    tournament_information_events_tournaments__path__information_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                path: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TournamentOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    lan_bracket_events_lans__path__bracket_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                path: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LanBracketOut"] | null;
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    wagers_events_wagers__game__get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                game: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WagersOut"][];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    xps_events_head_to_head__game__get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                game: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["XpsOut"][];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    event_information_by_path_events__event_type___game___path__get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_type: string;
                game: string;
                path: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LeaguesOut"] | components["schemas"]["LansOut"] | components["schemas"]["PlatformInformationOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    verified_events_events__game__verified_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                game: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        [key: string]: (components["schemas"]["LeaguesOut"] | components["schemas"]["LeagueParentsOut"] | components["schemas"]["WagersOut"] | components["schemas"]["XpsOut"] | components["schemas"]["LansOut"])[];
                    };
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    verified_events_type_events__event_type__verified_event_type_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_type: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        [key: string]: (components["schemas"]["LeaguesOut"] | components["schemas"]["LeagueParentsOut"] | components["schemas"]["WagersOut"] | components["schemas"]["XpsOut"] | components["schemas"]["LansOut"])[];
                    };
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    cancel_event_events__event_id__cancel_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CancelledEvent"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    event_address_events__event_id__address_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventAddressOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    change_event_address_events__event_id__address_put: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AddressPickIn"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventAddressOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    delete_event_events__event_id__delete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    edit_listed_event_events__event_id__patch: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ListingEditForm"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PublishedEventOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    own_listed_event_events__event_id__listing_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OwnListingToEditOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    conversion_starting_values_events__event_id__conversion_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ConversionStartOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    convert_event_events__event_id__convert_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ConversionForm"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ConvertedEventOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    create_lan_bracket_events__event_id__bracket_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["LanBracketCreate"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CreatedLanBracketOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    upload_event_image_events__event_id__images__image__put: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
                image: "banner" | "header";
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": components["schemas"]["Body_upload_event_image_events__event_id__images__image__put"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OwnImagesOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    remove_event_image_events__event_id__images__image__delete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
                image: "banner" | "header";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OwnImagesOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    invalidate_verified_events_events__game__verified_invalidate_post: {
        parameters: {
            query?: never;
            header: {
                "x-sitemap-token": string;
            };
            path: {
                game: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": unknown;
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    invalidate_verified_events_type_events__event_type__verified_invalidate_event_type_post: {
        parameters: {
            query?: never;
            header: {
                "x-sitemap-token": string;
            };
            path: {
                event_type: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": unknown;
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    get_sitemap_sitemap_xml_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": unknown;
                };
            };
        };
    };
    invalidate_sitemap_sitemap_invalidate_post: {
        parameters: {
            query?: never;
            header: {
                "x-sitemap-token": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": unknown;
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    passes_by_path_pass_orders_event__path__passes_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                path: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventPassesOut"][];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    submit_event_form_pass_orders_event_form_submission_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["EventSubmissionIn"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventSubmissionOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    pass_order_payment_intent_pass_orders__pass_order_id__payment_intent_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                pass_order_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentIntentOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    pass_order_receipt_pass_orders__pass_order_id__receipt_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                pass_order_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ReceiptOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    stripeRoute_webhooks_stripe_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": unknown;
                };
            };
        };
    };
    registerUser_users_register_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": components["schemas"]["Body_registerUser_users_register_post"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RegistrationOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    getMe_users_me_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Me"];
                };
            };
        };
    };
    deleteAccount_users_me_delete: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    checkUsername_users_check__username__get: {
        parameters: {
            query: {
                type: "player" | "host" | "venue" | "org";
            };
            header?: never;
            path: {
                username: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": unknown;
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    getProfile_users_profiles__public_id__get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                public_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Profile"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    getProfileSettings_users_me_profiles__profile_type__get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                profile_type: "player" | "host" | "venue" | "org";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProfileSettingsOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    deleteProfile_users_me_profiles__profile_type__delete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                profile_type: "player" | "host" | "venue" | "org";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Me"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    updateProfile_users_me_profiles__profile_type__patch: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                profile_type: "player" | "host" | "venue" | "org";
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ProfileUpdate"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProfileSettingsOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    addProfile_users_me_profiles_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": components["schemas"]["Body_addProfile_users_me_profiles_post"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProfileSettingsOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    updateUsername_users_me_profiles__profile_type__username_patch: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                profile_type: "player" | "host" | "venue" | "org";
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UsernameUpdate"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProfileSettingsOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    updateProfilePicture_users_me_profiles__profile_type__profile_picture_put: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                profile_type: "player" | "host" | "venue" | "org";
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": components["schemas"]["Body_updateProfilePicture_users_me_profiles__profile_type__profile_picture_put"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProfileSettingsOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    updateDefaultProfile_users_me_default_profile_patch: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DefaultProfileUpdate"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Me"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    adminAccess_admin_access_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    adminAnalytics_admin_analytics_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AdminAnalyticsOut"];
                };
            };
        };
    };
    adminEvents_admin_events_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AdminEventsOut"];
                };
            };
        };
    };
    adminPostListing_admin_events_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["StaffListingForm"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PublishedEventOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    adminFindListings_admin_events_search_get: {
        parameters: {
            query: {
                /** @description Any part of the event's name */
                name: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["FoundListingsOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    adminListingToEdit_admin_events__event_id__get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ListingToEditOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    adminSearchAddresses_admin_addresses_search_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AddressSearchIn"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AddressMatchesOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    adminAccounts_admin_accounts_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AdminAccountsOut"];
                };
            };
        };
    };
    staffPassEvents_admin_passes_events_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["StaffPassEventsOut"];
                };
            };
        };
    };
    staffPassEvent_admin_passes_events__event_id__get: {
        parameters: {
            query?: {
                status?: "pending" | "paid" | "payment_failed" | "canceled" | "expired" | "refunded";
            };
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["StaffPassEventOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    staffListedBracketFormats_admin_passes_bracket_formats_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["StaffPassBracketFormatsOut"];
                };
            };
        };
    };
    staffCreateListedBracket_admin_passes_events__event_id__bracket_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["LanBracketCreate"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["StaffPassBracket"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    staffListedBracketEntrants_admin_passes_events__event_id__bracket_entrants_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["StaffPassEntrantsOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    staffAddListedBracketEntrant_admin_passes_events__event_id__bracket_entrants_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["LanEntrantAdd"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["StaffPassEntrantsOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    staffRemoveListedBracketEntrant_admin_passes_events__event_id__bracket_entrants__entrant_id__delete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
                entrant_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["StaffPassEntrantsOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    staffChangeListedBracketEntrant_admin_passes_events__event_id__bracket_entrants__entrant_id__patch: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
                entrant_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["LanEntrantChange"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["StaffPassEntrantsOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    adminResetBracket_admin_events__event_id__bracket_delete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    staffListedBracketPlayoffPreview_admin_events__event_id__bracket_playoff_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlayoffPreviewOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    staffBuildListedBracketPlayoff_admin_events__event_id__bracket_playoff_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PlayoffBuild"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    staffResetListedBracketPlayoff_admin_events__event_id__bracket_playoff_delete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    staffCheckListedBracketPlayoff_admin_events__event_id__bracket_playoff_check_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PlayoffBuild"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlayoffCheckOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    adminCancelEvent_admin_events__event_id__cancel_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["EventCancelIn"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CancelledEvent"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    adminWalletSummary_admin_wallets_summary_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AdminWalletSummaryOut"];
                };
            };
        };
    };
    adminWallet_admin_wallets_get: {
        parameters: {
            query: {
                email: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AdminWalletOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    adminAdjustWallet_admin_wallets_adjustments_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ManualMoveIn"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AdminWalletOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    adminRefundDeposit_admin_deposits__deposit_id__refund_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                deposit_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DepositRefundIn"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AdminWalletOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    adminWithdrawals_admin_withdrawals_get: {
        parameters: {
            query?: {
                status?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AdminWithdrawalsOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    adminCompleteWithdrawal_admin_withdrawals__withdrawal_id__complete_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                withdrawal_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["WithdrawalCompleteIn"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AdminWithdrawalOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    adminReturnWithdrawal_admin_withdrawals__withdrawal_id__return_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                withdrawal_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["WithdrawalReturnIn"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AdminWithdrawalOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    create_league_parent_admin_league_parents_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["LeagueParentForm"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LeagueParentOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    get_league_parent_admin_league_parents__parent_id__get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                parent_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LeagueParentOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    delete_league_parent_admin_league_parents__parent_id__delete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                parent_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    edit_league_parent_admin_league_parents__parent_id__patch: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                parent_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["LeagueParentForm"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LeagueParentOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    upload_league_parent_image_admin_league_parents__parent_id__images__image__put: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                parent_id: string;
                image: "banner" | "header";
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": components["schemas"]["Body_upload_league_parent_image_admin_league_parents__parent_id__images__image__put"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OwnImagesOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    remove_league_parent_image_admin_league_parents__parent_id__images__image__delete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                parent_id: string;
                image: "banner" | "header";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OwnImagesOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    claimTarget_host_event_claims_events__event_id__get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ClaimTargetOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    createEventClaim_host_event_claims_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": components["schemas"]["Body_createEventClaim_host_event_claims_post"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventClaimOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    claimsToReview_admin_event_claims_get: {
        parameters: {
            query?: {
                list?: "waiting" | "reviewed";
                listing?: string | null;
                cursor?: string | null;
                limit?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ClaimsToReviewOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    claimProof_admin_event_claims__claim_id__proof_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                claim_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProofLinkOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    approveClaim_admin_event_claims__claim_id__approve_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                claim_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ClaimApprovalIn"];
            };
        };
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    rejectClaim_admin_event_claims__claim_id__reject_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                claim_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ClaimRejectionIn"];
            };
        };
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    claimToUndo_admin_event_claims__claim_id__undo_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                claim_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ClaimToUndoOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    undoClaim_admin_event_claims__claim_id__undo_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                claim_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ClaimUndoIn"];
            };
        };
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    listEventDrafts_event_drafts_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventDraftOut"][];
                };
            };
        };
    };
    startEventDraft_event_drafts_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: {
            content: {
                "application/json": components["schemas"]["EventDraftForm"] | null;
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventDraftOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    getEventDraft_event_drafts__draft_id__get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                draft_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventDraftOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    deleteEventDraft_event_drafts__draft_id__delete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                draft_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    saveEventDraft_event_drafts__draft_id__patch: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                draft_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["EventDraftForm"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventDraftOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    pickEventDraftAddress_event_drafts__draft_id__address_put: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                draft_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AddressPickIn"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventDraftOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    uploadEventDraftImage_event_drafts__draft_id__images__image__put: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                draft_id: string;
                image: "banner" | "header";
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": components["schemas"]["Body_uploadEventDraftImage_event_drafts__draft_id__images__image__put"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OwnImagesOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    removeEventDraftImage_event_drafts__draft_id__images__image__delete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                draft_id: string;
                image: "banner" | "header";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OwnImagesOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    getEventDraftProblems_event_drafts__draft_id__problems_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                draft_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DraftProblemsOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    publishEventDraft_event_drafts__draft_id__publish_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                draft_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PublishedDraftOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    searchAddresses_addresses_search_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AddressSearchIn"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AddressMatchesOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    getMyTeams_teams_me_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TeamOut"][];
                };
            };
        };
    };
    getMyInvites_teams_invites_me_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MyTeamInviteOut"][];
                };
            };
        };
    };
    acceptInvite_teams_invites__invite_id__accept_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                invite_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MyTeamInviteOut"][];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    declineInvite_teams_invites__invite_id__decline_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                invite_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MyTeamInviteOut"][];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    searchPlayers_teams_players_search_get: {
        parameters: {
            query: {
                q: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProfileSummary"][];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    createTeam_teams_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": components["schemas"]["Body_createTeam_teams_post"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TeamOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    getTeam_teams__team_id__get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                team_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TeamOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    deleteTeam_teams__team_id__delete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                team_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    updateTeam_teams__team_id__patch: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                team_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TeamUpdate"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TeamOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    updateTeamPicture_teams__team_id__picture_put: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                team_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": components["schemas"]["Body_updateTeamPicture_teams__team_id__picture_put"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TeamOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    leaveTeam_teams__team_id__leave_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                team_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    invitePlayer_teams__team_id__invites_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                team_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TeamInviteCreate"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TeamOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    cancelInvite_teams__team_id__invites__invite_id__delete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                team_id: string;
                invite_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TeamOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    removeMember_teams__team_id__members__player_id__delete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                team_id: string;
                player_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TeamOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    setMemberRole_teams__team_id__members__player_id__patch: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                team_id: string;
                player_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TeamRoleUpdate"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TeamOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    getMeta_brackets_meta_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MetaOut"];
                };
            };
        };
    };
    getHostingEvents_brackets_hosting_get: {
        parameters: {
            query?: {
                cursor?: string | null;
                limit?: number;
                /** @description False leaves out the brackets of listed LANs the account owns, which GET /events/listed links to. Those it only helps run as an event admin stay. */
                own_listed?: boolean;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventPage"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    getEnteredEvents_brackets_entered_get: {
        parameters: {
            query?: {
                cursor?: string | null;
                limit?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventPage"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    getAdminInvites_brackets_admin_invites_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AdminInviteOut"][];
                };
            };
        };
    };
    respondAdminInvite_brackets_admin_invites__invite_id__post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                invite_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AdminResponse"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AdminInviteOut"][];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    getProfileEvents_brackets_profile__public_id__get: {
        parameters: {
            query?: {
                cursor?: string | null;
                limit?: number;
            };
            header?: never;
            path: {
                public_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventPage"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    getDiscoverEvents_brackets_discover_get: {
        parameters: {
            query: {
                game: string;
                type: "league" | "lan" | "tournament";
                cursor?: string | null;
                limit?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HostedEventPage"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    getLanBracketFormats_brackets_lan_formats_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LanBracketFormatsOut"];
                };
            };
        };
    };
    getEvent_brackets__event_id__get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    deleteEvent_brackets__event_id__delete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    updateEvent_brackets__event_id__patch: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["EventUpdate"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    createEvent_brackets_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["EventCreate"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    cancelEvent_brackets__event_id__cancel_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    delayEvent_brackets__event_id__delays_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["EventDelay"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    inviteAdmin_brackets__event_id__admins_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AdminInvite"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    removeAdmin_brackets__event_id__admins__admin_id__delete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
                admin_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    removeEntrant_brackets__event_id__entrants__entrant_id__delete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
                entrant_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    register_brackets__event_id__registration_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Registration"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    unregister_brackets__event_id__registration_delete: {
        parameters: {
            query?: {
                entrantId?: string | null;
            };
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    requestAutoPay_brackets__event_id__auto_pay_requests_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AutoPayRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    setPlayers_brackets__event_id__registration_players_put: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PlayersUpdate"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    saveDraft_brackets__event_id__bracket_put: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SeedsUpdate"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    resetBracket_brackets__event_id__bracket_delete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    publishBracket_brackets__event_id__bracket_publish_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    resetPublishedBracket_brackets__event_id__bracket_published_delete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    getLanEntrants_brackets__event_id__lan_entrants_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LanEntrantsOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    addLanEntrant_brackets__event_id__lan_entrants_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["LanEntrantAdd"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LanEntrantsOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    removeLanEntrant_brackets__event_id__lan_entrants__entrant_id__delete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
                entrant_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LanEntrantsOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    changeLanEntrant_brackets__event_id__lan_entrants__entrant_id__patch: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
                entrant_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["LanEntrantChange"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LanEntrantsOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    getPlayoffPreview_brackets__event_id__bracket_playoff_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlayoffPreviewOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    buildPlayoff_brackets__event_id__bracket_playoff_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PlayoffBuild"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    resetPlayoff_brackets__event_id__bracket_playoff_delete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    checkPlayoff_brackets__event_id__bracket_playoff_check_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PlayoffBuild"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlayoffCheckOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    reportScore_brackets__event_id__matches__match_id__reports_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
                match_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["MatchScore"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    reportNoShow_brackets__event_id__matches__match_id__no_show_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
                match_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    disputeResult_brackets__event_id__matches__match_id__dispute_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
                match_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    ruleOnMatch_brackets__event_id__matches__match_id__ruling_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
                match_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Ruling"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    getDecisions_brackets__event_id__decisions_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DecisionView"][];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    revertDecision_brackets__event_id__decisions__decision_id__revert_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
                decision_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EventOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    joinMatchChat_brackets__event_id__matches__match_id__chat_join_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
                match_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ChatOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    callAdmin_brackets__event_id__matches__match_id__call_admin_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
                match_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ChatOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    getQueue_brackets__event_id__issues_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["QueueOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    claimIssue_brackets__event_id__issues__issue_id__claim_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
                issue_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ClaimOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    dismissIssue_brackets__event_id__issues__issue_id__dismiss_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                event_id: string;
                issue_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["QueueOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    getNotifications_notifications_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NotificationOut"][];
                };
            };
        };
    };
    readNotifications_notifications_read_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["NotificationsRead"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NotificationOut"][];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    myWallet_wallet_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WalletOut"];
                };
            };
        };
    };
    walletHistory_wallet_history_get: {
        parameters: {
            query?: {
                before?: number | null;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WalletHistoryOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    startDeposit_wallet_deposits_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DepositIn"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DepositStartOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    setAutoPay_wallet_auto_pay_put: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AutoPayIn"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WalletOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    requestWithdrawal_wallet_withdrawals_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["WithdrawalIn"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WalletOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    getMyChats_chats_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ChatOut"][];
                };
            };
        };
    };
    getMessages_chats__chat_id__messages_get: {
        parameters: {
            query?: {
                after?: number;
            };
            header?: never;
            path: {
                chat_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ChatMessageOut"][];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    sendMessage_chats__chat_id__messages_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                chat_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ChatMessageIn"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ChatMessageOut"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    markRead_chats__chat_id__read_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                chat_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ChatReadIn"];
            };
        };
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
}
