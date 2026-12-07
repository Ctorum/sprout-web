"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "./api";
import type { ScopeData } from "./data";
import { useScope, useToken } from "./store";

type State<T> = { key: string; data?: T; error?: ApiError };

export function useResource<T>(path: string, revision?: unknown) {
  const token = useToken();
  const key = `${token} ${path}`;
  const [state, setState] = useState<State<T>>({ key });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!token) return;
    let live = true;
    api<T>(path).then(
      (data) => {
        if (live) setState({ key, data });
      },
      (error: ApiError) => {
        if (live) {
          setState((last) => ({ key, error, data: last.key === key ? last.data : undefined }));
        }
      },
    );
    return () => {
      live = false;
    };
  }, [key, path, token, version, revision]);

  const reload = useCallback(() => {
    setState((last) => ({ key: last.key, data: last.data }));
    setVersion((v) => v + 1);
  }, []);

  const current = state.key === key ? state : undefined;
  return {
    data: current?.data,
    error: current?.error,
    loading: !current?.data && !current?.error,
    reload,
  };
}

export function useScopeData() {
  const scope = useScope();
  return { scope, ...useResource<ScopeData>(`/scopes/${scope}`) };
}
