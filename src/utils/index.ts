export { APP_CODE, SKLAND_API } from "./const";

export const jsonToStringWithSpace = (obj: Object): string => {
  return JSON.stringify(obj).replace(/,/g, ", ").replace(/:/g, ": ");
};
