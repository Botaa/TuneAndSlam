"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AccountError, accountRequest, AccountSession, Favorite, parseAccountSnapshot } from "@/lib/account";

type AccountState = { status: "loading" | "guest" | "signed-in" | "unavailable"; session: AccountSession | null; favorites: Favorite[]; error: string; busy: boolean };
type AccountContextValue = AccountState & { refresh: () => Promise<void>; setFavorite: (favorite: Favorite, selected: boolean) => Promise<void>; logout: () => Promise<void> };
const AccountContext = createContext<AccountContextValue | null>(null);
const initial: AccountState = {status:"loading",session:null,favorites:[],error:"",busy:false};
export function AccountProvider({children}:{children:React.ReactNode}) {
  const [state,setState] = useState<AccountState>(initial);
  const generation = useRef(0);
  const locked = useRef(false);
  const loading = useRef<AbortController | null>(null);
  const refresh = useCallback(async () => {
    if (locked.current) return;
    const current = ++generation.current;
    loading.current?.abort();
    const controller = new AbortController();
    loading.current = controller;
    setState(initial);
    try {
      const {session, favorites} = parseAccountSnapshot(await accountRequest("/auth/session", "GET", undefined, undefined, fetch, controller.signal));
      if (current === generation.current) setState({status:session.user?"signed-in":"guest",session,favorites,error:"",busy:false});
    } catch {
      if (current === generation.current) setState({...initial,status:"unavailable",error:"Accounts need an internet connection and the account service. Your guitar tools still work."});
    }
  },[]);
  useEffect(() => {
    void refresh();
    const focus = () => { void refresh(); };
    const hide = () => {
      if (document.hidden) { generation.current++; loading.current?.abort(); setState(initial); }
      else void refresh();
    };
    window.addEventListener("focus",focus);
    window.addEventListener("online",focus);
    window.addEventListener("pageshow",focus);
    document.addEventListener("visibilitychange",hide);
    return () => { generation.current++; loading.current?.abort(); window.removeEventListener("focus",focus); window.removeEventListener("online",focus); window.removeEventListener("pageshow",focus); document.removeEventListener("visibilitychange",hide); };
  },[refresh]);
  const mutate = async (action: () => Promise<void>) => {
    if (locked.current || state.status !== "signed-in") return;
    locked.current = true;
    const current = ++generation.current;
    setState(previous => ({...previous,busy:true,error:""}));
    try { await action(); }
    catch (error) {
      if (current === generation.current) setState(previous => error instanceof AccountError && error.status === 401
        ? {...initial,status:"guest",error:error.message}
        : {...previous,error:error instanceof Error?error.message:"The change could not be saved."});
    } finally {
      locked.current = false;
      if (current === generation.current) setState(previous => ({...previous,busy:false}));
      else if (!document.hidden) void refresh();
    }
  };
  const setFavorite = async (favorite:Favorite, selected:boolean) => mutate(async () => {
    const current = generation.current;
    await accountRequest("/me/favorites",selected?"PUT":"DELETE",state.session?.csrfToken,favorite);
    // Confirmed by the server before showing success; no offline write queue.
    if (current === generation.current) setState(previous => ({...previous,favorites:[...previous.favorites.filter(f=>f.kind!==favorite.kind||f.target!==favorite.target),...(selected?[favorite]:[])]}));
  });
  const logout = async () => mutate(async () => {
    const current = generation.current;
    await accountRequest("/auth/logout","POST",state.session?.csrfToken);
    if (current === generation.current) setState({...initial,status:"guest"});
  });
  return <AccountContext.Provider value={{...state,refresh,setFavorite,logout}}>{children}</AccountContext.Provider>;
}
export function useAccount() {
  const value = useContext(AccountContext);
  if (!value) throw new Error("AccountProvider is required");
  return value;
}
