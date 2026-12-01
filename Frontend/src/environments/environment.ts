declare global {
  interface Window {
    __HOSPITAL_CONFIG__?: {
      apiBaseUrl: string;
    };
  }
}

export const environment = {
  apiBaseUrl:
    window.__HOSPITAL_CONFIG__?.apiBaseUrl ?? 'http://localhost:8080/api',
};
