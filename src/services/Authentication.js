const safeParse = (raw) => {
  if (!raw || raw === "undefined" || raw === "null") return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

const storeToken = (value, isRemeber, data) => {
  if (value) {
    if (isRemeber) {
      localStorage.setItem("access_token", value);
      localStorage.setItem("profile", JSON.stringify(data));
    } else {
      sessionStorage.setItem("access_token", value);
      sessionStorage.setItem("profile", JSON.stringify(data));
    }
  }
};

const getToken = () => {
  const access_token =
    sessionStorage.getItem("access_token") ||
    localStorage.getItem("access_token");
  return { access_token };
};

const getProfile = () => {
  const access_profile = safeParse(sessionStorage.getItem("access_profile"));
  if (access_profile) {
    return { profile: access_profile };
  }
  const sessionProfile = safeParse(sessionStorage.getItem("profile"));
  if (sessionProfile) {
    return { profile: sessionProfile };
  }
  const localProfile = safeParse(localStorage.getItem("profile"));
  return { profile: localProfile };
};

const getAccessProfile = () => {
  const access_profile = safeParse(sessionStorage.getItem("access_profile"));
  const access_account = safeParse(sessionStorage.getItem("access_account"));
  return { access_profile, access_account };
};

const removeAccess = () => {
  sessionStorage.removeItem("access_profile");
  sessionStorage.removeItem("access_account");
};

const removeToken = () => {
  sessionStorage.clear();
  localStorage.clear();
};

export {
  storeToken,
  getToken,
  removeToken,
  getProfile,
  getAccessProfile,
  removeAccess,
};
