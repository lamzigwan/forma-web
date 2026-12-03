export type AuthUser = {
  id: number; // 主键 ID
  username: string; // 登录账号
  displayName: string; // 显示名称
};

export type AuthSession = {
  token: string; // 访问令牌
  user: AuthUser; // 当前用户
};

export type LoginPayload = {
  username: string; // 登录账号
  password: string; // 登录密码
};
