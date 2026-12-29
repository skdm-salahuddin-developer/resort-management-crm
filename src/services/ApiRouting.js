import axios from "axios";

const BASE_URL = "http://127.0.0.1:8000/api/";

const apiService = axios.create({
  baseURL: BASE_URL,
});

const GET_CACHE_TTL_MS = 15000;
const getResponseCache = new Map();
const inFlightGets = new Map();

export const clearApiCache = () => {
  getResponseCache.clear();
};

const request = async (method, url, data = null, headers = {}) => {
  const response = await apiService({
    method,
    url,
    data,
    headers,
  });
  return response.data;
};

export const get = (url, headers = {}, options = {}) => {
  const { force = false, cacheTtl = GET_CACHE_TTL_MS } = options || {};
  const cacheKey = `${url}::${headers?.Authorization || ""}`;

  if (!force && cacheTtl > 0) {
    const cached = getResponseCache.get(cacheKey);
    if (cached && Date.now() - cached.ts < cacheTtl) {
      return Promise.resolve(cached.data);
    }
  }

  if (inFlightGets.has(cacheKey)) {
    return inFlightGets.get(cacheKey);
  }

  const reqPromise = request("get", url, null, headers)
    .then((resData) => {
      if (cacheTtl > 0) {
        getResponseCache.set(cacheKey, { data: resData, ts: Date.now() });
      }
      return resData;
    })
    .finally(() => {
      inFlightGets.delete(cacheKey);
    });

  inFlightGets.set(cacheKey, reqPromise);
  return reqPromise;
};

export const post = async (url, data, headers = {}) => {
  const res = await request("post", url, data, headers);
  clearApiCache();
  return res;
};

export const put = async (url, data, headers = {}) => {
  const res = await request("put", url, data, headers);
  clearApiCache();
  return res;
};

export const del = async (url, headers = {}) => {
  const res = await request("delete", url, null, headers);
  clearApiCache();
  return res;
};
