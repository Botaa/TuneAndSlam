"use client";
import { useEffect, useState } from "react";
import { favoriteDetails } from "@/lib/account";
import { useAccount } from "./account-provider";

export default function AccountPanel() {
  const account=useAccount();
  const [loginFailed,setLoginFailed]=useState(false);
  useEffect(()=>{setLoginFailed(new URLSearchParams(window.location.search).get("login")==="failed");},[]);
  return <main id="main" className="shell"><section className="intro"><p className="eyebrow">YOUR NEXT SESSION STARTS HERE</p><h1>Your <span>favorites.</span></h1><p>Keep songs and guitar tunings together, across your devices.</p></section>
    <section className="panel account-panel" aria-label="Account">
      {account.status==="loading"?<p role="status">Loading your account…</p>:account.status==="signed-in"?<>
        <div className="section-line"><h2>Hello, {account.session?.user?.displayName}</h2><button disabled={account.busy} onClick={()=>void account.logout()}>Sign out</button></div>
        <p className="muted">Saved to your account. An internet connection is needed to load or change favorites.</p>
        {!account.favorites.length&&<p className="catalog-note">No favorites yet. Open a song or a tuning and choose Save favorite.</p>}
        {(["song","tuning"] as const).map(kind=><section key={kind} className="favorite-section"><h3>{kind==="song"?"Favorite songs":"Favorite tunings"}</h3><ul className="favorite-list">{account.favorites.filter(f=>f.kind===kind).map(f=>{const details=favoriteDetails(f);return <li key={f.target}>{details?<a href={details.href}>{details.title}</a>:<span>Item no longer in this catalogue</span>}<button disabled={account.busy} aria-label={`Remove ${details?.title??"unavailable item"} from favorites`} onClick={()=>void account.setFavorite(f,false)}>Remove</button></li>;})}</ul></section>)}
      </>:account.status==="guest"?<><h2>A place for your favorites</h2><p className="catalog-note">Sign in with Google to save songs and tuning presets. The tuner, metronome and practice tools stay free to use without an account.</p><a className="primary account-login" href="/api/auth/google">Continue with Google</a><p className="muted">We store your Google account identifier, display name and favorites. We do not store your Google password or microphone audio.</p></>:<><h2>Account service unavailable</h2><p className="catalog-note">Connect to the internet and try again. Accounts also need to be enabled on this installation.</p></>}
      {loginFailed&&account.status!=="signed-in"&&<p role="alert" className="error">Google sign-in was cancelled or could not complete. Please try again.</p>}
      {account.error&&<p role="alert" className="error">{account.error}</p>}
      <button className="text-button" disabled={account.busy||account.status==="loading"} onClick={()=>void account.refresh()}>Refresh account</button>
    </section><nav className="offline-links" aria-label="Find favorites"><a href="/songs/">Browse songs</a><a href="/tunings/">Browse tunings</a><a href="/tuner/">Open tuner</a></nav>
  </main>;
}
