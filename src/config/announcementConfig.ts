import type { AnnouncementConfig } from "../types/config";

// 公告栏配置
export const announcementConfig: AnnouncementConfig = {
	title: "欢迎来到 StarrySkyehk 的小站", // 公告标题，填空使用i18n字符串Key.announcement
	content: "这里记录我的开源项目、折腾日记与日常想法，站点基于 Mizuki 主题构建。", // 公告内容
	closable: true, // 允许用户关闭公告
	link: {
		enable: true, // 启用链接
		text: "了解更多", // 链接文本
		url: "/about/", // 链接 URL
		external: false, // 内部链接
	},
};
