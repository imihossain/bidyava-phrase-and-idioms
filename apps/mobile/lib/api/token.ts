/** In-memory bearer token shared by the http client and the auth provider. */
let token: string | null = null;
let onUnauthorized: (() => void) | null = null;

export const getToken = () => token;
export const setToken = (t: string | null) => {
  token = t;
};
export const setUnauthorizedHandler = (fn: (() => void) | null) => {
  onUnauthorized = fn;
};
export const notifyUnauthorized = () => onUnauthorized?.();
