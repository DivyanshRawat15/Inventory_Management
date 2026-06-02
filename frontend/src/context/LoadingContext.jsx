import { createContext, useContext, useEffect, useMemo, useState } from "react";
import Loader from "../components/Loader";
import api from "../services/api";

const LoadingContext = createContext(null);

export const LoadingProvider = ({ children }) => {
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    const requestInterceptor = api.interceptors.request.use((config) => {
      setPendingCount((current) => current + 1);
      return config;
    });

    const responseInterceptor = api.interceptors.response.use(
      (response) => {
        setPendingCount((current) => Math.max(current - 1, 0));
        return response;
      },
      (error) => {
        setPendingCount((current) => Math.max(current - 1, 0));
        return Promise.reject(error);
      }
    );

    return () => {
      api.interceptors.request.eject(requestInterceptor);
      api.interceptors.response.eject(responseInterceptor);
    };
  }, []);

  const value = useMemo(
    () => ({
      loading: pendingCount > 0,
      startLoading: () => setPendingCount((current) => current + 1),
      stopLoading: () => setPendingCount((current) => Math.max(current - 1, 0)),
    }),
    [pendingCount]
  );

  return (
    <LoadingContext.Provider value={value}>
      <Loader visible={pendingCount > 0} />
      {children}
    </LoadingContext.Provider>
  );
};

export const useLoading = () => useContext(LoadingContext);
