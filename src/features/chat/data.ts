export enum ChatLoadState {
  Loading = 1, // 加载中
  Ready = 2, // 加载成功
  Error = 3, // 加载失败
}

export enum ChatSendResult {
  Sent = 1, // 发送成功
  Failed = 2, // 发送失败
  Busy = 3, // 发送中忽略
}

export const chatStatusMessages: Record<ChatLoadState, string> = {
  [ChatLoadState.Loading]: "正在加载对话…",
  [ChatLoadState.Ready]: "发句话或发张图，训练、饮食和体测我都帮你记",
  [ChatLoadState.Error]: "无法加载对话",
};

export const maxChatImages = 4;

export const chatPromptSuggestions = [
  "今天练背帮我安排几个动作",
  "今天减脂晚餐吃什么蔬菜好",
  "卧推时肩膀有点弹响怎么回事",
  "刚练完高位下拉 4 组 10 次 55 kg",
];
