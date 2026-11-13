export type GoogleConnection = {
  id: string;
  email: string;
  canWrite: boolean;
  connected: boolean;
  createdAt: string;
};
export type GoogleConnectionsResponse = {
  configured: boolean;
  setupRequired?: boolean;
  items: GoogleConnection[];
};
