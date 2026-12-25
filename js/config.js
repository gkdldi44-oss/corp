/**
 * Single integration config for the landing page.
 * Change endpoints and toggles here only — layout and form logic read from CONFIG.
 *
 * Future Simplified Chinese (zh-Hans):
 *   1. Copy js/i18n/ko.js to js/i18n/zh.js and translate the strings.
 *   2. Add a <script src="js/i18n/zh.js"> tag in index.html.
 *   3. Set CONFIG.LOCALES["zh-Hans"].enabled = true and point the header 中文 control at it.
 */
window.CONFIG = {
  SUBMIT_URL: "https://script.google.com/macros/s/AKfycbywNV7mAvrWvZxhZURrHyiEZN0HsJmOmu9hvtkl02Qw7bRGWIGd9QaVtiU6qtXqRn0Olw/exec",
  SMS_API: "https://101-79-22-176.sslip.io",
  REQUIRE_SMS_VERIFY: false,
  NAVER_WCS_ID: "",
  SERVICE: "중국인 한국 법인설립",
  PHONE_DISPLAY: "010-9592-1038",
  PHONE_TEL: "01095921038",
  WEBSITE: "http://jlawfirm.co.kr/",
  DEFAULT_LOCALE: "ko",
  LOCALES: {
    ko: { enabled: true, htmlLang: "ko", label: "KO", name: "한국어" },
    "zh-Hans": { enabled: false, htmlLang: "zh-Hans", label: "中文", name: "中文(简体)" }
  }
};
