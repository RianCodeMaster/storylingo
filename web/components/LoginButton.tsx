"use client";

import { useEffect, useState } from "react";
import { loginHref } from "@/lib/account";
import { supabase } from "@/lib/supabase";

/**
 * Top right on the pages outside an edition: "Log in", or "Your account" while this browser is signed in, so nobody
 * is surprised by whose account is open. Both lead to /login, which shows who that is.
 */
export function LoginButton({ base, login, account }: { base: string; login: string; account: string }) {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    void supabase().auth.getSession().then(({ data }) => setSignedIn(!!data.session && !data.session.user.is_anonymous));
  }, []);
  return <a className="login-button" href={loginHref(base)}>{signedIn ? `👤 ${account}` : login}</a>;
}
