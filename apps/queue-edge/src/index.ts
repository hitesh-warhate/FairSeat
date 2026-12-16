/**
 * Waiting-room Worker (P0).
 *  - Before on-sale: everyone who arrives gets a RANDOM position (refreshing or bots buy nothing).
 *  - Serves the static queue page from the CDN.
 *  - Polling endpoint returns real position + estimated wait.
 *  - When admitted: returns a signed admission token and redirects to the booking flow.
 * Turnstile is checked at queue entry (bot shield).
 */
export default {
  async fetch(request: Request): Promise<Response> {
    void request;
    return new Response('TODO', { status: 501 });
  },
};
