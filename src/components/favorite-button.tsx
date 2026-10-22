"use client";
import { Favorite } from "@/lib/account";
import { useAccount } from "./account-provider";

export default function FavoriteButton({kind,target}:{kind:Favorite["kind"];target:string}) {
  const account = useAccount();
  const selected = account.favorites.some(f=>f.kind===kind&&f.target===target);
  if (account.status === "guest" || account.status === "unavailable") return <a className="text-button" href="/account/">Sign in to save favorites →</a>;
  return <div className="favorite-control"><button disabled={account.status==="loading"||account.busy} aria-pressed={selected}
    onClick={()=>void account.setFavorite({kind,target},!selected)}>{account.status==="loading"?"Loading favorites…":account.busy?"Saving…":selected?"★ Remove favorite":"☆ Save favorite"}</button>
    {account.error&&<p className="error" role="alert">{account.error}</p>}</div>;
}
