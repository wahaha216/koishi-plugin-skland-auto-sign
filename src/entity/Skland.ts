import { createHash, createHmac } from "crypto";
import { Config } from "..";
import { $, h, HTTP, Logger } from "koishi";
import { BindData, CredData, GrantData, SignData } from "../types";
import { APP_CODE, SKLAND_API, USER_AGENT } from "../utils/const";
import { jsonToStringWithSpace } from "../utils";

export class Skland {
  private config: Config;
  private http: HTTP;
  private logger: Logger;

  constructor(config: Config, http: HTTP, logger: Logger) {
    this.config = config;
    this.http = http;
    this.logger = logger;
  }

  // 生成森空岛专用的签名
  public async generateSign(token: string, path: string, body: string) {
    // -10是避免神奇的服务器时间与设备时间不一致导致的签名过期问题
    const timestamp = (Math.floor(Date.now() / 1000) - 10).toString();
    const signHeader = {
      platform: "",
      timestamp,
      dId: "",
      vName: "",
    };
    const signHeaderStr = JSON.stringify(signHeader);
    if (this.config.debug) this.logger.info(`签名头字符串：${signHeaderStr}`);

    // 签名原文: path + query/body + timestamp + signHeader
    const signStr = path + body + timestamp + signHeaderStr;
    if (this.config.debug) this.logger.info(`签名字符串：${signStr}`);

    // HMAC-SHA256
    const hmac = createHmac("sha256", token);
    hmac.update(signStr);
    const hmacHex = hmac.digest("hex");

    // MD5
    const md5Sign = createHash("md5").update(hmacHex).digest("hex");

    return { md5Sign, signHeader };
  }

  public async sign() {
    const fragment: h.Fragment = [];
    for (const account of this.config.sklands) {
      try {
        fragment.push(h.text(`====== ${account.name} 签到结果 ======`));
        // 第一步：获取 Grant Code
        const grantData = await this.http.post<GrantData>(SKLAND_API.GRANT, {
          appCode: APP_CODE,
          token: account.token,
          type: 0,
        });
        if (this.config.debug) {
          this.logger.info("Grant Code 数据：");
          this.logger.info(grantData);
        }

        // 第二步：获取 Cred 和 SignToken
        const credData = await this.http.post<CredData>(SKLAND_API.CRED, {
          code: grantData.data.code,
          kind: 1,
        });
        const cred = credData.data.cred;
        const signToken = credData.data.token;
        if (this.config.debug) {
          this.logger.info("Cred 和 SignToken 数据：");
          this.logger.info(cred);
          this.logger.info(signToken);
        }

        // 第三步：获取绑定角色信息
        const { md5Sign, signHeader } = await this.generateSign(
          signToken,
          new URL(SKLAND_API.BINDING).pathname,
          "",
        );
        const bindData = await this.http.get<BindData>(SKLAND_API.BINDING, {
          headers: { cred, sign: md5Sign, ...signHeader },
        });
        if (this.config.debug) {
          this.logger.info("绑定角色信息数据：");
          this.logger.info(bindData);
        }

        for (const app of bindData.data.list) {
          // 只处理 明日方舟 和 明日方舟：终末地
          if (!["arknights", "endfield"].includes(app.appCode)) continue;
          for (const binding of app.bindingList) {
            const playerName =
              binding.nickName || binding.defaultRole?.nickname;
            this.logger.info(
              `正在为游戏 ${app.appName} 的角色 ${playerName} 签到...`,
            );
            let signUrl: string;
            // 根据 appCode 选择不同的签到接口
            switch (app.appCode) {
              case "arknights":
                signUrl = SKLAND_API.ARKNIGHTS_ATTENDANCE;
                break;
              case "endfield":
                signUrl = SKLAND_API.ENDFIELD_ATTENDANCE;
                break;
              default:
                break;
            }
            const body = {
              uid: binding.uid,
              gameId: binding.gameId,
              roleId: binding.defaultRole?.roleId,
              serverId: binding.defaultRole?.serverId,
            };
            const payloadBody = jsonToStringWithSpace(body);
            const { md5Sign: sign, signHeader: sh } = await this.generateSign(
              signToken,
              new URL(signUrl).pathname,
              payloadBody,
            );

            const res = await fetch(signUrl, {
              method: "POST",
              headers: {
                cred: cred,
                "User-Agent": USER_AGENT,
                "Accept-Encoding": "gzip",
                Connection: "close",
                sign, // 这里是生成的 md5Sign
                ...sh, // 这里是生成的 signHeader
                "Content-Type": "application/json; charset=UTF-8",
              },
              body: jsonToStringWithSpace(body),
            });

            const resJson = (await res.json()) as SignData;
            if (this.config.debug) {
              this.logger.info("签到结果数据：");
              this.logger.info(resJson);
            }
            const name_app_channel = `\n${app.appName}（${binding.channelName}） - ${playerName}`;
            // 请求成功
            switch (resJson.code) {
              case 0: {
                let awardText: string = "";
                // 明日方舟与明日方舟：终末地的奖励数据结构不同，分别处理
                if ("awards" in resJson.data) {
                  // 明日方舟
                  resJson.data.awards.forEach((award) => {
                    // 拼接奖励内容
                    awardText += `${award.resource.name}*${award.count}、`;
                  });
                } else {
                  // 明日方舟：终末地
                  const resourceInfoMap = resJson.data.resourceInfoMap;
                  resJson.data.awardIds.forEach((award) => {
                    const awardId = award.id;
                    const awardInfo = resourceInfoMap[awardId];
                    // 拼接奖励内容
                    awardText += `${awardInfo.name} * ${awardInfo.count}、`;
                  });
                }
                // 去除最后一个顿号、
                awardText = awardText.slice(0, -1);
                fragment.push(
                  h.text(
                    `${name_app_channel} 签到成功！获得奖励：${awardText}`,
                  ),
                );
                break;
              }
              case 10001: {
                // 请求失败 - 已经签到过了
                fragment.push(
                  h.text(`${name_app_channel} 今日已签到，请勿重复签到！`),
                );
                break;
              }
              case 10003: {
                // 请求失败 - 设备时间与服务器不一致
                fragment.push(
                  h.text(`${name_app_channel} 请勿修改设备本地时间！`),
                );
                break;
              }
              default: {
                // 未识别的返回码
                fragment.push(
                  h.text(
                    `未识别的返回码：${resJson.code}，${resJson.message}。请联系开发者！`,
                  ),
                );
                break;
              }
            }
          }
        }
      } catch (e) {
        console.log(e.message);
      }
      return fragment;
    }
  }
}
