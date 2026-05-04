export {};

declare global {
  interface Window {
    electronAPI: {
      ping: () => Promise<string>;
      versions: {
        node: string;
        chrome: string;
        electron: string;
      };
    };
  }
}
