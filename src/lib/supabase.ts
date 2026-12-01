// The app's Supabase client, built from the two parts every page needs: auth and the database (PostgREST).
// supabase-js's createClient would also load realtime, storage and edge functions on the first page; the app
// uses no realtime or functions, and only the profile-picture upload uses storage, so that part loads on demand.
// The auth options, headers and session key match createClient's, so existing sessions carry over.
import { AuthClient } from "@supabase/auth-js";
import { PostgrestClient } from "@supabase/postgrest-js";
import type { StorageClient } from "@supabase/storage-js";
import type { Database } from "@/types/database";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) as string;

if (!supabaseUrl || !supabaseKey) {
  throw new Error("Missing Supabase environment variables. Check .env.local or production config");
}

const base = new URL(supabaseUrl.endsWith("/") ? supabaseUrl : `${supabaseUrl}/`);
const headers = { "X-Client-Info": "supabase-js-web/2.119.2" };

const auth = new AuthClient({
  url: new URL("auth/v1", base).href,
  headers: { Authorization: `Bearer ${supabaseKey}`, apikey: supabaseKey, ...headers },
  storageKey: `sb-${base.hostname.split(".")[0]}-auth-token`,
  autoRefreshToken: true,
  persistSession: true,
  detectSessionInUrl: true,
  // PKCE (Proof Key for Code Exchange), the secure default for SPAs: Google OAuth returns a ?code= query
  // param, which the client exchanges for a session automatically.
  flowType: "pkce",
});

/** fetch with the project key and, when signed in, the learner's access token. */
const authedFetch: typeof fetch = async (input, init) => {
  const { data } = await auth.getSession();
  const requestHeaders = new Headers(init?.headers);
  if (!requestHeaders.has("apikey")) requestHeaders.set("apikey", supabaseKey);
  if (!requestHeaders.has("Authorization")) requestHeaders.set("Authorization", `Bearer ${data.session?.access_token ?? supabaseKey}`);
  return fetch(input, { ...init, headers: requestHeaders });
};

const rest = new PostgrestClient<Database>(new URL("rest/v1", base).href, { headers, schema: "public", fetch: authedFetch });

let storageClient: Promise<StorageClient> | undefined;

export const supabase = {
  auth,
  from: rest.from.bind(rest),
  rpc: rest.rpc.bind(rest),
  /** File storage, loaded the first time it is used. */
  storage: () =>
    (storageClient ??= import("@supabase/storage-js").then(
      ({ StorageClient }) => new StorageClient(new URL("storage/v1", base).href, headers, authedFetch),
    )),
};
