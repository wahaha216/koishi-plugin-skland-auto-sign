# @wahaha216/koishi-plugin-skland-auto-sign

[![npm](https://img.shields.io/npm/v/@wahaha216/koishi-plugin-skland-auto-sign?style=flat-square)](https://www.npmjs.com/package/@wahaha216/koishi-plugin-skland-auto-sign)

森空岛自动签到

目前支持 `明日方舟` 和 `明日方舟：终末地`

## 获取Token（令牌）方法

1. 登录 [森空岛](https://www.skland.com/)

2. 访问这个网址 https://web-api.skland.com/account/info/hg

   会返回如下信息

   ```json
   {
     "code": 0,
     "data": {
       "content": "Token"
     },
     "msg": "接口会返回您的鹰角网络通行证账号的登录凭证·····"
   }
   ```

   `data.content` 即为 token

## 更新日志

<details>
<summary>0.0.1</summary>

初步实现签到和推送结果

</details>
