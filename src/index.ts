import { Context, Schema } from "koishi";
import {} from "koishi-plugin-cron";
import { Skland } from "./entity/Skland";

export const name = "skland-auto-sign";

export interface Config {
  sklands: {
    name: string;
    token: string;
    signArknights: boolean;
    signArknightsEndfield: boolean;
  }[];
  cron: string;
  pushChannelIds: string[];
  pushPrivateIds: string[];
  debug: boolean;
}

export const Config: Schema<Config> = Schema.intersect([
  Schema.object({
    sklands: Schema.array(
      Schema.object({
        name: Schema.string(),
        token: Schema.string().required(),
        signArknights: Schema.boolean().default(true),
        signArknightsEndfield: Schema.boolean().default(true),
      }),
    ).role("table"),
    cron: Schema.string().default("30 0 * * *"),
  }),
  Schema.object({
    pushChannelIds: Schema.array(String),
    pushPrivateIds: Schema.array(String),
  }),
  Schema.object({
    debug: Schema.boolean().default(false),
  }),
]).i18n({
  "zh-CN": require("./locales/zh-CN")._config,
  "en-US": require("./locales/en-US")._config,
});

export const inject = {
  required: ["http", "cron"],
  optional: [],
};

export const usage = `  ## 获取Token（令牌）方法

  1. 登录\[[森空岛](https://www.skland.com/)\]

  2. 访问这个网址 https://web-api.skland.com/account/info/hg

    会返回如下信息

    \`\`\`json
    {
      "code": 0,
      "data": {
        "content": "Token"
      },
      "msg": "接口会返回您的鹰角网络通行证账号的登录凭证·····"
    }
    \`\`\`

    \`data.content\` 即为 token`;

export function apply(ctx: Context, config: Config) {
  // write your plugin here
  const logger = ctx.logger("skland-auto-sign");

  const executeSign = async () => {
    const skland = new Skland(config, ctx.http, logger);
    const fragment = await skland.sign();
    // await skland.test();
    for (const bot of ctx.bots) {
      for (const channelId of config.pushChannelIds) {
        await bot.sendMessage(channelId, fragment);
      }
      for (const privateId of config.pushPrivateIds) {
        await bot.sendPrivateMessage(privateId, fragment);
      }
    }
  };

  ctx.command("skland-sign", "手动触发森空岛签到").action(async () => {
    executeSign();
  });

  ctx.cron(config.cron, async () => {
    executeSign();
  });
}
