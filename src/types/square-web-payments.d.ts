/** Square Web Payments SDK (loaded from squarecdn.com) */
export {};

declare global {
  interface Window {
    Square?: {
      payments: (
        applicationId: string,
        locationId: string
      ) => {
        card: () => Promise<{
          attach: (element: HTMLElement | string) => Promise<void>;
          destroy: () => void;
          tokenize: () => Promise<{
            status: string;
            token?: string;
            errors?: Array<{ detail?: string }>;
          }>;
        }>;
      };
    };
  }
}
