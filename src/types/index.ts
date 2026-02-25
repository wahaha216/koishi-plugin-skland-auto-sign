export interface GrantData {
  data: {
    uid: string;
    code: string;
  };
  msg: "OK";
  status: number;
  type: "A";
}

export interface BaseResponse<T> {
  code: number;
  message: "OK";
  timestamp: string;
  data: T;
}

export type CredData = BaseResponse<{
  cred: string;
  userId: string;
  token: string;
}>;

interface BindDataRoles {
  serverId: string;
  roleId: string;
  nickname: string;
  level: number;
  isDefault: boolean;
  isBanned: boolean;
  serverType: "domestic";
  serverName: "China";
}

type AppCode = "arknights" | "endfield";
type AppName = "明日方舟" | "明日方舟：终末地";
type ChannelName = "官服" | "bilibili服";

interface BindDataList {
  appCode: AppCode;
  appName: AppName;
  bindingList: {
    uid: string;
    isOfficial: boolean;
    isDefault: boolean;
    channelMasterId: "1" | "2";
    channelName: ChannelName;
    nickName: string;
    isDelete: boolean;
    gameName: AppName;
    /**
     * 3 明日方舟：终末地
     */
    gameId: 1 | 3;
    roles: BindDataRoles[];
    defaultRole: BindDataRoles;
  }[];
  defaultUid?: string;
}

export type BindData = BaseResponse<{
  list: BindDataList[];
  serverDefaultBinding: {};
}>;

interface SignDataAward {
  awardId: string;
  available: boolean;
  done: boolean;
}

interface SignDataResourceInfo {
  id: string;
  count: number;
  name: string;
  icon: string;
}

interface SignDataArknightsResourceInfo {
  id: string;
  type: "MATERIAL" | "GOLD";
  name: string;
  rarity: number;
  stageDropList: { stageId: string; occOer: number }[];
  otherSource: string[];
  buildingProductList: { roomType: string; formulaId: string }[];
  sortId: number;
  classifyType: "NORMAL" | "MATERIAL";
}

interface SignDataArknightsAwards {
  resource: SignDataArknightsResourceInfo;
  count: number;
  type: "daily";
}

interface SignDataEndfield {
  ts: string;
  awardIds: { id: string; type: number }[];
  resourceInfoMap: Record<string, SignDataResourceInfo>;
  tomorrowAwardIds: { id: string; type: number }[];
}

interface SignDataArknights {
  ts: string;
  awards: SignDataArknightsAwards[];
  resourceInfoMap: Record<string, SignDataArknightsResourceInfo>;
  tomorrowAwards: SignDataArknightsAwards[];
}

export type SignData = BaseResponse<SignDataEndfield | SignDataArknights>;
