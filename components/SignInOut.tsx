"use client";

import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useSignedIn } from "@/lib/useSignedIn";

/** Footer link: "Sign in" for visitors, "Sign out" for a signed-in user. */
export function SignInOut() {
  // why: null until the session check finishes, so neither label flashes.
  const signedIn = useSignedIn();

  async function signOut(): Promise<void> {
    await supabase.auth.signOut();
    // why: a full page load, so the header's "Admin" link disappears too.
    window.location.assign("/");
  }

  if (signedIn === null) {
    return null;
  }
  return signedIn ? (
    <button type="button" onClick={signOut} className="underline">
      Sign out
    </button>
  ) : (
    <Link href="/login" className="underline">
      Sign in
    </Link>
  );
}
