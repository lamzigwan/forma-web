export type LoginScreenProps = {
  onLogin: (username: string, password: string) => Promise<void>;
};
